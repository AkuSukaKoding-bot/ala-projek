import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { execute, initDb, inTransaction, queryAll, queryOne } from './db.js'
import {
  attachOptionalUser,
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  requireAuth,
  setSessionCookie,
  verifyPassword,
} from './auth.js'
import {
  TAG_OPTIONS,
  addDays,
  computeStats,
  toDateKey,
} from '../src/utils/streak.js'

const VALID_TAGS = new Set(TAG_OPTIONS.map((t) => t.id))
const VALID_PRIVACY = new Set(['public', 'followers', 'private'])
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/
const USERNAME_RE = /^[a-z0-9._-]{3,24}$/
const TONES = ['purple', 'pink', 'blue', 'green', 'cyan', 'amber']
const USER_COLS =
  'id, username, daily_goal, reminder_time, reminders_enabled, freeze_tokens, avatar_url, bio, privacy, created_at'

function normalizeUsername(raw) {
  return String(raw || '').trim().toLowerCase()
}

function sanitizeAvatarUrl(raw) {
  const val = String(raw || '').trim()
  if (!val) return ''
  if (val.startsWith('data:image/')) {
    if (
      !/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(val)
    ) {
      return null
    }
    if (val.length > 350000) return null
    return val
  }
  if (/^https:\/\/[^\s]{1,500}$/i.test(val)) {
    return val
  }
  return null
}

function getServerDateBounds() {
  const utcToday = new Date().toISOString().slice(0, 10)
  return {
    minToday: addDays(utcToday, -1),
    maxToday: addDays(utcToday, 1),
    utcToday,
  }
}

