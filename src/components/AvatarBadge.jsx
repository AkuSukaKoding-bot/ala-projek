export default function AvatarBadge({
  avatarUrl,
  initials,
  name,
  className = 'avatar avatar-purple',
}) {
  const letter = initials || (name ? name.charAt(0).toUpperCase() : 'M')
  return (
    <div className={className}>
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name || 'Profile avatar'}
          className="avatar-img"
        />
      ) : (
        letter
      )}
    </div>
  )
}
