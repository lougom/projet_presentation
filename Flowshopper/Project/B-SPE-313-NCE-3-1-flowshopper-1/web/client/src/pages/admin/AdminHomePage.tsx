// Accueil du back-office : les 4 vues arrivent avec leurs issues (#31 ventes et stock, #32, #33, recos et usage).
// Issue #8 : correction du stock (gérant). Issue #41 : alertes en direct. Issue #33 : flux de données. Issue #32 : vue d'un villageois. Issue #27 : activité en direct. Issue #26 : recommandations et usage.
import { useEffect, useId, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { fetchPendingErasures, type PendingErasure, updateStock } from '../../api/admin'
import { DataFlow } from '../../components/admin/DataFlow'
import { InstrumentationHealth } from '../../components/admin/InstrumentationHealth'
import { LiveAlerts } from '../../components/admin/LiveAlerts'
import { LiveActivity } from '../../components/admin/LiveActivity'
import { SalesStock } from '../../components/admin/SalesStock'
import { UsageDashboard } from '../../components/admin/UsageDashboard'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { useAuth, useStaff } from '../../lib/auth'

const ROLES = { manager: 'Gérant', analyst: 'Analyste' } as const

const fieldClass =
  'min-h-12 rounded-2xl border-2 border-sable-500 bg-white px-4 text-lg text-cacao-900 focus:border-terracotta-500'

export function AdminHomePage() {
  const staff = useStaff()
  const { signOut } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    document.title = 'Back-office · Flowshopper'
  }, [])

  if (!staff) return null // RequireStaff s'en occupe

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="m-0 text-4xl font-bold">Bonjour {staff.displayName}</h1>
        <Button
          variant="neutral"
          onClick={async () => {
            await signOut()
            navigate('/admin/connexion')
          }}
        >
          Se déconnecter
        </Button>
      </div>
      <p className="m-0">
        Rôle : <strong>{ROLES[staff.role]}</strong>
      </p>
      {/* Le flux d'événements en direct est réservé au gérant ; l'analyste voit l'activité rafraîchie toutes les 10 s */}
      {staff.role === 'manager' && (
        <nav aria-label="Autres vues du back-office">
          <ul className="m-0 flex list-none flex-wrap gap-4 p-0 text-lg">
            <li>
              <Link to="/admin/villageois">Ce que la reco reçoit sur un villageois</Link>
            </li>
          </ul>
        </nav>
      )}
      <LiveAlerts manager={staff.role === 'manager'} />
      <SalesStock canReport={staff.role === 'manager'} />
      {staff.role === 'manager' && <DataFlow />}
      <LiveActivity live={staff.role === 'manager'} />
      <UsageDashboard live={staff.role === 'manager'} />
      <InstrumentationHealth live={staff.role === 'manager'} canRetry={staff.role === 'manager'} />
      {staff.role === 'manager' && <StockForm />}
      <PendingErasures />
      <p className="m-0 text-cacao-500">Les autres vues du back-office arrivent bientôt.</p>
    </div>
  )
}

// Correction du stock d'un produit : la page produit se met à jour en direct dans tous les onglets
function StockForm() {
  const productFieldId = useId()
  const stockFieldId = useId()
  const [productId, setProductId] = useState('')
  const [stock, setStock] = useState('')
  const [result, setResult] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    try {
      const saved = await updateStock(productId.trim().toUpperCase(), Number(stock))
      setResult({ tone: 'success', text: `${saved.productId} : stock à ${saved.stock}.` })
    } catch (error) {
      setResult({ tone: 'danger', text: error instanceof Error ? error.message : 'Erreur inconnue' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby="stock-form-title" className="flex flex-col gap-4">
      <h2 id="stock-form-title" className="m-0 text-2xl font-bold">
        Corriger un stock
      </h2>
      {result && <Alert tone={result.tone} title={result.tone === 'success' ? 'Enregistré.' : 'Échec.'}>{result.text}</Alert>}
      <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor={productFieldId} className="font-bold">
            Produit (ex. FS-0001)
          </label>
          <input
            id={productFieldId}
            name="productId"
            required
            pattern="[Ff][Ss]-\d{4}"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={stockFieldId} className="font-bold">
            Nouveau stock
          </label>
          <input
            id={stockFieldId}
            name="stock"
            type="number"
            min={0}
            max={100000}
            required
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className={fieldClass}
          />
        </div>
        <Button type="submit" disabled={saving}>
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </form>
    </section>
  )
}

// Effacements demandés par des villageois et pas encore confirmés par la reco (contrat, section 6 ; issue #29)
function PendingErasures() {
  const [items, setItems] = useState<PendingErasure[] | null>(null)
  useEffect(() => {
    fetchPendingErasures().then(setItems).catch(() => setItems([]))
  }, [])
  if (items === null) return null
  const time = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
  return (
    <section aria-labelledby="erasures-title" className="flex flex-col gap-2">
      <h2 id="erasures-title" className="m-0 text-2xl font-bold">
        Effacements en attente côté reco
      </h2>
      {items.length === 0 ? (
        <p className="m-0 text-cacao-500">Aucun : toutes les demandes ont été confirmées par la reco.</p>
      ) : (
        <ul className="m-0 flex flex-col gap-1 pl-6">
          {items.map((e) => (
            <li key={e.villagerId}>
              <strong>{e.villagerId}</strong> · demandé le {time.format(new Date(e.requestedAt))} · {e.attempts} essai
              {e.attempts > 1 ? 's' : ''}
              {e.lastError ? ` (${e.lastError})` : ''}
              {e.nextAttemptAt ? ` · prochain essai ${time.format(new Date(e.nextAttemptAt))}` : ''}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
