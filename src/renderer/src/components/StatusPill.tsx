export function StatusPill({ children }: { children: string }) {
  return (
    <p className="status-pill" role="status">
      <i />
      <span>{children}</span>
    </p>
  )
}
