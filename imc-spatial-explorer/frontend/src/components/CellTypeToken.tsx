import { colorForCellType } from "@/lib/colors"

interface CellTypeTokenProps {
  cellType: string
  cellTypes: string[]
  placed: boolean
  onToggle: (cellType: string) => void
}

export function CellTypeToken({ cellType, cellTypes, placed, onToggle }: CellTypeTokenProps) {
  const color = colorForCellType(cellType, cellTypes)

  return (
    <button
      type="button"
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", cellType)
        e.dataTransfer.effectAllowed = "copy"
      }}
      onClick={() => onToggle(cellType)}
      aria-pressed={placed}
      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
        placed
          ? "cursor-grab border-transparent bg-muted/40 text-muted-foreground opacity-50"
          : "cursor-grab border-panel-border bg-panel text-foreground hover:brightness-110 active:cursor-grabbing"
      }`}
    >
      <span className="size-2 rounded-full" style={{ backgroundColor: color }} aria-hidden />
      {cellType}
    </button>
  )
}
