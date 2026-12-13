import { processMuseum } from '../server.mjs'
import { withCommunity } from '../storage.mjs'

function json(status, data) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

export default {
  async fetch(request) {
    const origin = request.headers.get('origin')
    if (origin && origin !== new URL(request.url).origin)
      return json(403, { error: 'Use the museum website.' })
    if (request.method !== 'POST' || !request.headers.get('content-type')?.startsWith('application/json')) {
      return json(405, { error: 'Expected JSON.' })
    }
    try {
      const body = await request.text()
      if (body.length > 4096) return json(400, { error: 'Message too long.' })
      const input = JSON.parse(body)
      if (!/^[0-9a-f-]{36}$/.test(input?.key)) return json(400, { error: 'Refresh to start a session.' })
      const result = await withCommunity((db) => processMuseum(db, input))
      return json(result.status, result.data)
    } catch (error) {
      if (error instanceof SyntaxError) return json(400, { error: 'Invalid input.' })
      console.error('Community request failed', error.name)
      return json(503, { error: 'The museum is busy. Please try again.' })
    }
  },
}
