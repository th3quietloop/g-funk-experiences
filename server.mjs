import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'

export const dataDir = process.env.GFUNK_DATA_DIR || join(homedir(), '.local', 'share', 'g-funk-museum')
export function database(location = dataDir) {
  if (location !== ':memory:') mkdirSync(location, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(location === ':memory:' ? location : join(location, 'museum.sqlite'))
  db.exec(`
  PRAGMA busy_timeout=2500;
  CREATE TABLE IF NOT EXISTS memories(id INTEGER PRIMARY KEY,who TEXT, name TEXT,city TEXT,region INTEGER,story TEXT,approved INTEGER DEFAULT 0,created TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS votes(who TEXT PRIMARY KEY,choice INTEGER);
  CREATE TABLE IF NOT EXISTS signup(who TEXT PRIMARY KEY,email TEXT,phone TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
 `)
  return db
}
function state(db, who) {
  const counts = [0, 0, 0]
  for (const row of db.prepare('SELECT choice,COUNT(*) AS n FROM votes GROUP BY choice').all())
    counts[row.choice] = row.n
  return {
    counts,
    vote: db.prepare('SELECT choice FROM votes WHERE who=?').get(who)?.choice ?? -1,
    joined: !!db.prepare('SELECT 1 FROM signup WHERE who=?').get(who),
    pending: db.prepare('SELECT COUNT(*) AS n FROM memories WHERE who=? AND approved=0').get(who).n,
    memories: db
      .prepare('SELECT name,city,region,story FROM memories WHERE approved=1 ORDER BY id DESC LIMIT 300')
      .all(),
  }
}
const clean = (value, max) => (typeof value === 'string' && value.length <= max ? value.trim() : '')
export function museumAPI(db) {
  return async function (req, res, next) {
    if (req.url !== '/api/museum') return next()
    const send = (status, json) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(json))
    }
    const fail = (msg) => send(400, { error: msg })
    try {
      if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
        return send(403, { error: 'Use the local museum.' })
      if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json'))
        return send(405, { error: 'Expected JSON.' })
      let body = ''
      req.setEncoding('utf8')
      for await (const data of req) {
        body += data
        if (body.length > 4096) return fail('Message too long.')
      }
      const input = JSON.parse(body)
      const result = processMuseum(db, input)
      send(result.status, result.data)
    } catch (e) {
      if (e instanceof SyntaxError) fail('Invalid input.')
      else send(500, { error: 'Local storage is unavailable.' })
    }
  }
}

export function processMuseum(db, input) {
  const fail = (error) => ({ status: 400, data: { error } })
  if (!/^[0-9a-f-]{36}$/.test(input?.key)) return fail('Refresh to start a session.')
  const who = createHash('sha256').update(input.key).digest('hex')
  switch (input.action) {
    case 'read':
      break
    case 'vote':
      if (![0, 1, 2].includes(input.choice)) return fail('Choose one track.')
      db.prepare('INSERT OR REPLACE INTO votes VALUES (?,?)').run(who, input.choice)
      break
    case 'memory': {
      const name = clean(input.name, 32) || 'Anonymous'
      const city = clean(input.city, 52),
        story = clean(input.story, 260)
      if (!city || !story || !Number.isInteger(input.region) || input.region < 0 || input.region > 5)
        return fail('Add a memory, city and region.')
      if (db.prepare('SELECT COUNT(*) AS n FROM memories WHERE who=? AND approved=0').get(who).n >= 5)
        return fail('Five memories are already in review.')
      db.prepare('INSERT INTO memories(who,name,city,region,story) VALUES(?,?,?,?,?)').run(
        who,
        name,
        city,
        input.region,
        story,
      )
      break
    }
    case 'join': {
      const email = clean(input.email, 254),
        phone = clean(input.phone, 30)
      if (!/^\S+@\S+\.\S+$/.test(email) || !input.consent)
        return fail('Add an email and confirm the request.')
      if (phone && (!input.sms || !/^\+?[\d() .-]{7,29}$/.test(phone) || phone.replace(/\D/g, '').length < 7))
        return fail('Check the phone number and text opt-in.')
      db.prepare('INSERT OR REPLACE INTO signup(who,email,phone) VALUES(?,?,?)').run(who, email, phone)
      break
    }
    case 'leave':
      db.prepare('DELETE FROM signup WHERE who=?').run(who)
      break
    case 'forget':
      db.exec('BEGIN')
      try {
        for (const table of ['signup', 'votes', 'memories'])
          db.prepare('DELETE FROM ' + table + ' WHERE who=?').run(who)
        db.exec('COMMIT')
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
      break
    default:
      return fail('Unknown action.')
  }
  return { status: 200, data: state(db, who) }
}
