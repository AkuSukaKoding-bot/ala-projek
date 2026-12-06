import { useEffect, useState } from 'react'
import {
  Activity,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  MoreHorizontal,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import {
  QUOTES,
  TAG_OPTIONS,
  formatLongDate,
  formatMonthYear,
  getMonthGrid,
  parseDateKey,
} from '../utils/streak.js'
import AvatarBadge from './AvatarBadge.jsx'

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export default function OverviewPage({
  store,
  onNavigate,
  onToast,
  isIgniting = false,
}) {
  const {
    state,
    todayKey,
    stats,
    nextAchievement,
    leaderboard,
    submitCheckIn,
  } = store

  const todayEntry = state.checkIns[todayKey]
  const [message, setMessage] = useState(todayEntry?.note || '')
  const [tag, setTag] = useState(todayEntry?.tag || 'deep-work')
  const [selectedDay, setSelectedDay] = useState(todayKey)
  const [quoteIdx, setQuoteIdx] = useState(0)

  const todayDate = parseDateKey(todayKey)
  const [calMonth, setCalMonth] = useState({
    year: todayDate.getFullYear(),
    month: todayDate.getMonth(),
  })

  useEffect(() => {
    setMessage(todayEntry?.note || '')
    if (todayEntry?.tag) setTag(todayEntry.tag)
  }, [todayEntry?.note, todayEntry?.tag])

  const cells = getMonthGrid(
    calMonth.year,
    calMonth.month,
    state.checkIns,
    state.frozenDays,
    todayKey
  )

  const shiftMonth = (delta) => {
    setCalMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const wasChecked = Boolean(todayEntry)
    const nextStreak = wasChecked ? stats.currentStreak : stats.currentStreak + 1
    try {
      await submitCheckIn(todayKey, message, tag)
      onToast(
        wasChecked
          ? "Today's reflection updated."
          : `Check-in saved! Streak is now ${nextStreak} ${
              nextStreak === 1 ? 'day' : 'days'
            }.`
      )
    } catch (err) {
      onToast(err.message || 'Could not save check-in.')
    }
  }

  const leader = leaderboard[0]
  const runnersUp = leaderboard.slice(1, 4)
  const selfEntry = leaderboard.find((p) => p.isSelf)
  const selectedEntry = state.checkIns[selectedDay]
  const selectedTag = TAG_OPTIONS.find((t) => t.id === selectedEntry?.tag)
  const quote = QUOTES[quoteIdx]

  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> YOUR CONSISTENCY JOURNEY
          </div>
          <h1>
            Keep your momentum,
            <br />
            <span>one day at a time.</span>
          </h1>
          <p className="welcome-copy">
            Every day you show up is a win.{' '}
            {stats.checkedToday
              ? 'You locked in today — keep that flame steady.'
              : "Let's make today count."}
          </p>
        </div>
        <div
          className={`welcome-decoration ${
            stats.currentStreak > 0 ? 'is-lit' : ''
          } ${isIgniting ? 'is-igniting' : ''}`}
          aria-hidden="true"
        >
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          {isIgniting && <span className="orb-shockwave" />}
          <div
            className={`orb-core ${stats.currentStreak > 0 ? 'orb-lit' : ''} ${
              isIgniting ? 'orb-ignite' : ''
            }`}
          >
            <Flame size={29} fill="currentColor" />
          </div>
          <span className="spark spark-a">✦</span>
          <span className="spark spark-b">✧</span>
        </div>
      </section>

      <section className="stats-grid">
        <article
          className={`stat-card featured-stat ${
            stats.currentStreak > 0 ? 'stat-lit' : ''
          } ${isIgniting ? 'stat-ignite' : ''}`}
        >
          <div className="stat-top">
            <span>CURRENT STREAK</span>
            <div className="stat-icon flame-icon">
              <Flame size={17} />
            </div>
          </div>
          <div className="stat-value">
            {stats.currentStreak} <small>days</small>
          </div>
          <div className="stat-foot">
            <span className="status-dot" />{' '}
            {stats.checkedToday ? 'Checked in today' : "You're building a habit"}
          </div>
          <div className="stat-glow" />
        </article>

        <article className="stat-card">
          <div className="stat-top">
            <span>LONGEST STREAK</span>
            <div className="stat-icon purple-icon">
              <Trophy size={17} />
            </div>
          </div>
          <div className="stat-value">
            {stats.longestStreak} <small>days</small>
          </div>
          <div className="stat-foot">Your personal best</div>
        </article>

        <article className="stat-card">
          <div className="stat-top">
            <span>TOTAL CHECK-INS</span>
            <div className="stat-icon cyan-icon">
              <Activity size={17} />
            </div>
          </div>
          <div className="stat-value">
            {stats.totalCheckIns} <small>times</small>
          </div>
          <div className="stat-foot">Little wins add up</div>
        </article>

        <article className="stat-card">
          <div className="stat-top">
            <span>CONSISTENCY</span>
            <div className="stat-icon green-icon">
              <Zap size={17} />
            </div>
          </div>
          <div className="stat-value">
            {stats.consistency}
            <small>%</small>
          </div>
          <div className="stat-foot">
            <span className={stats.consistencyDelta >= 0 ? 'positive' : 'negative'}>
              {stats.consistencyDelta >= 0 ? '+' : ''}
              {stats.consistencyDelta}%
            </span>{' '}
            last 30 days
          </div>
        </article>
      </section>

      <section className="main-grid">
        <div className="left-column">
          <form className="panel checkin-panel" onSubmit={handleSubmit}>
            <div className="panel-heading">
              <div>
                <div className="section-kicker">DAILY RITUAL</div>
                <h2>Today&apos;s check-in</h2>
              </div>
              {stats.checkedToday ? (
                <span className="done-tag">
                  <CheckCircle2 size={12} /> CHECKED IN
                </span>
              ) : (
                <span className="pending-tag">
                  <i /> NOT CHECKED IN
                </span>
              )}
            </div>

            <p className="panel-description">
              Take a moment to reflect. What did you do today?
            </p>

            <div className="tag-row" role="group" aria-label="Focus tag">
              {TAG_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  className={`tag-pill ${tag === opt.id ? 'active' : ''}`}
                  onClick={() => setTag(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Today, I made progress by..."
              maxLength={500}
            />

            <div className="checkin-bottom">
              <span>{message.length}/500 characters</span>
              <button type="submit" className="primary-button">
                <Flame size={16} />
                {stats.checkedToday ? 'Update check-in' : 'Submit check-in'}
                <span>↗</span>
              </button>
            </div>

            <div className="demo-note">
              <ShieldCheck size={14} />{' '}
              {store.isAuthenticated
                ? 'Synced to your Everline account'
                : 'Guest mode · Saved in browser storage'}{' '}
              · Goal: {state.profile.dailyGoal}
            </div>
          </form>

          <article className="panel calendar-panel">
            <div className="panel-heading">
              <div>
                <div className="section-kicker">YOUR ACTIVITY</div>
                <h2>Streak calendar</h2>
              </div>
              <div className="month-controls">
                <button
                  type="button"
                  className="icon-button small-icon-btn"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="month-select">
                  {formatMonthYear(calMonth.year, calMonth.month)}
                </span>
                <button
                  type="button"
                  className="icon-button small-icon-btn"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            <div className="calendar-grid calendar-days">
              {DAYS.map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>

            <div className="calendar-grid">
              {cells.map((d) => (
                <button
                  type="button"
                  key={d.key}
                  onClick={() => setSelectedDay(d.key)}
                  className={`calendar-cell ${d.muted ? 'muted' : ''} ${
                    d.done ? 'done' : ''
                  } ${d.frozen ? 'frozen' : ''} ${d.today ? 'today' : ''} ${
                    selectedDay === d.key ? 'selected' : ''
                  }`}
                  title={d.key}
                >
                  <span>{d.n}</span>
                  {d.done && <i />}
                </button>
              ))}
            </div>

            <div className="calendar-legend">
              <span>
                <i className="legend-done" /> Checked in
              </span>
              <span>
                <i className="legend-today" /> Today
              </span>
              <span>
                <i className="legend-frozen" /> Frozen
              </span>
              <span>
                <i className="legend-empty" /> No activity
              </span>
            </div>

            <div className="day-preview-box">
              <div className="day-preview-head">
                <strong>{formatLongDate(selectedDay)}</strong>
                {selectedEntry ? (
                  <span className="mini-badge">
                    {selectedTag?.label || 'Focus'}
                  </span>
                ) : state.frozenDays.includes(selectedDay) ? (
                  <span className="mini-badge frozen-badge">Streak Freeze</span>
                ) : (
                  <span className="mini-badge muted-badge">No check-in</span>
                )}
              </div>
              <p>
                {selectedEntry
                  ? selectedEntry.note
                  : selectedDay === todayKey
                  ? 'Write your reflection above to lock in today.'
                  : 'Open the Calendar page to inspect or backfill past days.'}
              </p>
            </div>
          </article>
        </div>

        <div className="right-column">
          <article className="panel leaderboard-panel">
            <div className="panel-heading">
              <div>
                <div className="section-kicker">THE COMMUNITY</div>
                <h2>Global leaderboard</h2>
              </div>
              <button
                type="button"
                className="more-button"
                onClick={() => onNavigate('Leaderboard')}
                aria-label="Open full leaderboard"
              >
                <MoreHorizontal size={19} />
              </button>
            </div>

            {leader && (
              <div className="leader-highlight">
                <div className="rank-crown">
                  <Trophy size={19} />
                </div>
                <AvatarBadge
                  avatarUrl={leader.avatarUrl}
                  initials={leader.initials}
                  name={leader.name}
                  className="leader-avatar"
                />
                <div className="leader-info">
                  <strong>
                    {leader.name} {leader.isSelf && '(you)'}
                  </strong>
                  <span>{leader.tag || 'Leading the way'}</span>
                </div>
                <div className="leader-score">
                  <strong>{leader.streak}</strong>
                  <span>days</span>
                </div>
              </div>
            )}

            <div className="rank-list">
              {runnersUp.length > 0 ? (
                runnersUp.map((person) => (
                  <div
                    className={`rank-row ${person.isSelf ? 'self-row' : ''}`}
                    key={person.id}
                  >
                    <span className="rank-number">{person.place}</span>
                    <AvatarBadge
                      avatarUrl={person.avatarUrl}
                      initials={person.initials}
                      name={person.name}
                      className={`small-avatar ${person.tone}`}
                    />
                    <strong>
                      {person.name} {person.isSelf && '(you)'}
                    </strong>
                    <span className="rank-streak">
                      <Flame size={13} />
                      {person.streak} days
                    </span>
                  </div>
                ))
              ) : (
                <div className="demo-note">
                  No streak partners yet. Add friends in Leaderboard.
                </div>
              )}
            </div>

            {selfEntry && Number(selfEntry.place) > 4 && (
              <div className="self-rank-pill">
                <span>Your rank</span>
                <strong>
                  #{selfEntry.place} · {selfEntry.streak} days
                </strong>
              </div>
            )}

            <button
              type="button"
              className="text-link"
              onClick={() => onNavigate('Leaderboard')}
            >
              View full leaderboard <ChevronRight size={15} />
            </button>

            <div className="demo-note">
              <ShieldCheck size={14} /> Your rank updates live with your streak.
            </div>
          </article>

          <article
            className="panel achievement-panel clickable-panel"
            onClick={() => onNavigate('Achievements')}
          >
            <div className="panel-heading">
              <div>
                <div className="section-kicker">MILESTONES</div>
                <h2>Next achievement</h2>
              </div>
              <Award size={19} className="achievement-head-icon" />
            </div>
            <div className="achievement-content">
              <div className="achievement-badge">
                <Flame size={25} fill="currentColor" />
              </div>
              <div className="achievement-copy">
                <strong>{nextAchievement.title}</strong>
                <span>{nextAchievement.description}</span>
                <div className="progress-track">
                  <i style={{ width: `${nextAchievement.progressPct}%` }} />
                </div>
                <small>
                  {nextAchievement.clamped} / {nextAchievement.target}{' '}
                  {nextAchievement.unit}
                </small>
              </div>
            </div>
          </article>

          <article
            className="quote-card clickable-panel"
            onClick={() => setQuoteIdx((i) => (i + 1) % QUOTES.length)}
            title="Click for next quote"
          >
            <div className="quote-mark">“</div>
            <p>{quote.text}</p>
            <span className="quote-foot">
              — {quote.author} <Sparkles size={11} />
            </span>
            <div className="quote-orb" />
          </article>
        </div>
      </section>
    </>
  )
}
