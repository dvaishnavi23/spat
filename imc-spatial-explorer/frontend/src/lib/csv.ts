import Papa from "papaparse"
import type { ColumnMapping, ParsedCsv, RawRow, RoiGroup, CellRow } from "./types"

export function parseCsvFile(file: File): Promise<ParsedCsv> {
  return new Promise((resolve, reject) => {
    Papa.parse<RawRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields ?? []
        resolve({ headers, rows: results.data })
      },
      error: (err: Error) => reject(err),
    })
  })
}

interface HeuristicRule {
  field: keyof ColumnMapping
  keywords: string[]
}

const HEURISTICS: HeuristicRule[] = [
  { field: "x", keywords: ["centroid_x", "pos_x", "x_position", "x_coord", "coord_x", "x_um", "x_px", "xloc", "x"] },
  { field: "y", keywords: ["centroid_y", "pos_y", "y_position", "y_coord", "coord_y", "y_um", "y_px", "yloc", "y"] },
  { field: "cellType", keywords: ["cell_type", "celltype", "phenotype", "cluster", "cell_class", "population", "label", "type"] },
  { field: "roiId", keywords: ["roi", "image_id", "image", "sample_id", "sample", "region_id", "fov"] },
]

/** Guess the best-matching column for each mapped field using keyword heuristics. */
export function guessColumnMapping(headers: string[]): Partial<ColumnMapping> {
  const guess: Partial<ColumnMapping> = {}
  const used = new Set<string>()

  for (const rule of HEURISTICS) {
    let best: { header: string; score: number } | null = null
    for (const header of headers) {
      if (used.has(header)) continue
      const normalized = header.toLowerCase().replace(/[\s-]+/g, "_")
      for (let i = 0; i < rule.keywords.length; i++) {
        const kw = rule.keywords[i]
        if (normalized === kw || normalized.includes(kw)) {
          // earlier keywords are more specific -> higher score
          const score = rule.keywords.length - i
          if (!best || score > best.score) best = { header, score }
          break
        }
      }
    }
    if (best) {
      guess[rule.field] = best.header
      used.add(best.header)
    }
  }
  return guess
}

/** Group raw rows into per-ROI cell arrays using the confirmed column mapping. */
export function buildRoiGroups(rows: RawRow[], mapping: ColumnMapping): RoiGroup[] {
  const byRoi = new Map<string, CellRow[]>()

  for (const row of rows) {
    const x = Number(row[mapping.x])
    const y = Number(row[mapping.y])
    const cellType = String(row[mapping.cellType] ?? "").trim()
    const roiId = String(row[mapping.roiId] ?? "").trim() || "unassigned"
    if (!Number.isFinite(x) || !Number.isFinite(y) || !cellType) continue
    const cell: CellRow = { x, y, cellType, roiId }
    if (!byRoi.has(roiId)) byRoi.set(roiId, [])
    byRoi.get(roiId)!.push(cell)
  }

  const groups: RoiGroup[] = []
  for (const [id, cells] of byRoi) {
    const cellTypes = Array.from(new Set(cells.map((c) => c.cellType))).sort()
    groups.push({ id, cells, cellTypes })
  }
  groups.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
  return groups
}
