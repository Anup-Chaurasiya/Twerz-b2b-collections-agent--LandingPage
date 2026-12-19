// Only fixed signal names and numeric metrics leave the Worker.
export async function notify(url, payload, transport = fetch) {
  if (!url || new URL(url).protocol !== 'https:') throw new Error('Missing HTTPS monitor')
  const response = await transport(url, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  })
  await response.body?.cancel()
  if (!response.ok) throw new Error('Monitor unavailable')
}
