import type { LiteratureResult, MarkerDefinitions, RoiContext, SpatialStats } from "./types"

export interface LiteratureSearchRequest {
  cellTypes: string[]
  markers: MarkerDefinitions
  context: RoiContext
  stats: SpatialStats
}

export class ApiError extends Error {}

export async function searchLiterature(
  payload: LiteratureSearchRequest
): Promise<LiteratureResult> {
  let res: Response
  try {
    res = await fetch("/api/literature-search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new ApiError("Could not reach the server. Check your connection and retry.")
  }

  if (!res.ok) {
    let message = `Search failed (${res.status}).`
    try {
      const body = await res.json()
      if (body?.error) message = body.error
    } catch {
      // ignore, use default message
    }
    throw new ApiError(message)
  }

  return (await res.json()) as LiteratureResult
}
