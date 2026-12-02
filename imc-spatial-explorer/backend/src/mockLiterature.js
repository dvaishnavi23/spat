/**
 * Demo-mode literature results, used when no ANTHROPIC_API_KEY is configured
 * (or DEMO_MODE is forced on) so the full app — including the mind map —
 * can be explored without an API key. This is illustrative content, not a
 * real literature search: every pattern's "source" is labeled as such
 * rather than faking a citation, in keeping with the app's own policy of
 * not overstating what's actually verified.
 */

function normalize(type) {
  return type.trim().toLowerCase()
}

function pairKey(a, b) {
  return [normalize(a), normalize(b)].sort().join("|")
}

// Curated, plausible ligand-receptor patterns for the cell type vocabulary
// used by the built-in example dataset. Not every pair has an entry —
// some intentionally resolve to zero patterns, mirroring the real
// endpoint's "zero is a correct answer" behavior.
const KNOWN_PATTERNS = {
  "b cell|t cell": [
    { label: "CD40L-CD40", mechanism: "Helper T cell CD40L engagement drives B cell activation and class switching." },
    { label: "ICOS-ICOSL", mechanism: "Costimulatory signaling supports sustained T-B conjugate formation in follicles." },
  ],
  "dendritic cell|t cell": [
    { label: "MHCII-TCR", mechanism: "Antigen presentation by dendritic cells primes naive T cell activation." },
    { label: "CD80/86-CD28", mechanism: "Costimulatory ligation is required alongside antigen recognition for full T cell priming." },
  ],
  "macrophage|t cell": [
    { label: "IFNG-IFNGR", mechanism: "T cell-derived interferon-gamma polarizes nearby macrophages toward an activated state." },
  ],
  "b cell|dendritic cell": [
    { label: "BAFF-BAFFR", mechanism: "Dendritic cell-derived BAFF supports B cell survival and maturation." },
  ],
  "b cell|macrophage": [
    { label: "C3-CR", mechanism: "Complement opsonization links B cell-derived immune complexes to macrophage clearance." },
  ],
  "dendritic cell|macrophage": [],
  "b cell|tfh cell": [
    { label: "IL21-IL21R", mechanism: "Tfh-derived IL-21 drives germinal center B cell proliferation and differentiation." },
    { label: "CD40L-CD40", mechanism: "Cognate Tfh help licenses B cell class switching within the germinal center." },
    { label: "ICOS-ICOSL", mechanism: "ICOS-ICOSL engagement sustains Tfh-B cell conjugates during the germinal center reaction." },
  ],
  "dendritic cell|tfh cell": [
    { label: "PD1-PDL1", mechanism: "Checkpoint signaling tunes Tfh differentiation during dendritic cell priming." },
  ],
  "t cell|tumor cell": [
    { label: "PD1-PDL1", mechanism: "Tumor PD-L1 expression suppresses cytotoxic T cell effector function at the tumor-immune interface." },
    { label: "MHCI-TCR", mechanism: "Tumor antigen presentation via MHC-I enables direct T cell receptor recognition." },
  ],
  "cytotoxic t cell|tumor cell": [
    { label: "PD1-PDL1", mechanism: "Checkpoint engagement dampens cytotoxic killing capacity near the tumor margin." },
    { label: "FASL-FAS", mechanism: "Cytotoxic T cells can trigger FAS-mediated apoptosis in adjacent tumor cells." },
    { label: "MHCI-TCR", mechanism: "MHC-I restricted antigen recognition licenses direct cytotoxic engagement." },
  ],
  "macrophage|tumor cell": [
    { label: "CD47-SIRPA", mechanism: "Tumor CD47 delivers a 'do not eat' signal that limits macrophage-mediated clearance." },
    { label: "CSF1-CSF1R", mechanism: "Tumor-derived CSF1 recruits and polarizes tumor-associated macrophages." },
  ],
  "cytotoxic t cell|macrophage": [
    { label: "IFNG-IFNGR", mechanism: "Cytotoxic T cell interferon-gamma reinforces nearby macrophage activation." },
  ],
  "stromal cell|t cell": [
    { label: "CXCL12-CXCR4", mechanism: "Stromal chemokine gradients help retain and position T cells within the tissue." },
  ],
  "b cell|stromal cell": [
    { label: "CXCL13-CXCR5", mechanism: "Stromal CXCL13 organizes B cell positioning into follicular structures." },
  ],
  "dendritic cell|stromal cell": [],
  "stromal cell|tumor cell": [
    { label: "TGFB-TGFBR", mechanism: "Stromal TGF-beta signaling contributes to an immunosuppressive tumor microenvironment." },
  ],
  "macrophage|stromal cell": [
    { label: "CSF1-CSF1R", mechanism: "Stromal CSF1 supports macrophage survival and differentiation in situ." },
  ],
}

const GENERIC_POOL = [
  { label: "MHCI-TCR", mechanism: "Antigen presentation supports direct cognate recognition between these cell types." },
  { label: "CD40L-CD40", mechanism: "Costimulatory signaling can support activation between these populations when in proximity." },
  { label: "PD1-PDL1", mechanism: "Checkpoint receptor-ligand engagement may modulate local immune activity between these types." },
  { label: "CXCR4-CXCL12", mechanism: "Chemokine signaling can influence relative positioning of these cell types within tissue." },
  { label: "ICOS-ICOSL", mechanism: "Costimulatory engagement can reinforce sustained contact between these populations." },
]

function hashString(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

function genericPatternsFor(a, b, maxPatterns) {
  const key = pairKey(a, b)
  const h = hashString(key)
  const count = h % 3 // 0, 1, or 2 -- zero is a legitimate outcome, matching the real endpoint's contract
  const patterns = []
  for (let i = 0; i < Math.min(count, maxPatterns); i++) {
    patterns.push(GENERIC_POOL[(h + i) % GENERIC_POOL.length])
  }
  return patterns
}

/** Builds a demo LiteratureResult with the same shape the real endpoint returns. */
export function buildMockLiteratureResult(pairs, maxPatterns) {
  const edges = pairs.map(([a, b]) => {
    const key = pairKey(a, b)
    const known = KNOWN_PATTERNS[key]
    const patterns = (known ?? genericPatternsFor(a, b, maxPatterns))
      .slice(0, maxPatterns)
      .map((p) => ({ ...p, source: "Illustrative example (demo mode, no ANTHROPIC_API_KEY configured)" }))
    return { pair: [a, b], patterns }
  })
  return { edges, demo: true }
}
