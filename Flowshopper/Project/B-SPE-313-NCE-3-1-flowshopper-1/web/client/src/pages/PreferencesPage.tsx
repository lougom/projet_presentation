// Modifier ses préférences à tout moment, depuis le profil (issue #18).
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import type { Preferences } from '../api/preferences'
import { CategoryFields, FoodFields, NeedsFields } from '../components/preferences/PreferenceFields'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { useAuth, useVillager } from '../lib/auth'
import { preferencesOf } from '../lib/preferences'
import { track } from '../lib/tracker'

export function PreferencesPage() {
  const villager = useVillager()
  const { updatePreferences } = useAuth()
  const [prefs, setPrefs] = useState<Preferences | null>(() => (villager ? preferencesOf(villager) : null))
  const [result, setResult] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    document.title = 'Mes préférences · Flowshopper'
  }, [])

  if (!villager || !prefs) return null // RequireVillager s'en occupe

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    try {
      await updatePreferences(prefs!)
      track('feature_used', { name: 'preferences_edit' })
      setResult({ tone: 'success', text: 'Vos suggestions en tiennent compte dès maintenant.' })
    } catch (err) {
      setResult({ tone: 'danger', text: err instanceof Error ? err.message : 'Erreur inconnue' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div>
        <Link to="/profil">← Mon profil</Link>
        <h1 className="mt-2 mb-0 text-4xl font-bold">Mes préférences</h1>
        <p className="mt-2 mb-0">Tout est facultatif. Seul ce que vous cochez est pris en compte.</p>
      </div>

      <form onSubmit={save} className="flex flex-col gap-8 rounded-card bg-papier p-6 shadow-plat">
        <FoodFields value={prefs} onChange={setPrefs} />
        <CategoryFields value={prefs} onChange={setPrefs} />
        <NeedsFields value={prefs} onChange={setPrefs} />
        <div aria-live="polite">
          {result && (
            <Alert tone={result.tone} title={result.tone === 'success' ? 'Préférences enregistrées.' : "L'enregistrement a échoué."}>
              {result.text}
            </Alert>
          )}
        </div>
        <Button type="submit" disabled={saving} className="self-start">
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </form>
    </div>
  )
}
