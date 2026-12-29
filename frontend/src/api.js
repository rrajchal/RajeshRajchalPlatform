export async function checkApi() {
  try {
    const response = await fetch('/api/health', {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    return response.ok && (await response.json())?.status === 'ok'
  } catch {
    return false
  }
}
