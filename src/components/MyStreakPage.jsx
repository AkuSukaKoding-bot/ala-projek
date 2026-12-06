import { useMemo, useState } from 'react'
import {
  Flame,
  Pencil,
  Search,
  Shield,
  Snowflake,
  Trash2,
  Check,
  X,
} from 'lucide-react'
import {
  TAG_OPTIONS,
  addDays,
  formatLongDate,
} from '../utils/streak.js'

export default function MyStreakPage({ store, onToast }) {
  const {
    state,
    todayKey,
    stats,
    submitCheckIn,
    deleteCheckIn,
    applyStreakFreezeYesterday,
  } = store

  const [query, setQuery] = useState('')
  const [filterTag, setFilterTag] = useState('all')
  const [editingKey, setEditingKey] = useState(null)
  const [draftNote, setDraftNote] = useState('')
  const [draftTag, setDraftTag] = useState('deep-work')

  const yesterdayKey = addDays(todayKey, -1)
  const canFreezeYesterday =
    state.freezeTokens > 0 &&
    !state.checkIns[yesterdayKey] &&
    !state.frozenDays.includes(yesterdayKey)

  const entries = useMemo(() => {
    return Object.entries(state.checkIns)
      .sort(([a], [b]) => (a < b ? 1 : -1))
      .filter(([, entry]) => {
        if (filterTag !== 'all' && entry.tag !== filterTag) return false
        if (!query.trim()) return true
        return entry.note.toLowerCase().includes(query.trim().toLowerCase())
      })
  }, [state.checkIns, filterTag, query])

  const startEdit = (key, entry) => {
    setEditingKey(key)
    setDraftNote(entry.note)
    setDraftTag(entry.tag || 'deep-work')
  }

  const saveEdit = async (key) => {
    try {
      await submitCheckIn(key, draftNote, draftTag)
      setEditingKey(null)
      onToast('Check-in note updated.')
    } catch (err) {
      onToast(err.message || 'Could not update check-in.')
    }
  }

  const handleDelete = async (key) => {
    try {
      await deleteCheckIn(key)
      onToast(`Removed check-in for ${key}.`)
    } catch (err) {
      onToast(err.message || 'Could not delete check-in.')
    }
  }

  return (
    <div className="subpage-stack">
      <section className="page-hero">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> STREAK ENGINE & LOGS
          </div>
          <h1>
            My Streak,
            <br />
            <span>{stats.currentStreak} days running.</span>
          </h1>
          <p className="welcome-copy">
            Review your daily reflections, edit past notes, or protect your
            streak with a freeze token.
          </p>
        </div>

        <div className="freeze-card">
          <div className="freeze-head">
            <div className="stat-icon cyan-icon">
              <Snowflake size={17} />
            </div>
            <div>
              <strong>{state.freezeTokens} Streak Freezes</strong>
              <span>Protects missed days without breaking momentum</span>
            </div>
          </div>
          <button
            type="button"
            className="secondary-button"
            disabled={!canFreezeYesterday}
            onClick={async () => {
              try {
                await applyStreakFreezeYesterday()
                onToast('Streak freeze applied to yesterday!')
              } catch (err) {
                onToast(err.message || 'Could not apply streak freeze.')
              }
            }}
          >
            <Shield size={14} />
            {canFreezeYesterday
              ? 'Freeze yesterday'
              : state.freezeTokens <= 0
              ? 'No freeze tokens available'
              : state.checkIns[yesterdayKey]
              ? 'Yesterday already checked in'
              : 'No freeze needed'}
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="toolbar-row">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your reflection logs..."
            />
          </div>

          <div className="tag-row">
            <button
              type="button"
              className={`tag-pill ${filterTag === 'all' ? 'active' : ''}`}
              onClick={() => setFilterTag('all')}
            >
              All ({stats.totalCheckIns})
            </button>
            {TAG_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.id}
                className={`tag-pill ${filterTag === opt.id ? 'active' : ''}`}
                onClick={() => setFilterTag(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="timeline-list">
          {entries.length === 0 ? (
            <div className="empty-state">
              <Flame size={22} />
              <p>No check-ins match your current filter.</p>
            </div>
          ) : (
            entries.map(([key, entry]) => {
              const tagObj =
                TAG_OPTIONS.find((t) => t.id === entry.tag) || TAG_OPTIONS[0]
              const isEditing = editingKey === key

              return (
                <article key={key} className="timeline-item">
                  <div className="timeline-date">
                    <strong>{formatLongDate(key)}</strong>
                    <span className="mini-badge">{tagObj.label}</span>
                  </div>

                  {isEditing ? (
                    <div className="inline-editor">
                      <div className="tag-row">
                        {TAG_OPTIONS.map((opt) => (
                          <button
                            type="button"
                            key={opt.id}
                            className={`tag-pill ${
                              draftTag === opt.id ? 'active' : ''
                            }`}
                            onClick={() => setDraftTag(opt.id)}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <textarea
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        maxLength={500}
                      />
                      <div className="inline-actions">
                        <button
                          type="button"
                          className="primary-button"
                          onClick={() => saveEdit(key)}
                        >
                          <Check size={14} /> Save
                        </button>
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => setEditingKey(null)}
                        >
                          <X size={14} /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="timeline-body">
                      <p>{entry.note}</p>
                      <div className="item-actions">
                        <button
                          type="button"
                          className="icon-button small-icon-btn"
                          onClick={() => startEdit(key, entry)}
                          aria-label={`Edit ${key}`}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-button small-icon-btn danger-btn"
                          onClick={() => handleDelete(key)}
                          aria-label={`Delete ${key}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              )
            })
          )}
        </div>
      </section>
    </div>
  )
}
