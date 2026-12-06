import { useState } from 'react'
import {
  Flame,
  LogIn,
  Plus,
  Search,
  ShieldCheck,
  Trophy,
  UserPlus,
} from 'lucide-react'
import AvatarBadge from './AvatarBadge.jsx'
import ProfileModal from './ProfileModal.jsx'

export default function LeaderboardPage({ store, onToast, onOpenAuth }) {
  const {
    leaderboard,
    toggleFollowRival,
    addCommunityRival,
    fetchUserProfile,
    isAuthenticated,
    auth,
  } = store

  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [newName, setNewName] = useState('')
  const [newStreak, setNewStreak] = useState('15')

  const [profileModal, setProfileModal] = useState({
    open: false,
    loading: false,
    error: '',
    data: null,
  })

  const filtered = leaderboard.filter((person) => {
    if (filter === 'friends' && !person.friend) return false
    if (filter === 'top' && person.streak < 14) return false
    if (search.trim()) {
      return person.name.toLowerCase().includes(search.trim().toLowerCase())
    }
    return true
  })

  const openMemberProfile = async (person) => {
    if (!person.userId) return
    setProfileModal({ open: true, loading: true, error: '', data: null })
    try {
      const res = await fetchUserProfile(person.name)
      setProfileModal({ open: true, loading: false, error: '', data: res })
    } catch (err) {
      setProfileModal({
        open: true,
        loading: false,
        error: err.message || 'Could not load profile.',
        data: null,
      })
    }
  }

  const handleToggleFollowFromModal = async (profile) => {
    try {
      await toggleFollowRival({ userId: profile.userId })
      const updated = await fetchUserProfile(profile.username)
      setProfileModal((prev) => ({ ...prev, data: updated }))
    } catch (err) {
      onToast(err.message || 'Could not update follow.')
    }
  }

  const handleAdd = (e) => {
    e.preventDefault()
    if (!newName.trim()) return
    addCommunityRival(newName, newStreak)
    onToast(`Added ${newName.trim()} to your community board.`)
    setNewName('')
  }

  return (
    <div className="subpage-stack">
      <section className="page-hero compact-hero">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> THE COMMUNITY
          </div>
          <h1>
            Leaderboard,
            <br />
            <span>climb together.</span>
          </h1>
          <p className="welcome-copy">
            Your position updates automatically every time you extend your
            streak. Click any member to inspect their profile.
          </p>
        </div>
      </section>

      <section className="main-grid">
        <article className="panel">
          <div className="toolbar-row">
            <div className="search-box">
              <Search size={15} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Find a streak partner..."
              />
            </div>

            <div className="tag-row">
              <button
                type="button"
                className={`tag-pill ${filter === 'all' ? 'active' : ''}`}
                onClick={() => setFilter('all')}
              >
                All ({leaderboard.length})
              </button>
              <button
                type="button"
                className={`tag-pill ${filter === 'friends' ? 'active' : ''}`}
                onClick={() => setFilter('friends')}
              >
                Following
              </button>
              <button
                type="button"
                className={`tag-pill ${filter === 'top' ? 'active' : ''}`}
                onClick={() => setFilter('top')}
              >
                14+ Days
              </button>
            </div>
          </div>

          <div className="full-rank-list">
            {filtered.map((person) => (
              <div
                key={person.id}
                className={`full-rank-row ${person.isSelf ? 'self-row' : ''} ${
                  person.userId ? 'clickable-rank-row' : ''
                }`}
                onClick={() => {
                  if (person.userId) openMemberProfile(person)
                }}
              >
                <span className="rank-number">
                  {person.place === '01' ? (
                    <Trophy size={15} className="rank-crown" />
                  ) : (
                    person.place
                  )}
                </span>
                <AvatarBadge
                  avatarUrl={person.avatarUrl}
                  initials={person.initials}
                  name={person.name}
                  className={`small-avatar ${person.tone}`}
                />
                <div className="rank-meta">
                  <strong>
                    {person.name} {person.isSelf && '(you)'}
                  </strong>
                  <span>
                    {person.bio ? person.bio.slice(0, 48) : person.tag}
                  </span>
                </div>
                <span className="rank-streak">
                  <Flame size={14} /> {person.streak} days
                </span>
                {!person.isSelf && (
                  <button
                    type="button"
                    className={`secondary-button compact-btn ${
                      person.friend ? 'following-btn' : ''
                    }`}
                    onClick={async (e) => {
                      e.stopPropagation()
                      if (person.userId && !isAuthenticated) {
                        onOpenAuth?.()
                        return
                      }
                      try {
                        await toggleFollowRival(person)
                      } catch (err) {
                        onToast(err.message || 'Could not update follow.')
                      }
                    }}
                  >
                    {person.friend ? 'Following' : 'Follow'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </article>

        {isAuthenticated ? (
          <article className="panel">
            <div className="panel-heading">
              <div>
                <div className="section-kicker">VERIFIED RANKING</div>
                <h2>Live global board</h2>
              </div>
              <ShieldCheck size={18} className="achievement-head-icon" />
            </div>
            <p className="panel-description">
              Every handle here belongs to a registered Everline user. Click any
              handle to inspect their bio, streak start date, and followers.
            </p>
            <div className="demo-note">
              <ShieldCheck size={14} /> Accounts set to Private are hidden from
              this public board.
            </div>
          </article>
        ) : (
          <form className="panel" onSubmit={handleAdd}>
            <div className="panel-heading">
              <div>
                <div className="section-kicker">
                  {auth.apiAvailable ? 'JOIN THE BOARD' : 'FRIEND CHALLENGE'}
                </div>
                <h2>
                  {auth.apiAvailable
                    ? 'Publish your streak'
                    : 'Add streak partner'}
                </h2>
              </div>
              <UserPlus size={18} className="achievement-head-icon" />
            </div>

            {auth.apiAvailable ? (
              <>
                <p className="panel-description">
                  You&apos;re currently in Guest mode. Sign in or create an
                  account to sync across devices and join the global
                  leaderboard.
                </p>
                <button
                  type="button"
                  className="primary-button full-width-btn"
                  onClick={onOpenAuth}
                >
                  <LogIn size={15} /> Sign in / Create account
                </button>
              </>
            ) : (
              <>
                <p className="panel-description">
                  Track accountability buddies alongside your own daily streak.
                </p>

                <div className="form-field">
                  <label htmlFor="rival-name">Handle</label>
                  <input
                    id="rival-name"
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. bayu.builds"
                    maxLength={24}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="rival-streak">Current streak (days)</label>
                  <input
                    id="rival-streak"
                    type="number"
                    min="0"
                    max="3650"
                    value={newStreak}
                    onChange={(e) => setNewStreak(e.target.value)}
                  />
                </div>

                <button type="submit" className="primary-button full-width-btn">
                  <Plus size={15} /> Add to board
                </button>
              </>
            )}
          </form>
        )}
      </section>

      <ProfileModal
        open={profileModal.open}
        loading={profileModal.loading}
        error={profileModal.error}
        data={profileModal.data}
        isAuthenticated={isAuthenticated}
        onClose={() =>
          setProfileModal({ open: false, loading: false, error: '', data: null })
        }
        onToggleFollow={handleToggleFollowFromModal}
        onOpenAuth={() => {
          setProfileModal({
            open: false,
            loading: false,
            error: '',
            data: null,
          })
          onOpenAuth?.()
        }}
      />
    </div >
  )
}
