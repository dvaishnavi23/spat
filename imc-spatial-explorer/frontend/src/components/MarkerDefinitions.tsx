import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ChevronRight } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion"
import type { MarkerDefinitions as MarkerDefinitionsType } from "@/lib/types"

interface MarkerDefinitionsProps {
  cellTypes: string[]
  markers: MarkerDefinitionsType
  onChange: (markers: MarkerDefinitionsType) => void
}

export function MarkerDefinitions({ cellTypes, markers, onChange }: MarkerDefinitionsProps) {
  const [open, setOpen] = useState(false)
  const reducedMotion = usePrefersReducedMotion()

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
      >
        <motion.span
          animate={{ rotate: open ? 90 : 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
          className="flex"
        >
          <ChevronRight className="size-3.5" />
        </motion.span>
        Define markers (optional)
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reducedMotion ? undefined : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="mt-3 grid grid-cols-1 gap-3 rounded-md border border-panel-border bg-muted/20 p-3 sm:grid-cols-2">
              {cellTypes.map((type) => (
                <div key={type} className="flex flex-col gap-1">
                  <Label htmlFor={`marker-${type}`} className="text-xs">
                    {type}
                  </Label>
                  <Input
                    id={`marker-${type}`}
                    placeholder="e.g. CD3+, CD8+"
                    value={markers[type] ?? ""}
                    onChange={(e) => onChange({ ...markers, [type]: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
