export const TAG_OPTIONS = [
  { id: 'deep-work', label: 'Deep Work', color: 'purple' },
  { id: 'learning', label: 'Learning', color: 'cyan' },
  { id: 'build', label: 'Build', color: 'amber' },
  { id: 'wellness', label: 'Wellness', color: 'green' },
  { id: 'creative', label: 'Creative', color: 'pink' },
]

export const QUOTES = [
  {
    text: "Consistency is not about being perfect. It's about showing up again.",
    author: 'THE EVERLINE MINDSET',
  },
  {
    text: 'Small daily improvements over time lead to stunning results.',
    author: 'COMPOUNDING HABITS',
  },
  {
    text: 'Discipline is choosing between what you want now and what you want most.',
    author: 'DAILY MOMENTUM',
  },
  {
    text: 'Never miss twice. One missed day is an accident; two is the start of a new habit.',
    author: 'STREAK PRINCIPLE',
  },
]

export function toDateKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key, delta) {
  const date = parseDateKey(key)
  date.setDate(date.getDate() + delta)
  return toDateKey(date)
}

export function formatLongDate(key) {
  return parseDateKey(key).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatMonthYear(year, monthIndex) {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
}

export function getMonthGrid(year, monthIndex, checkIns, frozenDays, todayKey) {
  const firstDay = new Date(year, monthIndex, 1)
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDay.getDay() + 6) % 7
  const prevMonthDays = new Date(year, monthIndex, 0).getDate()

  const cells = []
  for (let i = startOffset - 1; i >= 0; i--) {
    const day = prevMonthDays - i
    const prevDate = new Date(year, monthIndex - 1, day)
    const key = toDateKey(prevDate)
    cells.push({
      key,
      n: day,
      muted: true,
      done: Boolean(checkIns[key]),
      frozen: frozenDays.includes(key) && !checkIns[key],
      today: key === todayKey,
      future: key > todayKey,
    })
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    cells.push({
      key,
      n: day,
      muted: false,
      done: Boolean(checkIns[key]),
      frozen: frozenDays.includes(key) && !checkIns[key],
      today: key === todayKey,
      future: key > todayKey,
    })
  }

  const trailing = (7 - (cells.length % 7)) % 7
  for (let day = 1; day <= trailing; day++) {
    const nextDate = new Date(year, monthIndex + 1, day)
    const key = toDateKey(nextDate)
    cells.push({
      key,
      n: day,
      muted: true,
      done: Boolean(checkIns[key]),
      frozen: frozenDays.includes(key) && !checkIns[key],
      today: key === todayKey,
      future: key > todayKey,
    })
  }

  return cells
}

