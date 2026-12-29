// Page de démonstration des composants de l'interface (développement).
import { useState, type ReactNode } from 'react'
import { ProductCard } from '../components/product/ProductCard'
import { SuggestionCard } from '../components/product/SuggestionCard'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { CheckboxChip } from '../components/ui/CheckboxChip'
import { NutriScoreBadge } from '../components/ui/NutriScoreBadge'
import { QuantityStepper } from '../components/ui/QuantityStepper'
import { ReasonBubble } from '../components/ui/ReasonBubble'
import { StockStatus } from '../components/ui/StockStatus'
import { baguette, basicBaguette, muffins, oliveOil, sampleSuggestions } from '../data/sample'
import type { Suggestion } from '../types'

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = title.toLowerCase().replace(/\s+/g, '-')
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 rounded-[1.25rem] border border-sable-300 bg-white p-7">
      <h2 id={id} className="m-0 text-[1.625rem] font-bold">
        {title}
      </h2>
      {children}
    </section>
  )
}

export function ComponentsPage() {
  const [quantity, setQuantity] = useState(1)
  const [vegetarian, setVegetarian] = useState(true)
  const [vegan, setVegan] = useState(false)
  const [bakery, setBakery] = useState(true)
  const [compared, setCompared] = useState<string[]>([baguette.id])
  const [suggestions, setSuggestions] = useState<Suggestion[]>(sampleSuggestions)

  const add = () => undefined
  const toggleCompare = (id: string, on: boolean) =>
    setCompared((current) => (on ? [...current, id] : current.filter((value) => value !== id)))

  return (
    <div className="flex flex-col gap-7">
      <div>
        <h1 className="m-0 text-4xl font-bold">Composants</h1>
        <p className="mt-1 mb-0 text-cacao-500">Direction « Marché du village ». Page de démonstration du design system.</p>
      </div>

      <Section title="Boutons">
        <div className="flex flex-wrap items-center gap-4">
          <Button>Ajouter</Button>
          <Button variant="secondary">Refaire mon panier habituel</Button>
          <Button variant="neutral">Affichage</Button>
          <Button variant="dark">Panier</Button>
          <Button variant="link">Passer cette étape</Button>
          <Button size="lg">Payer 587 clochettes</Button>
          <Button disabled>En rupture</Button>
        </div>
      </Section>

      <Section title="Sélections">
        <div className="flex flex-wrap items-center gap-3">
          <CheckboxChip label="Végétarien" checked={vegetarian} onChange={setVegetarian} />
          <CheckboxChip label="Végétalien" checked={vegan} onChange={setVegan} />
          <CheckboxChip label="Boulangerie" checked={bakery} onChange={setBakery} shape="pill" />
          <QuantityStepper value={quantity} onChange={setQuantity} itemName={baguette.name} />
        </div>
      </Section>

      <Section title="Badges et statuts">
        <div className="flex flex-wrap items-center gap-3">
          <NutriScoreBadge score="A" />
          <NutriScoreBadge score="B" />
          <NutriScoreBadge score="C" />
          <NutriScoreBadge score="D" />
          <NutriScoreBadge score="E" />
          <NutriScoreBadge score={null} />
          <NutriScoreBadge score="C" size="md" withLabel />
          <Badge>Végétalien</Badge>
          <Badge>Vous l'achetez souvent</Badge>
        </div>
        <div className="flex flex-wrap gap-6">
          <StockStatus stock={59} />
          <StockStatus stock={12} />
          <StockStatus stock={0} />
        </div>
      </Section>

      <Section title="Alertes">
        <div className="grid gap-3 md:grid-cols-2">
          <Alert tone="warning" title="Attention : contient du gluten.">
            Vous n'avez pas déclaré cet allergène.
          </Alert>
          <Alert tone="danger" title="Rupture :">
            ce produit ne sera pas commandé.
          </Alert>
          <Alert tone="success" title="Commande confirmée.">
            Le paiement a été validé.
          </Alert>
        </div>
      </Section>

      <Section title="Cartes">
        <ReasonBubble reason="Dans 8 de vos 10 dernières commandes." className="max-w-70" />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-4">
          {suggestions.map((suggestion) => (
            <SuggestionCard
              key={suggestion.product.id}
              suggestion={suggestion}
              onAdd={add}
              onDismiss={(dismissed) =>
                setSuggestions((current) => current.filter((s) => s.product.id !== dismissed.product.id))
              }
            />
          ))}
          <SuggestionCard
            suggestion={{ product: basicBaguette, reason: 'Même baguette, deux fois moins chère.', feature: 'similar' }}
            href="/produits/FS-0013"
            onDismiss={add}
          />
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-4">
          {[baguette, basicBaguette, muffins, oliveOil].map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              href={`/produits/${product.id}`}
              usual={product.id === baguette.id}
              onAdd={add}
              compared={compared.includes(product.id)}
              onToggleCompare={(p, on) => toggleCompare(p.id, on)}
            />
          ))}
        </div>
      </Section>
    </div>
  )
}
