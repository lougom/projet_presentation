// Bandeau-titre en forme de ruban (titres de page comme « Catalogue »).
import type { ReactNode } from 'react'

// Ruban terracotta à pointes, pour un titre de page. Le titre (h1…) est passé en enfant pour garder sa sémantique.
export function Ribbon({ children }: { children: ReactNode }) {
  return (
    <div className="inline-flex items-start">
      <span aria-hidden="true" className="ruban-gauche" />
      <div className="relative rounded-xl bg-terracotta-500 px-10 py-2 text-white">{children}</div>
      <span aria-hidden="true" className="ruban-droite" />
    </div>
  )
}
