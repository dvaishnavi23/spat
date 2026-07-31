import { colorForCellType } from "@/lib/colors"

interface LegendProps {
  cellTypes: string[]
}

export function Legend({ cellTypes }: LegendProps) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 px-1 py-2 text-xs">
      {cellTypes.map((type) => (
        <div key={type} className="flex items-center gap-1.5">
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: colorForCellType(type, cellTypes) }}
            aria-hidden
          />
          <span className="text-muted-foreground">{type}</span>
        </div>
      ))}
    </div>
  )
}
