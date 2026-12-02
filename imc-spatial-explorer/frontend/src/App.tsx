import { useMemo, useState } from "react"
import { Microscope, RotateCcw, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { UploadScreen } from "@/components/UploadScreen"
import { ColumnMapper } from "@/components/ColumnMapper"
import { RoiSelector } from "@/components/RoiSelector"
import { RoiContextFields } from "@/components/RoiContextFields"
import { TissueMap } from "@/components/TissueMap"
import { Legend } from "@/components/Legend"
import { InteractionLab } from "@/components/InteractionLab"
import { StatsReadout } from "@/components/StatsReadout"
import { MindMap } from "@/components/MindMap"
import { DetailPanel } from "@/components/DetailPanel"
import { ErrorBanner } from "@/components/ErrorBanner"
import { buildRoiGroups } from "@/lib/csv"
import { generateExampleDataset } from "@/lib/exampleData"
import { computeSpatialStats } from "@/lib/spatialStats"
import { searchLiterature, ApiError } from "@/lib/api"
import type {
  ColumnMapping,
  LiteratureResult,
  MarkerDefinitions,
  ParsedCsv,
  RoiContext,
  RoiGroup,
  SpatialStats,
} from "@/lib/types"

type Phase = "upload" | "mapping" | "explore"

function App() {
  const [phase, setPhase] = useState<Phase>("upload")
  const [parsedCsv, setParsedCsv] = useState<ParsedCsv | null>(null)
  const [roiGroups, setRoiGroups] = useState<RoiGroup[]>([])
  const [selectedRoiId, setSelectedRoiId] = useState<string>("")
  const [roiContexts, setRoiContexts] = useState<Record<string, RoiContext>>({})
  const [markers, setMarkers] = useState<MarkerDefinitions>({})
  const [placedTypes, setPlacedTypes] = useState<string[]>([])

  const [lastStats, setLastStats] = useState<SpatialStats | null>(null)
  const [literatureResult, setLiteratureResult] = useState<LiteratureResult | null>(null)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [selectedSatellite, setSelectedSatellite] = useState<{
    edgeIndex: number
    patternIndex: number
  } | null>(null)

  const currentRoi = useMemo(
    () => roiGroups.find((r) => r.id === selectedRoiId) ?? null,
    [roiGroups, selectedRoiId]
  )
  const currentContext = roiContexts[selectedRoiId] ?? { tissue: "", region: "" }

  function resetInteractionState() {
    setPlacedTypes([])
    setLastStats(null)
    setLiteratureResult(null)
    setSearchError(null)
    setSelectedSatellite(null)
  }

  function handleParsed(csv: ParsedCsv) {
    setParsedCsv(csv)
    setPhase("mapping")
  }

  function handleExample() {
    const { rows, contexts } = generateExampleDataset()
    const mapping: ColumnMapping = { x: "centroid_x", y: "centroid_y", cellType: "cell_type", roiId: "roi_id" }
    const groups = buildRoiGroups(rows, mapping)
    setRoiGroups(groups)
    setRoiContexts(contexts)
    setSelectedRoiId(groups[0]?.id ?? "")
    resetInteractionState()
    setPhase("explore")
  }

  function handleMappingConfirm(mapping: ColumnMapping) {
    if (!parsedCsv) return
    const groups = buildRoiGroups(parsedCsv.rows, mapping)
    setRoiGroups(groups)
    setRoiContexts(Object.fromEntries(groups.map((g) => [g.id, { tissue: "", region: "" }])))
    setSelectedRoiId(groups[0]?.id ?? "")
    resetInteractionState()
    setPhase("explore")
  }

  function handleRoiSelect(id: string) {
    setSelectedRoiId(id)
    resetInteractionState()
  }

  function handleStartOver() {
    setPhase("upload")
    setParsedCsv(null)
    setRoiGroups([])
    setSelectedRoiId("")
    setRoiContexts({})
    setMarkers({})
    resetInteractionState()
  }

  async function runSearch() {
    if (!currentRoi || placedTypes.length < 2) return
    setSearching(true)
    setSearchError(null)
    const stats = computeSpatialStats(currentRoi.cells, placedTypes)
    setLastStats(stats)
    try {
      const relevantMarkers = Object.fromEntries(
        placedTypes.filter((t) => markers[t]?.trim()).map((t) => [t, markers[t]])
      )
      const result = await searchLiterature({
        cellTypes: placedTypes,
        markers: relevantMarkers,
        context: currentContext,
        stats,
      })
      setLiteratureResult(result)
      setSelectedSatellite(null)
    } catch (err) {
      setSearchError(err instanceof ApiError ? err.message : "Something went wrong. Please retry.")
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="viewport-texture min-h-svh">
      <header className="border-b border-panel-border bg-panel/40 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2">
            <Microscope className="size-5 text-accent" aria-hidden />
            <span className="font-display text-lg font-medium">IMC Spatial Interaction Explorer</span>
          </div>
          {phase === "explore" && (
            <Button variant="ghost" size="sm" onClick={handleStartOver} className="gap-1.5">
              <RotateCcw className="size-3.5" />
              Load new dataset
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {phase === "upload" && <UploadScreen onParsed={handleParsed} onExample={handleExample} />}

        {phase === "mapping" && parsedCsv && (
          <ColumnMapper csv={parsedCsv} onConfirm={handleMappingConfirm} onCancel={handleStartOver} />
        )}

        {phase === "explore" && currentRoi && (
          <div className="flex flex-col gap-6">
            <RoiSelector roiGroups={roiGroups} selectedId={selectedRoiId} onSelect={handleRoiSelect} />
            <RoiContextFields
              context={currentContext}
              onChange={(ctx) => setRoiContexts((c) => ({ ...c, [selectedRoiId]: ctx }))}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr]">
              <div className="flex flex-col gap-3">
                <TissueMap cells={currentRoi.cells} cellTypes={currentRoi.cellTypes} roiId={currentRoi.id} />
                <Legend cellTypes={currentRoi.cellTypes} />
              </div>

              <InteractionLab
                cellTypes={currentRoi.cellTypes}
                placed={placedTypes}
                onPlace={(t) => setPlacedTypes((p) => (p.includes(t) ? p : [...p, t]))}
                onRemove={(t) => setPlacedTypes((p) => p.filter((x) => x !== t))}
                markers={markers}
                onMarkersChange={setMarkers}
                onSearch={runSearch}
                searching={searching}
              />
            </div>

            {lastStats && <StatsReadout stats={lastStats} cellTypes={currentRoi.cellTypes} />}

            {searchError && <ErrorBanner message={searchError} onRetry={runSearch} />}

            {literatureResult && placedTypes.length >= 2 && (
              <div className="flex flex-col gap-3">
                {literatureResult.demo && (
                  <div className="flex items-center gap-2 rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-accent-soft">
                    <Sparkles className="size-3.5 shrink-0" aria-hidden />
                    Demo mode: the backend has no ANTHROPIC_API_KEY configured, so these are illustrative
                    example patterns, not a live literature search.
                  </div>
                )}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
                  <MindMap
                    placedTypes={placedTypes}
                    cellTypes={currentRoi.cellTypes}
                    result={literatureResult}
                    selected={selectedSatellite}
                    onSelect={setSelectedSatellite}
                  />
                  <DetailPanel result={literatureResult} selected={selectedSatellite} />
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

export default App
