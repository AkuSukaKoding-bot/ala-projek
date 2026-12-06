import { useEffect, useRef, useState } from 'react'
import {
  CalendarDays,
  Camera,
  Download,
  Flame,
  Globe,
  Lock,
  LogIn,
  LogOut,
  Save,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  Users,
} from 'lucide-react'
import { formatLongDate } from '../utils/streak.js'
import AvatarBadge from './AvatarBadge.jsx'

const PRIVACY_OPTIONS = [
  {
    id: 'public',
    label: 'Public',
    desc: 'Anyone can view your profile, bio, streak & rank.',
    icon: Globe,
  },
  {
    id: 'followers',
    label: 'Followers only',
    desc: 'Bio & streak start date visible only to followers.',
    icon: Users,
  },
  {
    id: 'private',
    label: 'Private',
    desc: 'Hidden from public leaderboard & other users.',
    icon: Lock,
  },
]

function formatJoined(iso) {
  if (!iso) return 'Today'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Today'
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

async function compressAvatarFile(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Failed to read image'))
    reader.readAsDataURL(file)
  })

  const img = await new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Invalid image file'))
    image.src = String(dataUrl)
  })

  const size = 240
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const minSide = Math.min(img.width, img.height)
  const sx = (img.width - minSide) / 2
  const sy = (img.height - minSide) / 2
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)
  return canvas.toDataURL('image/jpeg', 0.84)
}

