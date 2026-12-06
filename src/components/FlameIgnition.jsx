import { Flame } from 'lucide-react'

const EMBERS = [
  { dx: '-44px', dy: '-72px', delay: '0ms', size: '6px' },
  { dx: '-24px', dy: '-94px', delay: '70ms', size: '5px' },
  { dx: '-8px', dy: '-82px', delay: '130ms', size: '7px' },
  { dx: '12px', dy: '-96px', delay: '40ms', size: '5px' },
  { dx: '30px', dy: '-78px', delay: '110ms', size: '6px' },
  { dx: '46px', dy: '-64px', delay: '160ms', size: '4px' },
  { dx: '-34px', dy: '-54px', delay: '190ms', size: '4px' },
  { dx: '24px', dy: '-56px', delay: '210ms', size: '5px' },
]

export default function FlameIgnition({ ignitionId, streak, visible }) {
  if (!visible) return null

  return (
    <div
      key={ignitionId}
      className="flame-ignition-overlay"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="flame-burst-card">
        <div className="flame-stage" aria-hidden="true">
          <span className="flame-shockwave" />
          <span className="flame-shockwave delay-ring" />
          <div className="flame-aura" />
          <div className="flame-tongue outer-tongue" />
          <div className="flame-tongue mid-tongue" />
          <div className="flame-tongue inner-tongue" />
          <div className="flame-svg-core">
            <Flame size={34} fill="currentColor" />
          </div>
          {EMBERS.map((ember, idx) => (
            <span
              key={idx}
              className="ember-particle"
              style={{
                '--dx': ember.dx,
                '--dy': ember.dy,
                '--delay': ember.delay,
                '--size': ember.size,
              }}
            />
          ))}
        </div>
        <div className="flame-burst-copy">
          <span className="flame-kicker">STREAK IGNITED</span>
          <strong>
            {streak} {streak === 1 ? 'Day' : 'Days'} Strong
          </strong>
        </div>
      </div>
    </div>
  )
}
