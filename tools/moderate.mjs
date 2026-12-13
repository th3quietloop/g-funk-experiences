import { database } from '../server.mjs'

const args = process.argv.slice(2)
const hosted = args[0] === '--hosted'
if (hosted) args.shift()
const [action = 'pending', raw] = args
const id = Number(raw)

function moderate(db) {
  if (action === 'pending' || action === 'approved') {
    return db
      .prepare('SELECT id,created,name,city,region,story FROM memories WHERE approved=? ORDER BY id')
      .all(Number(action === 'approved'))
  }
  if (['approve', 'reject', 'hide'].includes(action) && Number.isSafeInteger(id)) {
    const q =
      action === 'reject'
        ? db.prepare('DELETE FROM memories WHERE id=? AND approved=0')
        : db.prepare('UPDATE memories SET approved=' + Number(action === 'approve') + ' WHERE id=?')
    return q.run(id).changes ? 'Updated' : 'Nothing changed'
  }
  return 'Use pending, approved, approve ID, hide ID or reject ID.'
}

if (hosted) {
  const { withCommunity } = await import('../storage.mjs')
  console.table(await withCommunity(moderate))
} else {
  const db = database()
  try {
    console.table(moderate(db))
  } finally {
    db.close()
  }
}
