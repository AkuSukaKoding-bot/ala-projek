import { Award, CheckCircle2, Flame, Lock } from 'lucide-react'

export default function AchievementsPage({ store }) {
  const { achievements } = store
  const unlockedCount = achievements.filter((a) => a.unlocked).length

  return (
    <div className="subpage-stack">
      <section className="page-hero compact-hero">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> MILESTONE GALLERY
          </div>
          <h1>
            Achievements,
            <br />
            <span>
              {unlockedCount} of {achievements.length} unlocked.
            </span>
          </h1>
          <p className="welcome-copy">
            Every milestone reflects real consistency recorded in your streak
            history.
          </p>
        </div>
      </section>

      <section className="achievements-grid">
        {achievements.map((item) => (
          <article
            key={item.id}
            className={`panel milestone-card ${
              item.unlocked ? 'unlocked' : 'locked'
            }`}
          >
            <div className="milestone-top">
              <div className="achievement-badge">
                {item.unlocked ? (
                  <Flame size={22} fill="currentColor" />
                ) : (
                  <Lock size={19} />
                )}
              </div>
              {item.unlocked ? (
                <span className="done-tag">
                  <CheckCircle2 size={12} /> UNLOCKED
                </span>
              ) : (
                <span className="mini-badge muted-badge">
                  {item.progressPct}%
                </span>
              )}
            </div>

            <h3>{item.title}</h3>
            <p className="panel-description">{item.description}</p>

            <div className="progress-track">
              <i style={{ width: `${item.progressPct}%` }} />
            </div>
            <div className="milestone-foot">
              <span>
                {item.clamped} / {item.target} {item.unit}
              </span>
              <Award size={14} />
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
