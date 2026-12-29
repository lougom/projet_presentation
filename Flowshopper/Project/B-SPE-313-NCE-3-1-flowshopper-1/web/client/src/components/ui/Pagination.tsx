// Pagination du catalogue et de la recherche (pages de 12 produits).
import { Link } from 'react-router'

type PaginationProps = {
  page: number
  pageCount: number
  hrefFor: (page: number) => string
}

const arrow = 'flex size-12 items-center justify-center rounded-full'

function Arrow({ direction }: { direction: 'previous' | 'next' }) {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
      <path d={direction === 'previous' ? 'M15 5l-8 7 8 7z' : 'M9 5l8 7-8 7z'} />
    </svg>
  )
}

export function Pagination({ page, pageCount, hrefFor }: PaginationProps) {
  if (pageCount <= 1) return null
  return (
    <nav aria-label="Pagination" className="flex items-center gap-1.5 self-center rounded-full bg-papier p-1.5 shadow-plat">
      {/* Aux extrémités, la flèche devient un rond grisé, ignoré par le lecteur d'écran, plutôt qu'un lien mort. */}
      {page > 1 ? (
        <Link to={hrefFor(page - 1)} aria-label="Page précédente" className={`${arrow} bg-terracotta-500 text-white hover:bg-terracotta-700 hover:text-white`}>
          <Arrow direction="previous" />
        </Link>
      ) : (
        <span aria-hidden="true" className={`${arrow} text-sable-500`}>
          <Arrow direction="previous" />
        </span>
      )}
      <p className="m-0 px-3 font-extrabold">
        Page {page} sur {pageCount}
      </p>
      {page < pageCount ? (
        <Link to={hrefFor(page + 1)} aria-label="Page suivante" className={`${arrow} bg-terracotta-500 text-white hover:bg-terracotta-700 hover:text-white`}>
          <Arrow direction="next" />
        </Link>
      ) : (
        <span aria-hidden="true" className={`${arrow} text-sable-500`}>
          <Arrow direction="next" />
        </span>
      )}
    </nav>
  )
}
