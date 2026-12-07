import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Award,
  Bell,
  CalendarDays,
  ChartNoAxesCombined,
  CheckCircle2,
  Flame,
  LayoutDashboard,
  LogIn,
  Menu,
  MoreHorizontal,
  Settings,
  Smartphone,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import { useEverlineStore } from './store/useEverlineStore.js'
import { formatLongDate } from './utils/streak.js'
import AuthModal from './components/AuthModal.jsx'
import AvatarBadge from './components/AvatarBadge.jsx'
import FlameIgnition from './components/FlameIgnition.jsx'
import LandingPage from './components/LandingPage.jsx'
import OverviewPage from './components/OverviewPage.jsx'
import MyStreakPage from './components/MyStreakPage.jsx'
import CalendarPage from './components/CalendarPage.jsx'
import AnalyticsPage from './components/AnalyticsPage.jsx'
import LeaderboardPage from './components/LeaderboardPage.jsx'
import AchievementsPage from './components/AchievementsPage.jsx'
import SettingsPage from './components/SettingsPage.jsx'

const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'My Streak', icon: Flame },
  { label: 'Calendar', icon: CalendarDays },
  { label: 'Analytics', icon: ChartNoAxesCombined },
  { label: 'Leaderboard', icon: Trophy },
  { label: 'Achievements', icon: Award },
]

const mobileTabs = [
  { page: 'Overview', label: 'Home', icon: LayoutDashboard },
  { page: 'My Streak', label: 'Streak', icon: Flame },
  { page: 'Calendar', label: 'Calendar', icon: CalendarDays },
  { page: 'Analytics', label: 'Stats', icon: ChartNoAxesCombined },
  { page: 'Leaderboard', label: 'Ranks', icon: Trophy },
]

