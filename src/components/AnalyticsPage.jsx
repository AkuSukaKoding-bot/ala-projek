import { Activity, BarChart3, Flame, MessageSquareText, Zap } from 'lucide-react'
import { TAG_OPTIONS } from '../utils/streak.js'

export default function AnalyticsPage({ store }) {
  const { stats } = store

  const maxWeekly = Math.max(1, ...stats.weeklySeries.map((w) => w.count))
  const maxWeekday = Math.max(1, ...stats.weekdaySeries.map((w) => w.count))
  const bestWeekday = [...stats.weekdaySeries].sort(
    (a, b) => b.count - a.count
  )[0]

  const tagTotal = Math.max(
    1,
    Object.values(stats.tagCounts).reduce((acc, n) => acc + n, 0)
  )

  return (
    <div className="subpage-stack">
      <section className="page-hero compact-hero">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> HABIT INTELLIGENCE
          </div>
          <h1>
            Analytics,
            <br />
            <span>patterns in your rhythm.</span>
          </h1>
          <p className="welcome-copy">
            Live metrics computed from your {stats.totalCheckIns} recorded
            check-ins.
          </p>
        </div>
      </section>

      <section className="stats-grid">
        <article className="stat-card">
          <div className="stat-top">
            <span>30-DAY RATE</span>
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
            vs previous 30d
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-top">
            <span>STRONGEST DAY</span>
            <div className="stat-icon flame-icon">
              <Flame size={17} />
            </div>
          </div>
          <div className="stat-value">
            {bestWeekday?.count ? bestWeekday.label : '—'}
          </div>
          <div className="stat-foot">
            {bestWeekday?.count || 0} check-ins logged
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-top">
            <span>AVG REFLECTION</span>
            <div className="stat-icon purple-icon">
              <MessageSquareText size={17} />
            </div>
          </div>
          <div className="stat-value">
            {stats.avgNoteLength} <small>chars</small>
          </div>
          <div className="stat-foot">Across {stats.notesWithText} entries</div>
        </article>

        <article className="stat-card">
          <div className="stat-top">
            <span>WEEKLY PACE</span>
            <div className="stat-icon cyan-icon">
              <Activity size={17} />
            </div>
          </div>
          <div className="stat-value">
            {(
              stats.weeklySeries.reduce((s, w) => s + w.count, 0) /
              Math.max(1, stats.weeklySeries.length)
            ).toFixed(1)}{' '}
            <small>/wk</small>
          </div>
          <div className="stat-foot">8-week rolling average</div>
        </article>
      </section>

      <section className="main-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <div className="section-kicker">WEEKLY MOMENTUM</div>
              <h2>Last 8 weeks check-ins</h2>
            </div>
            <BarChart3 size={18} className="achievement-head-icon" />
          </div>

          <div className="bar-chart">
            {stats.weeklySeries.map((week) => {
              const heightPct = Math.round((week.count / 7) * 100)
              return (
                <div key={week.label} className="bar-col">
                  <span className="bar-val">{week.count}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        height: `${Math.max(8, (week.count / maxWeekly) * 100)}%`,
                      }}
                      title={`${week.label}: ${week.count}/7 days (${heightPct}%)`}
                    />
                  </div>
                  <span className="bar-label">{week.label}</span>
                </div>
              )
            })}
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <div className="section-kicker">FOCUS MIX</div>
              <h2>Category distribution</h2>
            </div>
          </div>

          <div className="distribution-list">
            {TAG_OPTIONS.map((opt) => {
              const count = stats.tagCounts[opt.id] || 0
              const pct = Math.round((count / tagTotal) * 100)
              return (
                <div key={opt.id} className="dist-row">
                  <div className="dist-head">
                    <strong>{opt.label}</strong>
                    <span>
                      {count} logs ({pct}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <i style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </article>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <div className="section-kicker">DAY OF WEEK CADENCE</div>
            <h2>Consistency by weekday</h2>
          </div>
        </div>
        <div className="weekday-bars">
          {stats.weekdaySeries.map((wd) => (
            <div key={wd.label} className="weekday-item">
              <div className="weekday-track">
                <div
                  className="weekday-fill"
                  style={{
                    height: `${Math.max(10, (wd.count / maxWeekday) * 100)}%`,
                  }}
                />
              </div>
              <strong>{wd.count}</strong>
              <span>{wd.label}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
