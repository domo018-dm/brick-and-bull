export function StatsStrip({ count }: { count: number }) {
  const stats = [
    [String(count), count === 1 ? 'TRUCK LISTED NOW' : 'TRUCKS LISTED NOW'],
    ['DAILY', 'NEW FINDS EVERY MORNING'],
    ['80–97', 'F-SERIES ONLY'],
  ]
  return (
    <section className="stats-strip">
      {stats.map(([n, l], i) => (
        <div key={i} className="stat-cell">
          <div className="stat-n">{n}</div>
          <div className="stat-l">{l}</div>
        </div>
      ))}
    </section>
  )
}
