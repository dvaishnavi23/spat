import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { guessColumnMapping } from "@/lib/csv"
import type { ColumnMapping, ParsedCsv } from "@/lib/types"

interface ColumnMapperProps {
  csv: ParsedCsv
  onConfirm: (mapping: ColumnMapping) => void
  onCancel: () => void
}

const FIELD_META: { key: keyof ColumnMapping; label: string; hint: string }[] = [
  { key: "x", label: "X coordinate", hint: "e.g. centroid_x, pos_x" },
  { key: "y", label: "Y coordinate", hint: "e.g. centroid_y, pos_y" },
  { key: "cellType", label: "Cell type", hint: "e.g. cell_type, phenotype" },
  { key: "roiId", label: "ROI / image ID", hint: "e.g. roi_id, image_id" },
]

export function ColumnMapper({ csv, onConfirm, onCancel }: ColumnMapperProps) {
  const guess = useMemo(() => guessColumnMapping(csv.headers), [csv.headers])
  const [mapping, setMapping] = useState<Partial<ColumnMapping>>(guess)

  const isComplete = mapping.x && mapping.y && mapping.cellType && mapping.roiId
  const preview = csv.rows.slice(0, 5)

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Map your columns</CardTitle>
          <CardDescription>
            We pre-selected our best guess for each field from the header names — override
            anything that looks wrong.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {FIELD_META.map((field) => (
              <div key={field.key} className="flex flex-col gap-1.5">
                <Label htmlFor={`map-${field.key}`}>{field.label}</Label>
                <Select
                  value={mapping[field.key] ?? ""}
                  onValueChange={(value) => setMapping((m) => ({ ...m, [field.key]: value }))}
                >
                  <SelectTrigger id={`map-${field.key}`}>
                    <SelectValue placeholder="Select a column…" />
                  </SelectTrigger>
                  <SelectContent>
                    {csv.headers.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-xs text-muted-foreground">{field.hint}</span>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-md border border-panel-border">
            <table className="w-full min-w-[480px] border-collapse text-left text-xs font-mono">
              <thead>
                <tr className="bg-muted/40">
                  {csv.headers.map((h) => (
                    <th key={h} className="px-2 py-1.5 font-medium text-muted-foreground">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.map((row, i) => (
                  <tr key={i} className="border-t border-panel-border/60">
                    {csv.headers.map((h) => (
                      <td key={h} className="px-2 py-1.5 text-foreground/80">
                        {row[h]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between">
            <Button variant="ghost" onClick={onCancel}>
              Back
            </Button>
            <Button
              disabled={!isComplete}
              onClick={() => isComplete && onConfirm(mapping as ColumnMapping)}
            >
              Confirm & explore
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