function buildUserState(user) {
  const rows = queryAll(
    'SELECT date_key, note, tag, created_at, updated_at FROM check_ins WHERE user_id = ? ORDER BY date_key ASC',
    [user.id]
  )
  const checkIns = {}
  for (const row of rows) {
    checkIns[row.date_key] = {
      note: row.note,
      tag: row.tag,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  }

  const frozenRows = queryAll(
    'SELECT date_key FROM frozen_days WHERE user_id = ? ORDER BY date_key ASC',
    [user.id]
  )
  const frozenDays = frozenRows.map((r) => r.date_key)

  const followersList = queryAll(
    `SELECT u.id AS userId, u.username, u.avatar_url AS avatarUrl, u.privacy
     FROM follows f
     JOIN users u ON u.id = f.follower_id
     WHERE f.target_user_id = ?
     ORDER BY u.username ASC`,
    [user.id]
  )
  const followingList = queryAll(
    `SELECT u.id AS userId, u.username, u.avatar_url AS avatarUrl, u.privacy
     FROM follows f
     JOIN users u ON u.id = f.target_user_id
     WHERE f.follower_id = ?
     ORDER BY u.username ASC`,
    [user.id]
  )

  return {
    profile: {
      username: user.username,
      plan: 'Synced account',
      dailyGoal: user.daily_goal,
      reminderTime: user.reminder_time,
      remindersEnabled: Boolean(user.reminders_enabled),
      avatarUrl: user.avatar_url || '',
      bio: user.bio || '',
      privacy: VALID_PRIVACY.has(user.privacy) ? user.privacy : 'public',
      joinedAt: user.created_at,
      followersCount: followersList.length,
      followingCount: followingList.length,
      followersList,
      followingList,
    },
    checkIns,
    frozenDays,
    freezeTokens: Number(user.freeze_tokens) || 0,
  }
}

function buildLeaderboard(currentUserId = null, referenceDateKey = null) {
  const todayKey =
    referenceDateKey && DATE_KEY_RE.test(referenceDateKey)
      ? referenceDateKey
      : toDateKey()

  const users = queryAll(
    'SELECT id, username, daily_goal, avatar_url, bio, privacy, created_at FROM users ORDER BY id ASC'
  )
  const allCheckIns = queryAll('SELECT user_id, date_key FROM check_ins')
  const allFrozen = queryAll('SELECT user_id, date_key FROM frozen_days')
  const allFollows = queryAll('SELECT follower_id, target_user_id FROM follows')

  const followerCountMap = new Map()
  const followingCountMap = new Map()
  const viewerFollowSet = new Set()

  for (const row of allFollows) {
    const followerId = Number(row.follower_id)
    const targetId = Number(row.target_user_id)
    followingCountMap.set(followerId, (followingCountMap.get(followerId) || 0) + 1)
    followerCountMap.set(targetId, (followerCountMap.get(targetId) || 0) + 1)
    if (currentUserId !== null && followerId === Number(currentUserId)) {
      viewerFollowSet.add(targetId)
    }
  }

  const checkInMap = new Map()
  for (const row of allCheckIns) {
    const uid = Number(row.user_id)
    if (!checkInMap.has(uid)) checkInMap.set(uid, {})
    checkInMap.get(uid)[row.date_key] = { note: '', tag: 'deep-work' }
  }

  const frozenMap = new Map()
  for (const row of allFrozen) {
    const uid = Number(row.user_id)
    if (!frozenMap.has(uid)) frozenMap.set(uid, [])
    frozenMap.get(uid).push(row.date_key)
  }

  const ranked = users
    .filter((u) => {
      const uid = Number(u.id)
      const isSelf = currentUserId !== null && uid === Number(currentUserId)
      return u.privacy !== 'private' || isSelf
    })
    .map((u) => {
      const uid = Number(u.id)
      const userCheckIns = checkInMap.get(uid) || {}
      const userFrozen = frozenMap.get(uid) || []
      const stats = computeStats(userCheckIns, userFrozen, todayKey)
      const isSelf = currentUserId !== null && uid === Number(currentUserId)
      const privacy = VALID_PRIVACY.has(u.privacy) ? u.privacy : 'public'
      const canSeeDetails =
        isSelf || privacy === 'public' || (privacy === 'followers' && viewerFollowSet.has(uid))

      return {
        id: `user-${uid}`,
        userId: uid,
        name: u.username,
        avatarUrl: u.avatar_url || '',
        bio: canSeeDetails ? u.bio || '' : '',
        privacy,
        joinedAt: u.created_at,
        streakStartedAt: canSeeDetails ? stats.streakStartedAt : null,
        followersCount: followerCountMap.get(uid) || 0,
        followingCount: followingCountMap.get(uid) || 0,
        streak: stats.currentStreak,
        longestStreak: canSeeDetails ? stats.longestStreak : null,
        totalCheckIns: canSeeDetails ? stats.totalCheckIns : null,
        initials: u.username.slice(0, 2).toUpperCase(),
        tone: isSelf ? 'purple' : TONES[uid % TONES.length],
        tag: isSelf ? 'You' : canSeeDetails ? u.daily_goal.slice(0, 32) : 'Followers only',
        friend: isSelf || viewerFollowSet.has(uid),
        isSelf,
      }
    })

  return ranked
    .sort(
      (a, b) =>
        b.streak - a.streak ||
        (b.totalCheckIns || 0) - (a.totalCheckIns || 0) ||
        a.name.localeCompare(b.name)
    )
    .map((entry, idx) => ({
      ...entry,
      place: String(idx + 1).padStart(2, '0'),
    }))
}

export async function createApp() {
  await initDb()

  const app = express()
  app.set('trust proxy', 1)
  app.use(express.json({ limit: '512kb' }))
  app.use(attachOptionalUser)

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
  })

  app.get('/api/me', (req, res) => {
    if (!req.user) {
      return res.json({ authenticated: false, user: null, state: null })
    }
    return res.json({
      authenticated: true,
      user: { id: req.user.id, username: req.user.username },
      state: buildUserState(req.user),
    })
  })

  app.post('/api/auth/register', (req, res) => {
    const username = normalizeUsername(req.body?.username)
    const password = String(req.body?.password || '')
    const dailyGoal =
      String(req.body?.dailyGoal || '').trim().slice(0, 80) ||
      'Show up for at least 25 minutes daily'

    if (!USERNAME_RE.test(username)) {
      return res.status(400).json({
        error:
          'Username must be 3-24 characters using lowercase letters, numbers, ".", "_", or "-".',
      })
    }
    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({
        error: 'Password must be between 6 and 128 characters.',
      })
    }

    const existing = queryOne('SELECT id FROM users WHERE username = ?', [
      username,
    ])
    if (existing) {
      return res.status(409).json({ error: 'Username is already taken.' })
    }

    const now = new Date().toISOString()
    const passwordHash = hashPassword(password)
    const { lastInsertRowid } = execute(
      `INSERT INTO users (username, password_hash, daily_goal, created_at)
       VALUES (?, ?, ?, ?)`,
      [username, passwordHash, dailyGoal, now]
    )

    const user = queryOne(
      `SELECT ${USER_COLS} FROM users WHERE id = ?`,
      [lastInsertRowid]
    )

    const token = createSessionToken(user.id)
    setSessionCookie(res, req, token)
    return res.status(201).json({
      authenticated: true,
      user: { id: user.id, username: user.username },
      state: buildUserState(user),
    })
  })

  app.post('/api/auth/login', (req, res) => {
    const username = normalizeUsername(req.body?.username)
    const password = String(req.body?.password || '')

    const user = queryOne('SELECT * FROM users WHERE username = ?', [username])
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid username or password.' })
    }

    const token = createSessionToken(user.id)
    setSessionCookie(res, req, token)
    return res.json({
      authenticated: true,
      user: { id: user.id, username: user.username },
      state: buildUserState(user),
    })
  })

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res)
    return res.json({ ok: true })
  })

  app.patch('/api/profile', requireAuth, (req, res) => {
    const current = req.user
    const nextUsername =
      req.body?.username !== undefined
        ? normalizeUsername(req.body.username)
        : current.username
    if (!USERNAME_RE.test(nextUsername)) {
      return res.status(400).json({
        error:
          'Username must be 3-24 characters using lowercase letters, numbers, ".", "_", or "-".',
      })
    }

    if (nextUsername !== current.username) {
      const taken = queryOne(
        'SELECT id FROM users WHERE username = ? AND id != ?',
        [nextUsername, current.id]
      )
      if (taken) {
        return res.status(409).json({ error: 'Username is already taken.' })
      }
    }

    const dailyGoal =
      req.body?.dailyGoal !== undefined
        ? String(req.body.dailyGoal).trim().slice(0, 80) || 'Show up daily'
        : current.daily_goal
    const reminderTime =
      req.body?.reminderTime !== undefined
        ? String(req.body.reminderTime).slice(0, 10) || '20:00'
        : current.reminder_time
    const remindersEnabled =
      req.body?.remindersEnabled !== undefined
        ? req.body.remindersEnabled
          ? 1
          : 0
        : current.reminders_enabled
    const bio =
      req.body?.bio !== undefined
        ? String(req.body.bio).trim().slice(0, 160)
        : current.bio || ''
    const privacy =
      req.body?.privacy !== undefined
        ? VALID_PRIVACY.has(req.body.privacy)
          ? req.body.privacy
          : null
        : current.privacy || 'public'

    if (!privacy) {
      return res.status(400).json({ error: 'Invalid privacy setting.' })
    }

    let avatarUrl = current.avatar_url || ''
    if (req.body?.avatarUrl !== undefined) {
      const cleaned = sanitizeAvatarUrl(req.body.avatarUrl)
      if (cleaned === null) {
        return res.status(400).json({
          error: 'Invalid avatar image format or file size too large.',
        })
      }
      avatarUrl = cleaned
    }

    execute(
      `UPDATE users
       SET username = ?, daily_goal = ?, reminder_time = ?, reminders_enabled = ?, bio = ?, avatar_url = ?, privacy = ?
       WHERE id = ?`,
      [
        nextUsername,
        dailyGoal,
        reminderTime,
        remindersEnabled,
        bio,
        avatarUrl,
        privacy,
        current.id,
      ]
    )

    const updated = queryOne(
      `SELECT ${USER_COLS} FROM users WHERE id = ?`,
      [current.id]
    )
    return res.json({ state: buildUserState(updated) })
  })

  app.post('/api/check-ins', requireAuth, (req, res) => {
    const dateKey = String(req.body?.dateKey || '').trim()
    if (!DATE_KEY_RE.test(dateKey)) {
      return res.status(400).json({ error: 'Invalid dateKey format.' })
    }

    const tag = VALID_TAGS.has(req.body?.tag) ? req.body.tag : 'deep-work'
    const note =
      String(req.body?.note || '').trim().slice(0, 500) ||
      'Showed up and kept the streak alive.'

    const existing = queryOne(
      'SELECT id, created_at FROM check_ins WHERE user_id = ? AND date_key = ?',
      [req.user.id, dateKey]
    )

    const { minToday, maxToday } = getServerDateBounds()
    if (!existing && (dateKey < minToday || dateKey > maxToday)) {
      return res.status(403).json({
        error:
          'New synced check-ins can only be logged for today to keep the global leaderboard fair.',
      })
    }

    const now = new Date().toISOString()
    inTransaction(() => {
      if (existing) {
        execute(
          'UPDATE check_ins SET note = ?, tag = ?, updated_at = ? WHERE id = ? AND user_id = ?',
          [note, tag, now, existing.id, req.user.id]
        )
      } else {
        execute(
          `INSERT INTO check_ins (user_id, date_key, note, tag, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [req.user.id, dateKey, note, tag, now, now]
        )
        execute(
          'DELETE FROM frozen_days WHERE user_id = ? AND date_key = ?',
          [req.user.id, dateKey]
        )
      }
    })

    const updatedUser = queryOne(
      `SELECT ${USER_COLS} FROM users WHERE id = ?`,
      [req.user.id]
    )
    return res.json({ state: buildUserState(updatedUser) })
  })

  app.delete('/api/check-ins/:dateKey', requireAuth, (req, res) => {
    const dateKey = String(req.params.dateKey || '').trim()
    if (!DATE_KEY_RE.test(dateKey)) {
      return res.status(400).json({ error: 'Invalid dateKey.' })
    }

    execute('DELETE FROM check_ins WHERE user_id = ? AND date_key = ?', [
      req.user.id,
      dateKey,
    ])
    return res.json({ state: buildUserState(req.user) })
  })

  app.post('/api/freeze-yesterday', requireAuth, (req, res) => {
    const clientToday = String(req.body?.todayKey || '').trim()
    const { minToday, maxToday, utcToday } = getServerDateBounds()
    const safeToday =
      DATE_KEY_RE.test(clientToday) &&
      clientToday >= minToday &&
      clientToday <= maxToday
        ? clientToday
        : utcToday
    const yesterday = addDays(safeToday, -1)

    const result = inTransaction(() => {
      const user = queryOne(
        'SELECT freeze_tokens FROM users WHERE id = ?',
        [req.user.id]
      )
      if (!user || Number(user.freeze_tokens) <= 0) {
        return { error: 'No freeze tokens available.', status: 400 }
      }
      const checked = queryOne(
        'SELECT id FROM check_ins WHERE user_id = ? AND date_key = ?',
        [req.user.id, yesterday]
      )
      if (checked) {
        return { error: 'Yesterday is already checked in.', status: 400 }
      }
      const alreadyFrozen = queryOne(
        'SELECT date_key FROM frozen_days WHERE user_id = ? AND date_key = ?',
        [req.user.id, yesterday]
      )
      if (alreadyFrozen) {
        return { error: 'Yesterday is already frozen.', status: 400 }
      }

      execute(
        'UPDATE users SET freeze_tokens = freeze_tokens - 1 WHERE id = ? AND freeze_tokens > 0',
        [req.user.id]
      )
      execute(
        'INSERT INTO frozen_days (user_id, date_key) VALUES (?, ?)',
        [req.user.id, yesterday]
      )
      return { ok: true }
    })

    if (result.error) {
      return res.status(result.status).json({ error: result.error })
    }

    const updatedUser = queryOne(
      `SELECT ${USER_COLS} FROM users WHERE id = ?`,
      [req.user.id]
    )
    return res.json({ state: buildUserState(updatedUser) })
  })

  app.get('/api/users/:username', (req, res) => {
    const targetUsername = normalizeUsername(req.params.username)
    const todayKey = String(req.query?.todayKey || '').trim()
    const safeToday = DATE_KEY_RE.test(todayKey) ? todayKey : toDateKey()

    const target = queryOne(`SELECT ${USER_COLS} FROM users WHERE username = ?`, [
      targetUsername,
    ])
    if (!target) {
      return res.status(404).json({ error: 'User not found.' })
    }

    const viewerId = req.user?.id ?? null
    const isSelf = viewerId !== null && Number(viewerId) === Number(target.id)
    const privacy = VALID_PRIVACY.has(target.privacy) ? target.privacy : 'public'

    if (privacy === 'private' && !isSelf) {
      return res.status(403).json({
        error: 'This profile is private.',
        restricted: true,
        privacy: 'private',
        username: target.username,
      })
    }

    const isFollowing =
      viewerId !== null && !isSelf
        ? Boolean(
            queryOne(
              'SELECT follower_id FROM follows WHERE follower_id = ? AND target_user_id = ?',
              [viewerId, target.id]
            )
          )
        : false

    const followersCount = Number(
      queryOne('SELECT COUNT(*) AS cnt FROM follows WHERE target_user_id = ?', [
        target.id,
      ])?.cnt || 0
    )
    const followingCount = Number(
      queryOne('SELECT COUNT(*) AS cnt FROM follows WHERE follower_id = ?', [
        target.id,
      ])?.cnt || 0
    )

    if (privacy === 'followers' && !isSelf && !isFollowing) {
      return res.json({
        restricted: true,
        profile: {
          userId: Number(target.id),
          username: target.username,
          avatarUrl: target.avatar_url || '',
          privacy: 'followers',
          followersCount,
          followingCount,
          isFollowing: false,
          isSelf: false,
        },
      })
    }

    const rows = queryAll(
      'SELECT date_key FROM check_ins WHERE user_id = ? ORDER BY date_key ASC',
      [target.id]
    )
    const checkIns = {}
    for (const r of rows) checkIns[r.date_key] = { note: '', tag: 'deep-work' }
    const frozenDays = queryAll(
      'SELECT date_key FROM frozen_days WHERE user_id = ?',
      [target.id]
    ).map((r) => r.date_key)

    const stats = computeStats(checkIns, frozenDays, safeToday)

    return res.json({
      restricted: false,
      profile: {
        userId: Number(target.id),
        username: target.username,
        avatarUrl: target.avatar_url || '',
        bio: target.bio || '',
        dailyGoal: target.daily_goal,
        privacy,
        joinedAt: target.created_at,
        followersCount,
        followingCount,
        currentStreak: stats.currentStreak,
        longestStreak: stats.longestStreak,
        totalCheckIns: stats.totalCheckIns,
        consistency: stats.consistency,
        streakStartedAt: stats.streakStartedAt,
        firstCheckInAt: stats.firstCheckInAt,
        isFollowing,
        isSelf,
      },
    })
  })

  app.get('/api/leaderboard', (req, res) => {
    const todayKey = String(req.query?.todayKey || '').trim()
    const leaderboard = buildLeaderboard(req.user?.id ?? null, todayKey)
    return res.json({ leaderboard })
  })

  app.post('/api/follows/:targetUserId', requireAuth, (req, res) => {
    const targetId = Number(req.params.targetUserId)
    if (!Number.isInteger(targetId) || targetId <= 0 || targetId === req.user.id) {
      return res.status(400).json({ error: 'Invalid target user.' })
    }
    const target = queryOne('SELECT id FROM users WHERE id = ?', [targetId])
    if (!target) {
      return res.status(404).json({ error: 'User not found.' })
    }

    const existing = queryOne(
      'SELECT follower_id FROM follows WHERE follower_id = ? AND target_user_id = ?',
      [req.user.id, targetId]
    )
    if (existing) {
      execute(
        'DELETE FROM follows WHERE follower_id = ? AND target_user_id = ?',
        [req.user.id, targetId]
      )
    } else {
      execute(
        'INSERT INTO follows (follower_id, target_user_id) VALUES (?, ?)',
        [req.user.id, targetId]
      )
    }

    const leaderboard = buildLeaderboard(req.user.id)
    const updatedUser = queryOne(
      `SELECT ${USER_COLS} FROM users WHERE id = ?`,
      [req.user.id]
    )
    return res.json({
      leaderboard,
      state: buildUserState(updatedUser),
    })
  })

  // Serve built frontend in production
  const distDir = path.resolve(process.cwd(), 'dist')
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir))
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) return next()
      return res.sendFile(path.join(distDir, 'index.html'))
    })
  }

  return app
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))

if (isDirectRun) {
  const port = Number(process.env.PORT || 3001)
  const host = process.env.HOST || '0.0.0.0'
  const app = await createApp()
  app.listen(port, host, () => {
    console.log(`Everline API listening on http://${host}:${port}`)
  })
}
