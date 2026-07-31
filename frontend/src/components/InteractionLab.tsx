import { Search, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CellTypeToken } from "@/components/CellTypeToken"
import { DropZone } from "@/components/DropZone"
import { MarkerDefinitions } from "@/components/MarkerDefinitions"
import type { MarkerDefinitions as MarkerDefinitionsType } from "@/lib/types"

interface InteractionLabProps {
  cellTypes: string[]
  placed: string[]
  onPlace: (cellType: string) => void
  onRemove: (cellType: string) => void
  markers: MarkerDefinitionsType
  onMarkersChange: (markers: MarkerDefinitionsType) => void
  onSearch: () => void
  searching: boolean
}

export function InteractionLab({
  cellTypes,
  placed,
  onPlace,
  onRemove,
  markers,
  onMarkersChange,
  onSearch,
  searching,
}: InteractionLabProps) {
  const placedSet = new Set(placed)

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-panel-border bg-panel/60 p-4">
      <div>
        <h2 className="font-display text-lg font-medium">Interaction lab</h2>
        <p className="text-xs text-muted-foreground">
          Drag two or more cell types together to test how they relate in space.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {cellTypes.map((type) => (
          <CellTypeToken
            key={type}
            cellType={type}
            cellTypes={cellTypes}
            placed={placedSet.has(type)}
            onToggle={(t) => (placedSet.has(t) ? onRemove(t) : onPlace(t))}
          />
        ))}
      </div>

      <MarkerDefinitions cellTypes={cellTypes} markers={markers} onChange={onMarkersChange} />

      <DropZone placed={placed} cellTypes={cellTypes} onDrop={onPlace} onRemove={onRemove} />

      <Button onClick={onSearch} disabled={placed.length < 2 || searching} className="gap-2 self-start">
        {searching ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
        {searching ? "Searching literature…" : "Search literature"}
      </Button>
    </div>
  )
}