function App() {
  const rawStore = useEverlineStore()
  const [active, setActive] = useState('Overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [showReminder, setShowReminder] = useState(false)
  const [toast, setToast] = useState('')
  const [ignitionId, setIgnitionId] = useState(0)
  const [isIgniting, setIsIgniting] = useState(false)
  const [phonePreview, setPhonePreview] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [tabBarShrunk, setTabBarShrunk] = useState(false)
  const [tappedTab, setTappedTab] = useState(null)
  const isTopFrame = typeof window !== 'undefined' && window.self === window.top

  const prevStreakRef = useRef(rawStore.stats.currentStreak)
  const pendingCheckInRef = useRef(false)
  const lastScrollYRef = useRef(0)

  const store = useMemo(
    () => ({
      ...rawStore,
      submitCheckIn: async (dateKey, note, tag) => {
        pendingCheckInRef.current = true
        try {
          await rawStore.submitCheckIn(dateKey, note, tag)
        } catch (err) {
          pendingCheckInRef.current = false
          throw err
        }
      },
    }),
    [rawStore]
  )

  useEffect(() => {
    const current = rawStore.stats.currentStreak
    if (pendingCheckInRef.current && current > prevStreakRef.current) {
      setIgnitionId((id) => id + 1)
      setIsIgniting(true)
    }
    pendingCheckInRef.current = false
    prevStreakRef.current = current
  }, [rawStore.stats.currentStreak])

  useEffect(() => {
    if (!isIgniting) return undefined
    const timer = setTimeout(() => setIsIgniting(false), 2300)
    return () => clearTimeout(timer)
  }, [isIgniting, ignitionId])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!tappedTab) return undefined
    const timer = setTimeout(() => setTappedTab(null), 460)
    return () => clearTimeout(timer)
  }, [tappedTab])

  useEffect(() => {
    if (
      rawStore.auth.status === 'loading' ||
      rawStore.auth.status === 'unauthenticated'
    ) {
      setTabBarShrunk(false)
      return undefined
    }
    lastScrollYRef.current = window.scrollY || 0
    const onScroll = () => {
      const y = window.scrollY || 0
      const delta = y - lastScrollYRef.current
      if (y <= 24) {
        setTabBarShrunk(false)
      } else if (delta > 6 && y > 48) {
        setTabBarShrunk(true)
      } else if (delta < -6) {
        setTabBarShrunk(false)
      }
      lastScrollYRef.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [rawStore.auth.status])

  const selectPage = (label) => {
    setActive(label)
    setMobileOpen(false)
    setShowReminder(false)
    setTabBarShrunk(false)
  }

  const activeTabIndex = mobileTabs.findIndex((t) => t.page === active)

  const { state, todayKey, stats } = store
  const username = state.profile.username || 'mandala'
  const avatarLetter = username.charAt(0).toUpperCase()

  const renderPage = () => {
    switch (active) {
      case 'My Streak':
        return <MyStreakPage store={store} onToast={setToast} />
      case 'Calendar':
        return <CalendarPage store={store} onToast={setToast} />
      case 'Analytics':
        return <AnalyticsPage store={store} />
      case 'Leaderboard':
        return (
          <LeaderboardPage
            store={store}
            onToast={setToast}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )
      case 'Achievements':
        return <AchievementsPage store={store} />
      case 'Settings':
        return (
          <SettingsPage
            store={store}
            onToast={setToast}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )
      case 'Overview':
      default:
        return (
          <OverviewPage
            store={store}
            onNavigate={selectPage}
            onToast={setToast}
            isIgniting={isIgniting}
          />
        )
    }
  }

  if (store.auth.status === 'loading') {
    return <div className="app-shell" />
  }

  const showLanding = store.auth.status === 'unauthenticated'

  return (
    <div className="app-shell">
      {showLanding ? (
        <LandingPage
          onOpenAuth={() => setAuthModalOpen(true)}
          onGuestMode={() => {
            store.enterGuestMode()
            setToast('Entered Guest Mode (saved locally in this browser).')
          }}
          onOpenPhonePreview={() => setPhonePreview(true)}
          registeredCount={store.registeredCount}
          isTopFrame={isTopFrame}
        />
      ) : (
        <>
          <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
            <div className="brand-row">
              <div
                className={`brand-mark ${stats.currentStreak > 0 ? 'brand-lit' : ''
                  } ${isIgniting ? 'brand-ignite' : ''}`}
              >
                <Flame size={21} fill="currentColor" />
              </div>
              <span className="brand-name">
                everline<span>.</span>
              </span>
              <button
                className="icon-button mobile-close"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>

            <div className="workspace-label">WORKSPACE</div>
            <nav className="nav-list">
              {navItems.map(({ label, icon: Icon }) => (
                <button
                  key={label}
                  className={`nav-item ${active === label ? 'active' : ''}`}
                  onClick={() => selectPage(label)}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{label}</span>
                  {label === 'Leaderboard' && <span className="nav-live-dot" />}
                </button>
              ))}
            </nav>

            <div className="sidebar-bottom">
              <div className="streak-tip">
                <div className="tip-icon">
                  <Sparkles size={16} />
                </div>
                <p className="tip-title">
                  Small steps.
                  <br />
                  Big momentum.
                </p>
                <p className="tip-copy">
                  Show up today. Your future self will thank you.
                </p>
              </div>

              <button
                className={`nav-item ${active === 'Settings' ? 'active' : ''}`}
                onClick={() => selectPage('Settings')}
              >
                <Settings size={18} />
                <span>Settings</span>
              </button>

              <button
                type="button"
                className="profile-mini profile-button"
                onClick={() => selectPage('Settings')}
              >
                <AvatarBadge
                  avatarUrl={state.profile.avatarUrl}
                  initials={avatarLetter}
                  name={username}
                  className="avatar avatar-purple"
                />
                <div className="profile-text">
                  <strong>{username}</strong>
                  <span>
                    {stats.currentStreak}d streak · {state.profile.plan}
                  </span>
                </div>
                <MoreHorizontal size={18} className="muted-icon" />
              </button>
            </div>
          </aside>

          {mobileOpen && (
            <button
              className="mobile-backdrop"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            />
          )}

          <main className="main-area">
            <header className="topbar">
              <div className="topbar-left">
                <button
                  className="icon-button mobile-menu"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open menu"
                >
                  <Menu size={20} />
                </button>
                <div className="breadcrumb">
                  Workspace <span>/</span> <strong>{active}</strong>
                </div>
              </div>

              <div className="topbar-actions">
                {!store.isAuthenticated && store.auth.apiAvailable && (
                  <button
                    type="button"
                    className="secondary-button sync-pill-btn"
                    onClick={() => setAuthModalOpen(true)}
                  >
                    <LogIn size={14} /> Sign in / Sync
                  </button>
                )}
                {isTopFrame && (
                  <button
                    type="button"
                    className="secondary-button phone-preview-btn"
                    onClick={() => setPhonePreview(true)}
                    title="Preview mobile phone layout"
                  >
                    <Smartphone size={14} /> Mobile view
                  </button>
                )}
                <button
                  className="date-pill"
                  onClick={() => selectPage('Calendar')}
                >
                  <CalendarDays size={15} /> {formatLongDate(todayKey)}
                </button>
                <button
                  className="icon-button notification-button"
                  aria-label="Notifications"
                  onClick={() => setShowReminder(!showReminder)}
                >
                  <Bell size={18} />
                  {!stats.checkedToday && state.profile.remindersEnabled && <i />}
                </button>
                <button
                  type="button"
                  className="top-avatar-btn"
                  onClick={() => selectPage('Settings')}
                  aria-label="Profile settings"
                >
                  <AvatarBadge
                    avatarUrl={state.profile.avatarUrl}
                    initials={avatarLetter}
                    name={username}
                    className="top-avatar"
                  />
                </button>
              </div>

              {showReminder && (
                <div className="notification-pop">
                  <strong>
                    {stats.checkedToday
                      ? "You're all caught up"
                      : 'Daily check-in pending'}
                  </strong>
                  <span>
                    {stats.checkedToday
                      ? `Streak secured at ${stats.currentStreak} days. Reminder set for ${state.profile.reminderTime}.`
                      : `Log your progress today to extend your ${stats.currentStreak}-day streak.`}
                  </span>
                </div>
              )}
            </header>

            <div className="content-wrap">
              <div key={active} className="page-transition">
                {renderPage()}
              </div>

              <footer className="footer">
                <span>© 2026 Everline. Built for better habits.</span>
                <span>
                  KEEP YOUR STREAK <i>✦</i>
                </span>
              </footer>
            </div>
          </main>

          <nav
            className={`mobile-bottom-bar ${tabBarShrunk ? 'is-shrunk' : ''}`}
            aria-label="Mobile tab bar"
          >
            <span
              className={`bottom-tab-slider ${activeTabIndex >= 0 ? 'visible' : ''
                } ${active === 'My Streak' && stats.currentStreak > 0
                  ? 'flame-slider'
                  : ''
                }`}
              style={{ '--active-idx': Math.max(0, activeTabIndex) }}
              aria-hidden="true"
            />
            {mobileTabs.map(({ page, label, icon: Icon }) => {
              const isActive = active === page
              const isFlameActive =
                page === 'My Streak' && stats.currentStreak > 0
              const isTapped = tappedTab === page
              return (
                <button
                  key={page}
                  type="button"
                  className={`bottom-tab ${isActive ? 'active' : ''} ${isTapped ? 'is-tapped' : ''
                    }`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    setTappedTab(page)
                    selectPage(page)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                >
                  <span
                    className={`bottom-tab-icon ${isFlameActive ? 'flame-active' : ''
                      }`}
                  >
                    {isTapped && (
                      <i className="tab-tap-ripple" aria-hidden="true" />
                    )}
                    <Icon size={20} strokeWidth={isActive ? 2.4 : 2.1} />
                    {page === 'Leaderboard' && <i className="tab-live-dot" />}
                  </span>
                  <span className="bottom-tab-label">{label}</span>
                </button>
              )
            })}
          </nav>
        </>
      )}

      <AuthModal
        open={authModalOpen}
        canDismiss={true}
        apiAvailable={store.auth.apiAvailable}
        onClose={() => setAuthModalOpen(false)}
        onLogin={store.login}
        onRegister={store.register}
        onGuest={store.enterGuestMode}
        onToast={setToast}
      />

      <FlameIgnition
        ignitionId={ignitionId}
        streak={stats.currentStreak}
        visible={isIgniting}
      />

      {toast && (
        <div className="toast-banner" role="status">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {phonePreview && isTopFrame && (
        <div
          className="phone-preview-backdrop"
          role="dialog"
          aria-label="Mobile preview"
        >
          <div className="phone-preview-bar">
            <span>
              <Smartphone size={14} /> Mobile View (390 × 800)
            </span>
            <button
              type="button"
              className="secondary-button compact-btn"
              onClick={() => setPhonePreview(false)}
            >
              <X size={14} /> Close
            </button>
          </div>
          <div className="phone-bezel">
            <div className="phone-notch" />
            <iframe
              src={window.location.href}
              title="Everline Mobile Preview"
              className="phone-iframe"
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default App
