import { CalendarDays, Flame, Globe, Lock, Trophy, Users, X } from 'lucide-react'
import { formatLongDate } from '../utils/streak.js'
import AvatarBadge from './AvatarBadge.jsx'

function formatJoined(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const PRIVACY_LABELS = {
  public: { label: 'Public', icon: Globe },
  followers: { label: 'Followers only', icon: Users },
  private: { label: 'Private', icon: Lock },
}

export default function ProfileModal({
  open,
  loading,
  error,
  data,
  isAuthenticated,
  onClose,
  onToggleFollow,
  onOpenAuth,
}) {
  if (!open) return null

  const profile = data?.profile
  const restricted = Boolean(data?.restricted)
  const privacyMeta =
    PRIVACY_LABELS[profile?.privacy || 'public'] || PRIVACY_LABELS.public
  const PrivacyIcon = privacyMeta.icon

  return (
    <div
      className="auth-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="User profile"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="auth-card profile-modal-card">
        <div className="auth-header">
          <span className="section-kicker">MEMBER PROFILE</span>
          <button
            type="button"
            className="icon-button small-icon-btn"
            onClick={onClose}
            aria-label="Close profile"
          >
            <X size={15} />
          </button>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading profile...</p>
          </div>
        ) : error ? (
          <div className="empty-state">
            <Lock size={22} />
            <p>{error}</p>
          </div>
        ) : profile ? (
          <>
            <div className="profile-modal-top">
              <AvatarBadge
                avatarUrl={profile.avatarUrl}
                name={profile.username}
                initials={profile.username.slice(0, 2).toUpperCase()}
                className="avatar avatar-purple profile-lg-avatar"
              />
              <div className="profile-modal-identity">
                <div className="profile-name-row">
                  <strong>@{profile.username}</strong>
                  <span className="mini-badge">
                    <PrivacyIcon size={10} /> {privacyMeta.label}
                  </span>
                </div>
                {!restricted && profile.bio ? (
                  <p className="profile-modal-bio">{profile.bio}</p>
                ) : (
                  <p className="profile-modal-bio muted-bio">
                    {restricted
                      ? 'Follow this user to view their bio and full streak details.'
                      : 'No bio added yet.'}
                  </p>
                )}
              </div>
            </div>

            <div className="profile-social-row">
              <div className="social-pill">
                <strong>{profile.followersCount ?? 0}</strong>
                <span>Followers</span>
              </div>
              <div className="social-pill">
                <strong>{profile.followingCount ?? 0}</strong>
                <span>Following</span>
              </div>
              {!profile.isSelf && (
                <button
                  type="button"
                  className={
                    profile.isFollowing
                      ? 'secondary-button following-btn'
                      : 'primary-button'
                  }
                  onClick={() => {
                    if (!isAuthenticated) {
                      onOpenAuth?.()
                      return
                    }
                    onToggleFollow(profile)
                  }}
                >
                  {profile.isFollowing ? 'Following' : 'Follow'}
                </button>
              )}
            </div>

            {!restricted ? (
              <div className="profile-facts-grid">
                <div className="profile-fact">
                  <span>
                    <Flame size={13} /> Current streak
                  </span>
                  <strong>{profile.currentStreak} days</strong>
                </div>
                <div className="profile-fact">
                  <span>
                    <CalendarDays size={13} /> Streak started
                  </span>
                  <strong>
                    {profile.streakStartedAt
                      ? formatLongDate(profile.streakStartedAt)
                      : 'Not active yet'}
                  </strong>
                </div>
                <div className="profile-fact">
                  <span>
                    <Trophy size={13} /> Longest streak
                  </span>
                  <strong>{profile.longestStreak} days</strong>
                </div>
                <div className="profile-fact">
                  <span>Total check-ins</span>
                  <strong>{profile.totalCheckIns} times</strong>
                </div>
                <div className="profile-fact full-span">
                  <span>Joined Everline</span>
                  <strong>{formatJoined(profile.joinedAt)}</strong>
                </div>
              </div>
            ) : (
              <div className="demo-note">
                <Lock size={14} /> This account shares full streak stats with
                followers only.
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  )
}