export function computeStats(checkIns, frozenDays = [], todayKey = toDateKey()) {
  const frozenSet = new Set(frozenDays)
  const checkedToday = Boolean(checkIns[todayKey])

  // Current streak: start from today if checked in, otherwise from yesterday
  let cursor = checkedToday ? todayKey : addDays(todayKey, -1)
  let currentStreak = 0
  let streakStartedAt = null
  let guard = 0
  while (guard < 3650) {
    if (checkIns[cursor]) {
      currentStreak += 1
      streakStartedAt = cursor
      cursor = addDays(cursor, -1)
    } else if (frozenSet.has(cursor)) {
      cursor = addDays(cursor, -1)
    } else {
      break
    }
    guard += 1
  }

  const allCheckInKeys = Object.keys(checkIns).sort()
  const firstCheckInAt = allCheckInKeys.length > 0 ? allCheckInKeys[0] : null

  // Longest streak across all history
  const allActiveDates = Array.from(
    new Set([...Object.keys(checkIns), ...frozenDays])
  ).sort()

  let longestStreak = 0
  if (allActiveDates.length > 0) {
    const earliest = allActiveDates[0]
    const latest = allActiveDates[allActiveDates.length - 1]
    let run = 0
    let scan = earliest
    let scanGuard = 0
    while (scan <= latest && scanGuard < 3650) {
      if (checkIns[scan]) {
        run += 1
        if (run > longestStreak) longestStreak = run
      } else if (!frozenSet.has(scan)) {
        run = 0
      }
      scan = addDays(scan, 1)
      scanGuard += 1
    }
  }

  const totalCheckIns = Object.keys(checkIns).length

  // Consistency over last 30 days vs previous 30 days
  let recentCount = 0
  let prevCount = 0
  for (let i = 0; i < 30; i++) {
    const dayKey = addDays(todayKey, -i)
    if (checkIns[dayKey]) recentCount += 1
    const prevKey = addDays(todayKey, -(i + 30))
    if (checkIns[prevKey]) prevCount += 1
  }
  const consistency = Math.round((recentCount / 30) * 100)
  const prevConsistency = Math.round((prevCount / 30) * 100)
  const consistencyDelta = +(consistency - prevConsistency).toFixed(1)

  // Last 12 weeks (84 days) heatmap
  const heatmapDays = []
  for (let i = 83; i >= 0; i--) {
    const key = addDays(todayKey, -i)
    const entry = checkIns[key]
    const len = entry?.note?.length || 0
    const level = entry ? (len > 90 ? 3 : len > 30 ? 2 : 1) : frozenSet.has(key) ? -1 : 0
    heatmapDays.push({ key, level, entry })
  }

  // Last 8 weeks weekly totals
  const weeklySeries = []
  for (let w = 7; w >= 0; w--) {
    let count = 0
    const endOffset = w * 7
    const startKey = addDays(todayKey, -(endOffset + 6))
    for (let d = 0; d < 7; d++) {
      const k = addDays(startKey, d)
      if (checkIns[k]) count += 1
    }
    const label = parseDateKey(startKey).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })
    weeklySeries.push({ label, count })
  }

  // Tag & weekday breakdown
  const tagCounts = {}
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0] // Mon..Sun
  let totalNoteChars = 0
  let notesWithText = 0

  for (const [key, entry] of Object.entries(checkIns)) {
    const tag = entry.tag || 'deep-work'
    tagCounts[tag] = (tagCounts[tag] || 0) + 1
    const wd = (parseDateKey(key).getDay() + 6) % 7
    weekdayCounts[wd] += 1
    if (entry.note && entry.note.trim().length > 0) {
      notesWithText += 1
      totalNoteChars += entry.note.trim().length
    }
  }

  const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const weekdaySeries = weekdayLabels.map((label, idx) => ({
    label,
    count: weekdayCounts[idx],
  }))

  const avgNoteLength = notesWithText > 0 ? Math.round(totalNoteChars / notesWithText) : 0

  return {
    checkedToday,
    currentStreak,
    streakStartedAt,
    firstCheckInAt,
    longestStreak,
    totalCheckIns,
    consistency,
    consistencyDelta,
    heatmapDays,
    weeklySeries,
    tagCounts,
    weekdaySeries,
    avgNoteLength,
    notesWithText,
  }
}

export function computeAchievements(stats) {
  const definitions = [
    {
      id: 'first-spark',
      title: 'First spark',
      description: 'Complete your first daily check-in',
      current: stats.longestStreak,
      target: 1,
      unit: 'days',
    },
    {
      id: 'momentum-3',
      title: 'Three-day pulse',
      description: 'Keep a 3-day streak alive',
      current: stats.longestStreak,
      target: 3,
      unit: 'days',
    },
    {
      id: 'week-warrior',
      title: 'Seven-day orbit',
      description: 'Stay consistent for a full week',
      current: stats.longestStreak,
      target: 7,
      unit: 'days',
    },
    {
      id: 'two-week-flame',
      title: 'Two-week flame',
      description: 'Reach a 14-day streak',
      current: stats.currentStreak,
      target: 14,
      unit: 'days',
    },
    {
      id: 'monthly-master',
      title: 'Monthly constellation',
      description: 'Reach a 30-day streak',
      current: stats.longestStreak,
      target: 30,
      unit: 'days',
    },
    {
      id: 'consistency-85',
      title: 'Steady cadence',
      description: 'Hold 85%+ consistency over 30 days',
      current: stats.consistency,
      target: 85,
      unit: '%',
    },
    {
      id: 'fifty-checkins',
      title: 'Fifty milestones',
      description: 'Log 50 total daily check-ins',
      current: stats.totalCheckIns,
      target: 50,
      unit: 'times',
    },
    {
      id: 'century-club',
      title: 'Century horizon',
      description: 'Log 100 total daily check-ins',
      current: stats.totalCheckIns,
      target: 100,
      unit: 'times',
    },
  ]

  return definitions.map((item) => {
    const unlocked = item.current >= item.target
    const clamped = Math.min(item.current, item.target)
    const progressPct = Math.round((clamped / item.target) * 100)
    return { ...item, unlocked, clamped, progressPct }
  })
}

