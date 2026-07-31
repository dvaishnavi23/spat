import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { RoiContext } from "@/lib/types"

interface RoiContextFieldsProps {
  context: RoiContext
  onChange: (context: RoiContext) => void
}

export function RoiContextFields({ context, onChange }: RoiContextFieldsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="roi-tissue">Tissue / organ</Label>
        <Input
          id="roi-tissue"
          placeholder="e.g. lymph node"
          value={context.tissue}
          onChange={(e) => onChange({ ...context, tissue: e.target.value })}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="roi-region">Region within tissue</Label>
        <Input
          id="roi-region"
          placeholder="e.g. paracortex, tumor core"
          value={context.region}
          onChange={(e) => onChange({ ...context, region: e.target.value })}
        />
      </div>
    </div>
  )
}
