// Navigation par rayon en haut du catalogue (pastilles avec icône).
import { Link } from 'react-router'
import { cx } from '../../lib/cx'
import { ALL_ICON, RAYONS } from '../../lib/rayons'
import { RayonIcon } from '../ui/RayonIcon'

// Bulles des rayons. Sur mobile elles défilent à l'horizontale pour ne pas repousser les produits trop bas.
const tilts = ['-rotate-3', 'rotate-2', '-rotate-2', 'rotate-3']

export function RayonNav({ current }: { current?: string }) {
  const items = [{ key: '', name: 'Tous les rayons', tint: '#EFE3CE', icon: ALL_ICON }, ...RAYONS]

  return (
    <nav aria-label="Rayons">
      <ul className="m-0 flex list-none gap-x-5 gap-y-4 overflow-x-auto px-2 pt-1 pb-4 xl:flex-wrap xl:justify-center xl:overflow-visible">
        {items.map((rayon, index) => {
          const active = (current ?? '') === rayon.key
          return (
            <li key={rayon.key} className="shrink-0">
              <Link
                to={rayon.key ? `/catalogue?rayon=${encodeURIComponent(rayon.key)}` : '/catalogue'}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'group flex w-26 flex-col items-center text-cacao-900 no-underline hover:text-cacao-900',
                  tilts[index % tilts.length],
                )}
              >
                <span
                  className={cx(
                    'flex size-22 items-center justify-center rounded-full bg-papier shadow-plat transition-transform group-hover:-translate-y-1',
                    active && 'ring-3 ring-terracotta-500',
                  )}
                >
                  <span className="flex size-16 items-center justify-center rounded-full" style={{ backgroundColor: rayon.tint }}>
                    <RayonIcon path={rayon.icon} size={32} />
                  </span>
                </span>
                <span
                  className={cx(
                    '-mt-2 rounded-full px-3 py-0.5 text-center text-[0.9375rem] leading-tight font-extrabold shadow-plat-sm',
                    active ? 'bg-terracotta-500 text-white' : 'bg-papier',
                  )}
                >
                  {rayon.name}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
