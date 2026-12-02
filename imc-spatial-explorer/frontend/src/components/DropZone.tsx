import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { X } from "lucide-react"
import { colorForCellType } from "@/lib/colors"
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion"

interface DropZoneProps {
  placed: string[]
  cellTypes: string[]
  onDrop: (cellType: string) => void
  onRemove: (cellType: string) => void
}

export function DropZone({ placed, cellTypes, onDrop, onRemove }: DropZoneProps) {
  const [dragOver, setDragOver] = useState(false)
  const reducedMotion = usePrefersReducedMotion()

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        const type = e.dataTransfer.getData("text/plain")
        if (type) onDrop(type)
      }}
      className={`flex min-h-20 flex-wrap items-center gap-2 rounded-lg border-2 border-dashed p-4 transition-colors ${
        dragOver ? "border-accent bg-accent/5" : "border-panel-border bg-muted/20"
      }`}
    >
      {placed.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Drag cell types here, or tap a token above to place it. Best with 2–4 types —
          it still works beyond that, just gets visually busier.
        </p>
      )}
      <AnimatePresence initial={false}>
        {placed.map((type) => {
          const color = colorForCellType(type, cellTypes)
          return (
            <motion.div
              key={type}
              layout
              initial={reducedMotion ? undefined : { opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              transition={{ type: "spring", stiffness: 420, damping: 22 }}
              className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: color, color, backgroundColor: `${color}1a` }}
            >
              <span className="size-2 rounded-full" style={{ backgroundColor: color }} aria-hidden />
              {type}
              <button
                type="button"
                onClick={() => onRemove(type)}
                aria-label={`Remove ${type}`}
                className="ml-0.5 rounded-full outline-none hover:brightness-125 focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="size-3.5" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
