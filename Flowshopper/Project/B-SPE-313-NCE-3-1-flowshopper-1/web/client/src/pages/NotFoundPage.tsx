// Page 404 : adresse inconnue, avec un lien pour revenir au catalogue.
import { useEffect } from 'react'
import { Link } from 'react-router'

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page introuvable · Flowshopper'
  }, [])

  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="m-0 text-4xl font-bold">Cette page n'existe pas encore</h1>
      <p className="m-0 text-cacao-500">Elle arrive bientôt. En attendant, le catalogue est ouvert.</p>
      <Link
        to="/catalogue"
        className="inline-flex min-h-12 items-center rounded-full bg-terracotta-500 px-6 font-bold text-white no-underline hover:bg-terracotta-700 hover:text-white"
      >
        Voir le catalogue
      </Link>
    </div>
  )
}
