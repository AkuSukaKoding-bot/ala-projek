import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  addDays,
  computeAchievements,
  computeStats,
  createEmptyState,
  createInitialSeed,
  toDateKey,
} from '../utils/streak.js'

const STORAGE_KEY = 'everline.v3.state'
const GUEST_MODE_KEY = 'everline.guest.v2'

function loadLocalState() {
  try {
    localStorage.removeItem('everline.v2.state')
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createEmptyState()
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !parsed.checkIns) {
      return createEmptyState()
    }
    const base = createEmptyState()
    return {
      ...base,
      ...parsed,
      profile: {
        ...base.profile,
        ...(parsed.profile || {}),
      },
    }
  } catch {
    return createEmptyState()
  }
}

async function apiRequest(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })
  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`)
  }
  return data
}

export function useEverlineStore() {
  const [localState, setLocalState] = useState(loadLocalState)
  const [serverState, setServerState] = useState(null)
  const [globalLeaderboard, setGlobalLeaderboard] = useState([])
  const [auth, setAuth] = useState({
    status: 'loading', // 'loading' | 'authenticated' | 'guest' | 'unauthenticated'
    user: null,
    apiAvailable: true,
  })
  const todayKey = toDateKey()

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localState))
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [localState])

  const refreshLeaderboard = useCallback(async () => {
    try {
      const data = await apiRequest(
        `/api/leaderboard?todayKey=${encodeURIComponent(toDateKey())}`,
        { method: 'GET' }
      )
      if (Array.isArray(data?.leaderboard)) {
        setGlobalLeaderboard(data.leaderboard)
      }
    } catch {
      // API offline or unavailable (static fallback)
    }
  }, [])

  useEffect(() => {
    let active = true
    async function bootstrap() {
      try {
        const me = await apiRequest('/api/me', { method: 'GET' })
        if (!active) return
        if (me.authenticated && me.state) {
          setServerState(me.state)
          setAuth({
            status: 'authenticated',
            user: me.user,
            apiAvailable: true,
          })
        } else {
          const prefersGuest = localStorage.getItem(GUEST_MODE_KEY) === '1'
          setAuth({
            status: prefersGuest ? 'guest' : 'unauthenticated',
            user: null,
            apiAvailable: true,
          })
        }
        await refreshLeaderboard()
      } catch {
        if (!active) return
        const prefersGuest = localStorage.getItem(GUEST_MODE_KEY) === '1'
        setAuth({
          status: prefersGuest ? 'guest' : 'unauthenticated',
          user: null,
          apiAvailable: false,
        })
      }
    }
    bootstrap()
    return () => {
      active = false
    }
  }, [refreshLeaderboard])

  const isAuthenticated = auth.status === 'authenticated' && serverState !== null
  const state = useMemo(() => {
    if (isAuthenticated) {
      return {
        ...serverState,
        community: localState.community || [],
      }
    }
    const followingList = (localState.community || [])
      .filter((p) => p.friend)
      .map((p) => ({
        userId: p.id,
        username: p.name,
        avatarUrl: p.avatarUrl || '',
        privacy: 'public',
      }))
    return {
      ...localState,
      profile: {
        bio: '',
        avatarUrl: '',
        privacy: 'public',
        joinedAt: localState.profile?.joinedAt || new Date().toISOString(),
        ...localState.profile,
        plan: 'Guest (Local)',
        followersCount: 0,
        followingCount: followingList.length,
        followersList: [],
        followingList,
      },
    }
  }, [isAuthenticated, serverState, localState])

  const stats = useMemo(
    () => computeStats(state.checkIns, state.frozenDays, todayKey),
    [state.checkIns, state.frozenDays, todayKey]
  )

  const achievements = useMemo(() => computeAchievements(stats), [stats])

  const nextAchievement = useMemo(() => {
    const pending = achievements.find((a) => !a.unlocked)
    return pending || achievements[achievements.length - 1]
  }, [achievements])

  const leaderboard = useMemo(() => {
    if (auth.apiAvailable && globalLeaderboard.length > 0) {
      return globalLeaderboard
    }
    const initials = (state.profile.username || 'M')
      .slice(0, 2)
      .toUpperCase()
    const userRow = {
      id: 'self',
      name: state.profile.username || 'mandala',
      streak: stats.currentStreak,
      initials,
      tone: 'purple',
      tag: 'You (local)',
      friend: true,
      isSelf: true,
    }
    return [...(localState.community || []), userRow]
      .sort((a, b) => b.streak - a.streak || a.name.localeCompare(b.name))
      .map((entry, idx) => ({
        ...entry,
        place: String(idx + 1).padStart(2, '0'),
      }))
  }, [
    auth.apiAvailable,
    globalLeaderboard,
    localState.community,
    state.profile.username,
    stats.currentStreak,
  ])

  const login = async (username, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
    localStorage.removeItem(GUEST_MODE_KEY)
    setServerState(data.state)
    setAuth({ status: 'authenticated', user: data.user, apiAvailable: true })
    await refreshLeaderboard()
    return data
  }

  const register = async (username, password, dailyGoal) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password, dailyGoal }),
    })
    localStorage.removeItem(GUEST_MODE_KEY)
    setServerState(data.state)
    setAuth({ status: 'authenticated', user: data.user, apiAvailable: true })
    await refreshLeaderboard()
    return data
  }

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' })
    } catch {
      // ignore network error on logout
    }
    setServerState(null)
    localStorage.removeItem(GUEST_MODE_KEY)
    setAuth((prev) => ({ ...prev, status: 'unauthenticated', user: null }))
    await refreshLeaderboard()
  }

  const enterGuestMode = () => {
    localStorage.setItem(GUEST_MODE_KEY, '1')
    setAuth((prev) => ({ ...prev, status: 'guest', user: null }))
  }

  const openLanding = () => {
    localStorage.removeItem(GUEST_MODE_KEY)
    setAuth((prev) => ({ ...prev, status: 'unauthenticated', user: null }))
  }

  const submitCheckIn = async (dateKey, note, tag = 'deep-work') => {
    if (isAuthenticated) {
      const data = await apiRequest('/api/check-ins', {
        method: 'POST',
        body: JSON.stringify({ dateKey, note, tag }),
      })
      setServerState(data.state)
      await refreshLeaderboard()
      return
    }

    const trimmed = note.trim()
    setLocalState((prev) => ({
      ...prev,
      checkIns: {
        ...prev.checkIns,
        [dateKey]: {
          note: trimmed || 'Showed up and kept the streak alive.',
          tag,
          createdAt:
            prev.checkIns[dateKey]?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      },
      frozenDays: prev.frozenDays.filter((d) => d !== dateKey),
    }))
  }

  const deleteCheckIn = async (dateKey) => {
    if (isAuthenticated) {
      const data = await apiRequest(
        `/api/check-ins/${encodeURIComponent(dateKey)}`,
        { method: 'DELETE' }
      )
      setServerState(data.state)
      await refreshLeaderboard()
      return
    }

    setLocalState((prev) => {
      const next = { ...prev.checkIns }
      delete next[dateKey]
      return { ...prev, checkIns: next }
    })
  }

  const applyStreakFreezeYesterday = async () => {
    if (isAuthenticated) {
      const data = await apiRequest('/api/freeze-yesterday', {
        method: 'POST',
        body: JSON.stringify({ todayKey }),
      })
      setServerState(data.state)
      await refreshLeaderboard()
      return
    }

    const yesterday = addDays(todayKey, -1)
    setLocalState((prev) => {
      if (prev.freezeTokens <= 0) return prev
      if (prev.checkIns[yesterday] || prev.frozenDays.includes(yesterday)) {
        return prev
      }
      return {
        ...prev,
        freezeTokens: prev.freezeTokens - 1,
        frozenDays: [...prev.frozenDays, yesterday],
      }
    })
  }

  const updateProfile = async (patch) => {
    if (isAuthenticated) {
      const data = await apiRequest('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      })
      setServerState(data.state)
      setAuth((prev) => ({
        ...prev,
        user: { ...prev.user, username: data.state.profile.username },
      }))
      await refreshLeaderboard()
      return
    }

    setLocalState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }))
  }

  const toggleFollowRival = async (entry) => {
    if (isAuthenticated && entry?.userId) {
      const data = await apiRequest(`/api/follows/${entry.userId}`, {
        method: 'POST',
      })
      if (Array.isArray(data?.leaderboard)) {
        setGlobalLeaderboard(data.leaderboard)
      }
      if (data?.state) {
        setServerState(data.state)
      }
      return data
    }

    const id = typeof entry === 'string' ? entry : entry?.id
    setLocalState((prev) => ({
      ...prev,
      community: prev.community.map((person) =>
        person.id === id ? { ...person, friend: !person.friend } : person
      ),
    }))
    return null
  }

  const fetchUserProfile = async (username) => {
    return apiRequest(
      `/api/users/${encodeURIComponent(username)}?todayKey=${encodeURIComponent(todayKey)}`,
      { method: 'GET' }
    )
  }

  const addCommunityRival = (name, streak) => {
    const clean = name.trim().toLowerCase().replace(/\s+/g, '.')
    if (!clean) return
    const tones = ['pink', 'blue', 'green', 'purple', 'cyan']
    const initials = clean.slice(0, 2).toUpperCase()
    setLocalState((prev) => ({
      ...prev,
      community: [
        ...prev.community,
        {
          id: `u-${Date.now()}`,
          name: clean,
          streak: Math.max(0, Number(streak) || 1),
          initials,
          tone: tones[prev.community.length % tones.length],
          tag: 'Tracked friend',
          friend: true,
        },
      ],
    }))
  }

  const clearAllData = () => {
    setLocalState(createEmptyState())
  }

  const loadDemoData = () => {
    setLocalState(createInitialSeed(toDateKey()))
  }

  const importState = (rawJson) => {
    const parsed = JSON.parse(rawJson)
    if (!parsed || typeof parsed !== 'object' || !parsed.checkIns) {
      throw new Error('Invalid Everline backup file')
    }
    setLocalState(parsed)
  }

  return {
    state,
    auth,
    isAuthenticated,
    registeredCount: globalLeaderboard.length,
    todayKey,
    stats,
    achievements,
    nextAchievement,
    leaderboard,
    login,
    register,
    logout,
    enterGuestMode,
    openLanding,
    refreshLeaderboard,
    submitCheckIn,
    deleteCheckIn,
    applyStreakFreezeYesterday,
    updateProfile,
    toggleFollowRival,
    fetchUserProfile,
    addCommunityRival,
    clearAllData,
    loadDemoData,
    importState,
  }
}
