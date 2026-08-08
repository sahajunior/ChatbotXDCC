export default function DashboardLoading() {
  return (
    <div className="page-shell animate-pulse" aria-label="Loading dashboard">
      <div className="h-3 w-24 rounded bg-line" />
      <div className="mt-4 h-10 w-80 max-w-full rounded-lg bg-line" />
      <div className="mt-4 h-4 w-[34rem] max-w-full rounded bg-line" />
      <div className="mt-10 grid gap-3 sm:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="h-20 rounded-2xl bg-panel-muted" />)}</div>
      <div className="mt-12 flex items-center justify-between"><div className="h-7 w-28 rounded bg-line" /><div className="h-10 w-64 rounded-xl bg-panel-muted" /></div>
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="h-52 rounded-2xl bg-panel-muted" />)}</div>
    </div>
  )
}
