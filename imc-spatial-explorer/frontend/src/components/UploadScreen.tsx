import { useCallback, useRef, useState } from "react"
import { motion } from "framer-motion"
import { Microscope, Upload, Sparkles, FileWarning } from "lucide-react"
import { Button } from "@/components/ui/button"
import { parseCsvFile } from "@/lib/csv"
import type { ParsedCsv } from "@/lib/types"

interface UploadScreenProps {
  onParsed: (csv: ParsedCsv) => void
  onExample: () => void
}

export function UploadScreen({ onParsed, onExample }: UploadScreenProps) {
  const [dragActive, setDragActive] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(
    async (file: File) => {
      setError(null)
      setBusy(true)
      try {
        const parsed = await parseCsvFile(file)
        if (parsed.headers.length === 0 || parsed.rows.length === 0) {
          setError("That CSV looks empty or unparsable. Check the file and try again.")
          return
        }
        onParsed(parsed)
      } catch {
        setError("Could not parse that file as CSV. Check the format and try again.")
      } finally {
        setBusy(false)
      }
    },
    [onParsed]
  )

  return (
    <div className="mx-auto flex min-h-[80svh] max-w-2xl flex-col items-center justify-center gap-8 px-4 py-16 text-center">
      <div className="flex flex-col items-center gap-3">
        <div className="flex size-14 items-center justify-center rounded-full border border-panel-border bg-panel text-accent">
          <Microscope className="size-7" aria-hidden />
        </div>
        <h1 className="font-display text-3xl font-medium text-foreground sm:text-4xl">
          IMC Spatial Interaction Explorer
        </h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Upload a segmented cell-level CSV — per-cell X/Y position, cell type, and ROI —
          to explore each region as a real coordinate map and interrogate spatial
          interactions against current literature.
        </p>
      </div>

      <motion.div
        onDragOver={(e) => {
          e.preventDefault()
          setDragActive(true)
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragActive(false)
          const file = e.dataTransfer.files?.[0]
          if (file) void handleFile(file)
        }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Upload CSV file"
        animate={{ scale: dragActive ? 1.02 : 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className={`flex w-full cursor-pointer flex-col items-center gap-3 rounded-lg border-2 border-dashed p-10 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
          dragActive ? "border-accent bg-accent/5" : "border-panel-border bg-panel/40"
        }`}
      >
        <Upload className="size-8 text-accent-soft" aria-hidden />
        <div className="text-sm text-foreground">
          <span className="font-medium text-accent-soft">Click to browse</span> or drag and drop a CSV
        </div>
        <div className="text-xs text-muted-foreground">
          {busy ? "Parsing…" : "Per-cell rows with X, Y, cell type, and ROI/image ID columns"}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFile(file)
            e.target.value = ""
          }}
        />
      </motion.div>

      {error && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
          <FileWarning className="size-4 shrink-0" aria-hidden />
          {error}
        </div>
      )}

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px w-10 bg-panel-border" />
        or
        <span className="h-px w-10 bg-panel-border" />
      </div>

      <Button variant="outline" size="lg" onClick={onExample} className="gap-2">
        <Sparkles className="size-4" aria-hidden />
        Load example dataset
      </Button>
      <p className="max-w-sm text-xs text-muted-foreground">
        Generates synthetic multi-ROI IMC-like data (lymph node + tumor) client-side, so
        you can explore the whole app with zero setup.
      </p>
    </div>
  )
}
