import { useState } from 'react'
import { Flame, Lock, ShieldCheck, UserPlus, X } from 'lucide-react'

export default function AuthModal({
  open,
  canDismiss,
  apiAvailable = true,
  onClose,
  onLogin,
  onRegister,
  onGuest,
  onToast,
}) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [dailyGoal, setDailyGoal] = useState('Show up for at least 25 minutes daily')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await onLogin(username, password)
        onToast('Welcome back! Your streak is synced.')
      } else {
        await onRegister(username, password, dailyGoal)
        onToast('Account created! Welcome to Everline.')
      }
      onClose?.()
    } catch (err) {
      setError(err.message || 'Authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-backdrop" role="dialog" aria-modal="true" aria-label="Account access">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand-row auth-brand">
            <div className="brand-mark brand-lit">
              <Flame size={20} fill="currentColor" />
            </div>
            <span className="brand-name">
              everline<span>.</span>
            </span>
          </div>
          {canDismiss && (
            <button
              type="button"
              className="icon-button small-icon-btn"
              onClick={onClose}
              aria-label="Close"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="auth-intro">
          <h2>
            {mode === 'login'
              ? 'Sign in to sync your streak'
              : 'Create your Everline account'}
          </h2>
          <p>
            Only you can ignite or edit your own streak. Your account syncs
            across devices and ranks on the global leaderboard.
          </p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login')
              setError('')
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register')
              setError('')
            }}
          >
            Create account
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="auth-username">Username handle</label>
            <input
              id="auth-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. mandala"
              autoComplete="username"
              required
              minLength={3}
              maxLength={24}
            />
          </div>

          <div className="form-field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              maxLength={128}
            />
          </div>

          {mode === 'register' && (
            <div className="form-field">
              <label htmlFor="auth-goal">Daily commitment goal</label>
              <input
                id="auth-goal"
                type="text"
                value={dailyGoal}
                onChange={(e) => setDailyGoal(e.target.value)}
                maxLength={80}
              />
            </div>
          )}

          {!apiAvailable && (
            <div className="auth-error">
              Server database belum aktif di hosting statis ini (mis. Vercel).
              Silakan gunakan <strong>Mode Tamu</strong> di bawah, atau deploy
              backend Node (<code>npm start</code>) di Railway/Render/VPS untuk
              akun &amp; leaderboard global.
            </div>
          )}

          {error && <div className="auth-error">{error}</div>}

          <button
            type="submit"
            className="primary-button full-width-btn"
            disabled={submitting || !apiAvailable}
          >
            {mode === 'login' ? <Lock size={15} /> : <UserPlus size={15} />}
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign in'
              : 'Create account'}
          </button>
        </form>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <button
          type="button"
          className="secondary-button full-width-btn"
          onClick={() => {
            onGuest()
            onClose?.()
          }}
        >
          Continue as Guest (Local only)
        </button>

        <div className="demo-note">
          <ShieldCheck size={14} /> Guest mode stores data only on this browser
          and does not appear on the global leaderboard.
        </div>
      </div>
    </div>
  )
}
