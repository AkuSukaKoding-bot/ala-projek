import { useEffect, useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  Trash2,
} from 'lucide-react'
import {
  TAG_OPTIONS,
  formatLongDate,
  formatMonthYear,
  getMonthGrid,
  parseDateKey,
} from '../utils/streak.js'

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export default function CalendarPage({ store, onToast }) {
  const { state, todayKey, stats, submitCheckIn, deleteCheckIn } = store
  const todayDate = parseDateKey(todayKey)
  const [calMonth, setCalMonth] = useState({
    year: todayDate.getFullYear(),
    month: todayDate.getMonth(),
  })
  const [selectedDay, setSelectedDay] = useState(todayKey)
  const selectedEntry = state.checkIns[selectedDay]
  const [note, setNote] = useState(selectedEntry?.note || '')
  const [tag, setTag] = useState(selectedEntry?.tag || 'deep-work')

  useEffect(() => {
    setNote(selectedEntry?.note || '')
    setTag(selectedEntry?.tag || 'deep-work')
  }, [selectedDay, selectedEntry?.note, selectedEntry?.tag])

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

  const isFuture = selectedDay > todayKey
  const isLockedPastNew =
    store.isAuthenticated && selectedDay < todayKey && !selectedEntry

  const handleSave = async (e) => {
    e.preventDefault()
    if (isFuture || isLockedPastNew) return
    try {
      await submitCheckIn(selectedDay, note, tag)
      onToast(`Saved check-in for ${selectedDay}.`)
    } catch (err) {
      onToast(err.message || 'Could not save day.')
    }
  }

  return (
    <div className="subpage-stack">
      <section className="page-hero compact-hero">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> ACTIVITY & HEATMAP
          </div>
          <h1>
            Calendar,
            <br />
            <span>every day mapped.</span>
          </h1>
          <p className="welcome-copy">
            Click any day up to today to inspect, add, or update your daily
            check-in.
          </p>
        </div>
      </section>

      <section className="panel heatmap-panel">
        <div className="panel-heading">
          <div>
            <div className="section-kicker">84-DAY CONSISTENCY</div>
            <h2>12-week momentum grid</h2>
          </div>
          <span className="mini-badge">
            {stats.heatmapDays.filter((d) => d.level > 0).length} / 84 active
            days
          </span>
        </div>

        <div className="heatmap-grid" aria-label="12-week activity heatmap">
          {stats.heatmapDays.map((cell) => (
            <button
              type="button"
              key={cell.key}
              onClick={() => {
                setSelectedDay(cell.key)
                const d = parseDateKey(cell.key)
                setCalMonth({ year: d.getFullYear(), month: d.getMonth() })
              }}
              className={`heat-cell level-${
                cell.level === -1 ? 'frozen' : cell.level
              } ${selectedDay === cell.key ? 'selected' : ''}`}
              title={`${cell.key}${
                cell.entry ? `: ${cell.entry.note}` : ' (no check-in)'
              }`}
            />
          ))}
        </div>

        <div className="calendar-legend">
          <span>
            <i className="legend-empty" /> Rest
          </span>
          <span>
            <i className="legend-h1" /> Light
          </span>
          <span>
            <i className="legend-h2" /> Solid
          </span>
          <span>
            <i className="legend-h3" /> Deep reflection
          </span>
          <span>
            <i className="legend-frozen" /> Freeze
          </span>
        </div>
      </section>

      <section className="main-grid">
        <article className="panel calendar-panel">
          <div className="panel-heading">
            <div>
              <div className="section-kicker">MONTHLY VIEW</div>
              <h2>{formatMonthYear(calMonth.year, calMonth.month)}</h2>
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
              <button
                type="button"
                className="secondary-button compact-btn"
                onClick={() => {
                  setSelectedDay(todayKey)
                  setCalMonth({
                    year: todayDate.getFullYear(),
                    month: todayDate.getMonth(),
                  })
                }}
              >
                Today
              </button>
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
              >
                <span>{d.n}</span>
                {d.done && <i />}
              </button>
            ))}
          </div>
        </article>

        <form className="panel" onSubmit={handleSave}>
          <div className="panel-heading">
            <div>
              <div className="section-kicker">DAY INSPECTOR</div>
              <h2>{formatLongDate(selectedDay)}</h2>
            </div>
            <CalendarDays size={18} className="achievement-head-icon" />
          </div>

          {isFuture ? (
            <div className="empty-state">
              <p>Future dates cannot be checked in yet. Stay present today!</p>
            </div>
          ) : isLockedPastNew ? (
            <div className="empty-state">
              <p>
                New check-ins on synced accounts are locked to today to keep the
                global leaderboard fair.
              </p>
            </div>
          ) : (
            <>
              <p className="panel-description">
                {selectedEntry
                  ? 'Edit or refine your reflection for this day.'
                  : 'Backfill or log a check-in for this day.'}
              </p>

              <div className="tag-row">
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
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What did you accomplish on this day?"
                maxLength={500}
              />

              <div className="checkin-bottom">
                {selectedEntry ? (
                  <button
                    type="button"
                    className="secondary-button danger-btn"
                    onClick={async () => {
                      try {
                        await deleteCheckIn(selectedDay)
                        onToast(`Removed check-in for ${selectedDay}.`)
                      } catch (err) {
                        onToast(err.message || 'Could not remove check-in.')
                      }
                    }}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                ) : (
                  <span>{note.length}/500 characters</span>
                )}
                <button type="submit" className="primary-button">
                  <Flame size={15} />
                  {selectedEntry ? 'Update day' : 'Log day'}
                </button>
              </div>
            </>
          )}
        </form>
      </section>
    </div>
  )
}
