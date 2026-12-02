/** Level 1 tuning knobs. */
export const CONFIG = {
  /** Correct tags for one objective must be at least this many hex steps apart. */
  minTagSpacing: 2,
  /** Overlap brightness (0..1) above which the lens shows a spot as "high in every switched-on gene". */
  overlapThreshold: 0.5,
} as const
