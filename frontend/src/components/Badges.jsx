export function SeverityBadge({ severity }) {
  return <span className={`badge badge-${severity}`}>{severity}</span>
}

export function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{status}</span>
}

export function RoleBadge({ role }) {
  return <span className={`badge badge-${role}`}>{role}</span>
}
