import fs from 'node:fs'
import path from 'node:path'
import initSqlJs from 'sql.js'

const dataDir = path.resolve(process.cwd(), 'data')
fs.mkdirSync(dataDir, { recursive: true })

const dbPath = process.env.EVERLINE_DB_PATH || path.join(dataDir, 'everline.db')
let db = null
let txDepth = 0

function persistDb() {
  if (!db || txDepth > 0) return
  const binary = db.export()
  const tmpPath = `${dbPath}.tmp`
  fs.writeFileSync(tmpPath, Buffer.from(binary))
  fs.renameSync(tmpPath, dbPath)
}

export async function initDb() {
  if (db) return db
  const SQL = await initSqlJs()
  if (fs.existsSync(dbPath)) {
    const fileBuf = fs.readFileSync(dbPath)
    db = new SQL.Database(fileBuf)
  } else {
    db = new SQL.Database()
  }

  db.run('PRAGMA foreign_keys = ON;')
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      daily_goal TEXT NOT NULL DEFAULT 'Show up for at least 25 minutes daily',
      reminder_time TEXT NOT NULL DEFAULT '20:00',
      reminders_enabled INTEGER NOT NULL DEFAULT 1,
      freeze_tokens INTEGER NOT NULL DEFAULT 1,
      avatar_url TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      privacy TEXT NOT NULL DEFAULT 'public',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS check_ins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      date_key TEXT NOT NULL,
      note TEXT NOT NULL,
      tag TEXT NOT NULL DEFAULT 'deep-work',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, date_key)
    );

    CREATE INDEX IF NOT EXISTS idx_check_ins_user_date
      ON check_ins(user_id, date_key);

    CREATE TABLE IF NOT EXISTS frozen_days (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      date_key TEXT NOT NULL,
      PRIMARY KEY(user_id, date_key)
    );

    CREATE TABLE IF NOT EXISTS follows (
      follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY(follower_id, target_user_id)
    );
  `)

  const existingCols = new Set(
    queryAll('PRAGMA table_info(users)').map((col) => col.name)
  )
  if (!existingCols.has('avatar_url')) {
    db.run("ALTER TABLE users ADD COLUMN avatar_url TEXT NOT NULL DEFAULT '';")
  }
  if (!existingCols.has('bio')) {
    db.run("ALTER TABLE users ADD COLUMN bio TEXT NOT NULL DEFAULT '';")
  }
  if (!existingCols.has('privacy')) {
    db.run("ALTER TABLE users ADD COLUMN privacy TEXT NOT NULL DEFAULT 'public';")
  }

  persistDb()
  return db
}

export function queryOne(sql, params = []) {
  const stmt = db.prepare(sql)
  try {
    stmt.bind(params)
    if (!stmt.step()) return null
    return stmt.getAsObject()
  } finally {
    stmt.free()
  }
}

export function queryAll(sql, params = []) {
  const stmt = db.prepare(sql)
  const rows = []
  try {
    stmt.bind(params)
    while (stmt.step()) {
      rows.push(stmt.getAsObject())
    }
    return rows
  } finally {
    stmt.free()
  }
}

export function execute(sql, params = []) {
  db.run(sql, params)
  const row = queryOne('SELECT last_insert_rowid() AS id, changes() AS changes')
  persistDb()
  return {
    lastInsertRowid: row ? Number(row.id) : 0,
    changes: row ? Number(row.changes) : 0,
  }
}

export function inTransaction(fn) {
  txDepth += 1
  if (txDepth === 1) {
    db.run('BEGIN;')
  }
  try {
    const result = fn()
    if (txDepth === 1) {
      db.run('COMMIT;')
    }
    txDepth -= 1
    persistDb()
    return result
  } catch (err) {
    if (txDepth === 1) {
      try {
        db.run('ROLLBACK;')
      } catch {
        // ignore rollback error
      }
    }
    txDepth -= 1
    throw err
  }
}