const SAMPLE_NOTES = [
  ['Completed 90 minutes of deep focus without distractions.', 'deep-work'],
  ['Reviewed system architecture notes and refactored state logic.', 'learning'],
  ['Built two responsive UI components and tested mobile breakpoints.', 'build'],
  ['30-minute evening run plus stretching before dinner.', 'wellness'],
  ['Sketched layout concepts and typography pairings for the next sprint.', 'creative'],
  ['Finished reading two chapters and summarized key takeaways.', 'learning'],
  ['Shipped clean bug fixes and wrote clear commit messages.', 'build'],
  ['Morning meditation and hydrated before opening the laptop.', 'wellness'],
]

export function createEmptyState() {
  return {
    profile: {
      username: 'mandala',
      plan: 'Free account',
      dailyGoal: 'Show up for at least 25 minutes daily',
      reminderTime: '20:00',
      remindersEnabled: true,
      bio: '',
      avatarUrl: '',
      privacy: 'public',
      joinedAt: new Date().toISOString(),
    },
    checkIns: {},
    frozenDays: [],
    freezeTokens: 0,
    community: [],
  }
}

export function createInitialSeed(todayKey = toDateKey()) {
  const checkIns = {}

  const addRange = (startOffset, endOffset) => {
    for (let offset = startOffset; offset <= endOffset; offset++) {
      const key = addDays(todayKey, -offset)
      const [note, tag] = SAMPLE_NOTES[offset % SAMPLE_NOTES.length]
      checkIns[key] = {
        note,
        tag,
        createdAt: `${key}T19:15:00`,
      }
    }
  }

  // 12-day active streak ending yesterday (leaves today open for first check-in!)
  addRange(1, 12)
  // 4-day block (creates 87% 30-day consistency: 12 + 4 + 10 = 26/30)
  addRange(14, 17)
  // 24-day personal best streak
  addRange(20, 43)
  // 16 earlier check-ins -> 12 + 4 + 24 + 16 = 56 total check-ins
  addRange(46, 61)

  return {
    profile: {
      username: 'mandala',
      plan: 'Free account',
      dailyGoal: 'Show up for at least 25 minutes daily',
      reminderTime: '20:00',
      remindersEnabled: true,
      bio: 'Building daily consistency one check-in at a time.',
      avatarUrl: '',
      privacy: 'public',
      joinedAt: `${addDays(todayKey, -61)}T10:00:00`,
    },
    checkIns,
    frozenDays: [addDays(todayKey, -19)],
    freezeTokens: 2,
    community: [
      { id: 'u1', name: 'kiran.streak', streak: 31, initials: 'K', tone: 'gold', tag: 'Leading the way', friend: true },
      { id: 'u2', name: 'naya.putri', streak: 24, initials: 'NP', tone: 'pink', tag: 'UI Designer', friend: true },
      { id: 'u3', name: 'rafi.dev', streak: 21, initials: 'RD', tone: 'blue', tag: 'Fullstack', friend: true },
      { id: 'u4', name: 'alifdaily', streak: 18, initials: 'A', tone: 'green', tag: 'Daily Writer', friend: false },
      { id: 'u5', name: 'sara.focus', streak: 11, initials: 'SF', tone: 'purple', tag: 'Product Lead', friend: false },
      { id: 'u6', name: 'dimas.code', streak: 9, initials: 'DC', tone: 'cyan', tag: 'Indie Maker', friend: true },
      { id: 'u7', name: 'tara.notes', streak: 6, initials: 'TN', tone: 'amber', tag: 'Researcher', friend: false },
    ],
  }
}
