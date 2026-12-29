// Champ de recherche de l'en-tête avec son bouton « Rechercher ».
import { useId, useState, type FormEvent } from 'react'
import { cx } from '../../lib/cx'
import { Button } from './Button'

type SearchFieldProps = {
  onSearch: (query: string) => void
  defaultValue?: string
  className?: string
}

export function SearchField({ onSearch, defaultValue = '', className }: SearchFieldProps) {
  const id = useId()
  const [query, setQuery] = useState(defaultValue)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    onSearch(query.trim())
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={cx('flex gap-1 rounded-full bg-terracotta-50 p-1', className)}>
      <label htmlFor={id} className="sr-only">
        Rechercher un produit
      </label>
      <input
        id={id}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Ex. pain, lait, riz…"
        className="min-h-12 min-w-0 flex-1 rounded-full border-2 border-transparent bg-white px-5 text-cacao-900 placeholder:text-cacao-500 focus:border-terracotta-500"
      />
      <Button type="submit" className="shadow-none">Rechercher</Button>
    </form>
  )
}