export default function SettingsPage({ store, onToast, onOpenAuth }) {
  const {
    state,
    stats,
    isAuthenticated,
    auth,
    updateProfile,
    logout,
    clearAllData,
    loadDemoData,
    importState,
  } = store

  const [username, setUsername] = useState(state.profile.username)
  const [bio, setBio] = useState(state.profile.bio || '')
  const [dailyGoal, setDailyGoal] = useState(state.profile.dailyGoal)
  const [privacy, setPrivacy] = useState(state.profile.privacy || 'public')
  const [reminderTime, setReminderTime] = useState(state.profile.reminderTime)
  const [remindersEnabled, setRemindersEnabled] = useState(
    state.profile.remindersEnabled
  )
  const [socialTab, setSocialTab] = useState(null) // null | 'followers' | 'following'
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  const fileRef = useRef(null)
  const avatarInputRef = useRef(null)

  useEffect(() => {
    setUsername(state.profile.username)
    setBio(state.profile.bio || '')
    setDailyGoal(state.profile.dailyGoal)
    setPrivacy(state.profile.privacy || 'public')
    setReminderTime(state.profile.reminderTime)
    setRemindersEnabled(state.profile.remindersEnabled)
  }, [
    state.profile.username,
    state.profile.bio,
    state.profile.dailyGoal,
    state.profile.privacy,
    state.profile.reminderTime,
    state.profile.remindersEnabled,
  ])

  const handleSave = async (e) => {
    e.preventDefault()
    try {
      await updateProfile({
        username: username.trim() || 'mandala',
        bio: bio.trim().slice(0, 160),
        dailyGoal: dailyGoal.trim() || 'Show up daily',
        privacy,
        reminderTime,
        remindersEnabled,
      })
      onToast('Profile & preferences saved.')
    } catch (err) {
      onToast(err.message || 'Could not update profile.')
    }
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingAvatar(true)
    try {
      const compressed = await compressAvatarFile(file)
      await updateProfile({ avatarUrl: compressed })
      onToast('Profile photo updated.')
    } catch (err) {
      onToast(err.message || 'Could not upload profile photo.')
    } finally {
      setUploadingAvatar(false)
      e.target.value = ''
    }
  }

  const handleRemoveAvatar = async () => {
    try {
      await updateProfile({ avatarUrl: '' })
      onToast('Profile photo removed.')
    } catch (err) {
      onToast(err.message || 'Could not remove photo.')
    }
  }

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `everline-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    onToast('Backup JSON downloaded.')
  }

  const handleImport = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      importState(text)
      onToast('Backup imported successfully.')
    } catch {
      onToast('Invalid backup JSON file.')
    } finally {
      e.target.value = ''
    }
  }

  const handleLogout = async () => {
    await logout()
    onToast('Logged out.')
  }

  const currentPrivacyMeta =
    PRIVACY_OPTIONS.find((p) => p.id === (state.profile.privacy || 'public')) ||
    PRIVACY_OPTIONS[0]
  const PrivacyBadgeIcon = currentPrivacyMeta.icon
  const followersList = state.profile.followersList || []
  const followingList = state.profile.followingList || []
  const activeSocialList =
    socialTab === 'followers' ? followersList : followingList

  return (
    <div className="subpage-stack">
      <section className="page-hero compact-hero">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> PROFILE &amp; PREFERENCES
          </div>
          <h1>
            Profile &amp; Settings,
            <br />
            <span>make Everline yours.</span>
          </h1>
          <p className="welcome-copy">
            Manage your profile photo, bio, privacy, streak history, and account
            session.
          </p>
        </div>
      </section>

      {/* Profile Overview Card */}
      <section className="panel profile-overview-panel">
        <div className="profile-banner-row">
          <div className="profile-identity-left">
            <div className="profile-avatar-wrap">
              <AvatarBadge
                avatarUrl={state.profile.avatarUrl}
                name={state.profile.username}
                className="avatar avatar-purple profile-lg-avatar"
              />
              <button
                type="button"
                className="avatar-upload-fab"
                onClick={() => avatarInputRef.current?.click()}
                disabled={uploadingAvatar}
                title="Change profile photo"
                aria-label="Change profile photo"
              >
                <Camera size={13} />
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                hidden
                onChange={handleAvatarUpload}
              />
            </div>

            <div className="profile-identity-copy">
              <div className="profile-name-row">
                <h2>@{state.profile.username}</h2>
                <span className="mini-badge">
                  <PrivacyBadgeIcon size={10} /> {currentPrivacyMeta.label}
                </span>
                <span className="mini-badge muted-badge">
                  {isAuthenticated ? 'Cloud Synced' : 'Guest Mode'}
                </span>
              </div>
              <p className="profile-bio-text">
                {state.profile.bio ||
                  'No bio yet. Add a short intro below to share your focus.'}
              </p>
              <div className="profile-photo-actions">
                <button
                  type="button"
                  className="secondary-button compact-btn"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={uploadingAvatar}
                >
                  <Camera size={12} />{' '}
                  {uploadingAvatar ? 'Uploading...' : 'Upload photo'}
                </button>
                {state.profile.avatarUrl && (
                  <button
                    type="button"
                    className="secondary-button compact-btn danger-btn"
                    onClick={handleRemoveAvatar}
                  >
                    Remove photo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="profile-header-actions">
            {!isAuthenticated && auth.apiAvailable && (
              <button
                type="button"
                className="primary-button"
                onClick={onOpenAuth}
              >
                <LogIn size={14} /> Sign in / Register
              </button>
            )}
            <button
              type="button"
              className="secondary-button danger-btn"
              onClick={handleLogout}
            >
              <LogOut size={14} /> Log out
            </button>
          </div>
        </div>

        {/* Social & Streak Facts */}
        <div className="profile-social-row">
          <button
            type="button"
            className={`social-pill clickable-pill ${socialTab === 'followers' ? 'active' : ''
              }`}
            onClick={() =>
              setSocialTab((t) => (t === 'followers' ? null : 'followers'))
            }
          >
            <strong>{state.profile.followersCount ?? 0}</strong>
            <span>Followers</span>
          </button>
          <button
            type="button"
            className={`social-pill clickable-pill ${socialTab === 'following' ? 'active' : ''
              }`}
            onClick={() =>
              setSocialTab((t) => (t === 'following' ? null : 'following'))
            }
          >
            <strong>{state.profile.followingCount ?? 0}</strong>
            <span>Following</span>
          </button>
        </div>

        {socialTab && (
          <div className="social-drawer">
            <div className="social-drawer-head">
              <strong>
                {socialTab === 'followers' ? 'Followers' : 'Following'} (
                {activeSocialList.length})
              </strong>
              <button
                type="button"
                className="text-link inline-link"
                onClick={() => setSocialTab(null)}
              >
                Close
              </button>
            </div>
            {activeSocialList.length === 0 ? (
              <p className="social-empty">
                {socialTab === 'followers'
                  ? 'No followers yet.'
                  : 'Not following anyone yet. Visit Leaderboard to follow members.'}
              </p>
            ) : (
              <div className="social-list">
                {activeSocialList.map((u) => (
                  <div key={u.userId || u.username} className="social-user-chip">
                    <AvatarBadge
                      avatarUrl={u.avatarUrl}
                      name={u.username}
                      className="small-avatar purple"
                    />
                    <span>@{u.username}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="profile-facts-grid">
          <div className="profile-fact">
            <span>
              <Flame size={13} /> Current streak
            </span>
            <strong>{stats.currentStreak} days</strong>
          </div>
          <div className="profile-fact">
            <span>
              <CalendarDays size={13} /> Streak started
            </span>
            <strong>
              {stats.streakStartedAt
                ? formatLongDate(stats.streakStartedAt)
                : 'Not started yet'}
            </strong>
          </div>
          <div className="profile-fact">
            <span>
              <Trophy size={13} /> Longest streak
            </span>
            <strong>{stats.longestStreak} days</strong>
          </div>
          <div className="profile-fact">
            <span>Total check-ins</span>
            <strong>{stats.totalCheckIns} times</strong>
          </div>
          <div className="profile-fact">
            <span>First check-in</span>
            <strong>
              {stats.firstCheckInAt
                ? formatLongDate(stats.firstCheckInAt)
                : 'No check-ins yet'}
            </strong>
          </div>
          <div className="profile-fact">
            <span>Member since</span>
            <strong>{formatJoined(state.profile.joinedAt)}</strong>
          </div>
        </div>
      </section>

      <section className="main-grid">
        <form className="panel" onSubmit={handleSave}>
          <div className="panel-heading">
            <div>
              <div className="section-kicker">EDIT PROFILE &amp; PRIVACY</div>
              <h2>Identity &amp; visibility</h2>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="pref-username">Display handle</label>
            <input
              id="pref-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={24}
            />
          </div>

          <div className="form-field">
            <label htmlFor="pref-bio">Bio ({bio.length}/160)</label>
            <textarea
              id="pref-bio"
              className="bio-textarea"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others what habit or streak you are building..."
              maxLength={160}
            />
          </div>

          <div className="form-field">
            <label htmlFor="pref-goal">Daily commitment goal</label>
            <input
              id="pref-goal"
              type="text"
              value={dailyGoal}
              onChange={(e) => setDailyGoal(e.target.value)}
              maxLength={80}
            />
          </div>

          <div className="form-field">
            <label>Profile privacy access</label>
            <div className="privacy-grid">
              {PRIVACY_OPTIONS.map((opt) => {
                const Icon = opt.icon
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`privacy-option ${privacy === opt.id ? 'active' : ''
                      }`}
                    onClick={() => setPrivacy(opt.id)}
                  >
                    <div className="privacy-opt-head">
                      <Icon size={14} />
                      <strong>{opt.label}</strong>
                    </div>
                    <span>{opt.desc}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="form-row-split">
            <div className="form-field">
              <label htmlFor="pref-time">Daily reminder target</label>
              <input
                id="pref-time"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
              />
            </div>

            <label className="toggle-field">
              <input
                type="checkbox"
                checked={remindersEnabled}
                onChange={(e) => setRemindersEnabled(e.target.checked)}
              />
              <span>Show daily reminder indicator</span>
            </label>
          </div>

          <button type="submit" className="primary-button">
            <Save size={15} /> Save profile &amp; preferences
          </button>
        </form>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <div className="section-kicker">ACCOUNT &amp; BACKUP</div>
              <h2>
                {isAuthenticated ? 'Synced account' : 'Local guest storage'}
              </h2>
            </div>
          </div>
          <p className="panel-description">
            {isAuthenticated
            ? `Signed in as @${state.profile.username}. Your streak, photo, bio, and followers sync with the Everline database.`
              : 'All streaks and profile edits are currently stored locally in your browser.'}
          </p>

          <div className="settings-actions">
              {!isAuthenticated && auth.apiAvailable && (
            <button
              type="button"
              className="primary-button"
              onClick={onOpenAuth}
            >
              <LogIn size={15} /> Sign in / Create account
            </button>
            )}

            <button
              type="button"
              className="secondary-button"
              onClick={handleExport}
            >
              <Download size={15} /> Export JSON backup
            </button>

            {!isAuthenticated && (
              <>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={15} /> Import JSON backup
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json"
                  hidden
                  onChange={handleImport}
                />

                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    loadDemoData()
                    onToast('Sample demo data loaded.')
                  }}
                >
                  <Sparkles size={15} /> Load sample demo data
                </button>

                <button
                  type="button"
                  className="secondary-button danger-btn"
                  onClick={() => {
                    clearAllData()
                    onToast('All local data cleared to 0.')
                  }}
                >
                  <Trash2 size={15} /> Clear all data (0)
                </button>
              </>
            )}

            <button
              type="button"
              className="secondary-button danger-btn"
              onClick={handleLogout}
            >
              <LogOut size={15} />{' '}
              {isAuthenticated ? 'Log out of account' : 'Log out (Exit Guest)'}
            </button>
          </div>
        </article>
      </section>
    </div>
  )
}
