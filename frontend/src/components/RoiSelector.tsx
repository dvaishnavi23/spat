import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { RoiGroup } from "@/lib/types"

interface RoiSelectorProps {
  roiGroups: RoiGroup[]
  selectedId: string
  onSelect: (id: string) => void
}

export function RoiSelector({ roiGroups, selectedId, onSelect }: RoiSelectorProps) {
  return (
    <Tabs value={selectedId} onValueChange={onSelect}>
      <TabsList className="w-full justify-start overflow-x-auto">
        {roiGroups.map((roi) => (
          <TabsTrigger key={roi.id} value={roi.id} className="gap-2">
            {roi.id}
            <span className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              {roi.cells.length}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
