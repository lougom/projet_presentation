// Graphiques du back-office (#26, #31) : chaque graphique a son tableau équivalent, au choix.
import { useId, useState, type ReactNode } from 'react'

// Graphique ou tableau équivalent, au choix (maquette du back-office)
export function ChartOrTable({ title, chart, table }: { title: string; chart: ReactNode; table: ReactNode }) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const titleId = useId()
  const button = (value: 'chart' | 'table', label: string) => (
    <button
      type="button"
      aria-pressed={view === value}
      onClick={() => setView(value)}
      className="min-h-11 cursor-pointer border-0 bg-white px-4 font-bold text-cacao-900 aria-pressed:bg-cacao-900 aria-pressed:text-white"
    >
      {label}
    </button>
  )
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-2xl bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id={titleId} className="m-0 text-xl font-bold">
          {title}
        </h3>
        <div role="group" aria-label={`Affichage : ${title}`} className="flex overflow-hidden rounded-field border-2 border-sable-500">
          {button('chart', 'Graphique')}
          {button('table', 'Tableau')}
        </div>
      </div>
      {view === 'chart' ? chart : table}
    </section>
  )
}

export function Bar({ value, max, className, label }: { value: number; max: number; className: string; label: string }) {
  return (
    <div className="grid grid-cols-[minmax(7rem,10rem)_1fr_3.5rem] items-center gap-2 text-[1rem]">
      <span>{label}</span>
      <span className="h-4 overflow-hidden rounded-full bg-sable-100">
        <span className={`block h-full rounded-full ${className}`} style={{ width: `${max > 0 ? (value / max) * 100 : 0}%` }} />
      </span>
      <span className="text-right font-bold">{value}</span>
    </div>
  )
}

