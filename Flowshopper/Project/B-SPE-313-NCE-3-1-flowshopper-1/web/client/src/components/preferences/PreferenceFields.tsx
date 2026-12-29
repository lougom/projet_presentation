// Champs des préférences (issue #18), partagés par le premier passage et la page profil.
// Chaque groupe est un fieldset avec sa légende : le lecteur d'écran annonce la question avant les choix.
import { useEffect } from 'react'
import { type Display, type Preferences, TEXT_SIZES, type TextSize } from '../../api/preferences'
import { useDisplay } from '../../lib/display'
import { ALLERGENS, DIETS, FAVORITE_CATEGORIES, toggle } from '../../lib/preferences'
import { rayonByKey } from '../../lib/rayons'
import { CheckboxChip } from '../ui/CheckboxChip'

type FieldsProps = { value: Preferences; onChange: (next: Preferences) => void }

const legendClass = 'mb-2 p-0 text-xl font-extrabold'
const hintClass = 'm-0 mb-3 text-cacao-500'
export const optionClass =
  'flex min-h-13 cursor-pointer items-start gap-3 rounded-xl border-2 border-sable-500 bg-white px-4 py-3 has-[:checked]:border-terracotta-500 has-[:checked]:bg-terracotta-50 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-cacao-900'

/** Régimes et allergies : ce que le villageois mange */
export function FoodFields({ value, onChange }: FieldsProps) {
  return (
    <div className="flex flex-col gap-6">
      <fieldset className="m-0 border-0 p-0">
        <legend className={legendClass}>Vous suivez un régime ?</legend>
        <p className={hintClass}>Cochez seulement ce qui vous concerne.</p>
        <div className="flex flex-col gap-2">
          {Object.entries(DIETS).map(([key, diet]) => (
            <label key={key} className={optionClass}>
              <input
                type="checkbox"
                checked={value.diets.includes(key)}
                onChange={(e) => onChange({ ...value, diets: toggle(value.diets, key, e.target.checked) })}
                className="mt-0.5 size-5.5 cursor-pointer focus-visible:outline-none"
              />
              <span>
                <span className="font-bold">{diet.label}</span> <span className="text-cacao-500">({diet.help})</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="m-0 border-0 p-0">
        <legend className={legendClass}>Vous êtes allergique à quelque chose ?</legend>
        <p className={hintClass}>
          Les produits qui en contiennent, ou dont les allergènes sont inconnus, ne vous seront jamais suggérés.
        </p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(ALLERGENS).map(([key, label]) => (
            <CheckboxChip
              key={key}
              shape="pill"
              label={label}
              checked={value.allergens.includes(key)}
              onChange={(on) => onChange({ ...value, allergens: toggle(value.allergens, key, on) })}
            />
          ))}
        </div>
      </fieldset>
    </div>
  )
}

/** Rayons favoris */
export function CategoryFields({ value, onChange }: FieldsProps) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className={legendClass}>Quels rayons aimez-vous ?</legend>
      <p className={hintClass}>Ils passeront en premier dans vos suggestions.</p>
      <div className="flex flex-wrap gap-2">
        {FAVORITE_CATEGORIES.map((key) => (
          <CheckboxChip
            key={key}
            label={rayonByKey(key)?.name ?? key}
            checked={value.favoriteCategories.includes(key)}
            onChange={(on) => onChange({ ...value, favoriteCategories: toggle(value.favoriteCategories, key, on) })}
          />
        ))}
      </div>
    </fieldset>
  )
}

/** Besoins d'affichage : des choix d'affichage, gardés sur le site, jamais envoyés à la reco.
 * Appliqués tout de suite, avant l'enregistrement (issue #28) : « je n'arrive pas à cliquer » agrandit déjà ce formulaire. */
export function NeedsFields({ value, onChange }: FieldsProps) {
  const { preview } = useDisplay()
  useEffect(() => preview(value.display), [preview, value.display])
  useEffect(() => () => preview(null), [preview])
  return (
    <div className="flex flex-col gap-6">
      <fieldset className="m-0 border-0 p-0">
        <legend className={legendClass}>Qu'est-ce qui vous aiderait ?</legend>
        <p className={hintClass}>Ces choix servent seulement à l'affichage de la boutique.</p>
        <DisplayOptions display={value.display} onChange={(display) => onChange({ ...value, display })} />
      </fieldset>

      <fieldset className="m-0 border-0 p-0">
        <legend className={legendClass}>Combien de suggestions à la fois ?</legend>
        <div className="flex flex-wrap gap-2">
          {([3, 5] as const).map((count) => (
            <label key={count} className={optionClass}>
              <input
                type="radio"
                name="suggestion-count"
                checked={value.suggestionCount === count}
                onChange={() => onChange({ ...value, suggestionCount: count })}
                className="mt-0.5 size-5.5 cursor-pointer focus-visible:outline-none"
              />
              {/* 5 dans le contrat : la boutique en affiche 4, une ligne pleine */}
              <span className="font-bold">{count === 3 ? '3, pour aller à l’essentiel' : '4'}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}

const TEXT_SIZE_NAMES: Record<TextSize, string> = { 100: 'Normale', 125: 'Grande', 150: 'Très grande', 200: 'Maximale' }

// Chaque besoin dit avec les mots du villageois, puis ce que la boutique change
const NEEDS: { key: 'highContrast' | 'reducedMotion' | 'largeTargets'; need: string; effect: string }[] = [
  { key: 'highContrast', need: 'Je distingue mal le texte', effect: 'contraste renforcé' },
  { key: 'reducedMotion', need: 'Les animations me gênent', effect: 'moins de mouvement' },
  { key: 'largeTargets', need: "Je n'arrive pas bien à cliquer", effect: 'boutons plus grands et plus espacés' },
]

/** Cases des besoins d'affichage : formulaire de préférences et panneau « Affichage » */
export function DisplayOptions({ display, onChange }: { display: Display; onChange: (next: Display) => void }) {
  return (
    <div className="flex flex-col gap-2">
      {/* « Je vois mal » : le degré de zoom au choix, jusqu'à 200 % */}
      <fieldset className="m-0 rounded-xl border-2 border-sable-500 bg-white px-4 py-3">
        <legend className="px-1 font-bold">
          Je vois mal <span className="font-normal text-cacao-500">: taille du texte</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {TEXT_SIZES.map((size) => (
            <label key={size} className={optionClass}>
              <input
                type="radio"
                name="taille-texte"
                checked={display.textSize === size}
                onChange={() => onChange({ ...display, textSize: size, largeText: size > 100 })}
                className="mt-0.5 size-5.5 cursor-pointer focus-visible:outline-none"
              />
              <span className="font-bold">
                {TEXT_SIZE_NAMES[size]} <span className="font-normal whitespace-nowrap text-cacao-500">({size}&nbsp;%)</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {NEEDS.map(({ key, need, effect }) => (
        <label key={key} className={optionClass}>
          <input
            type="checkbox"
            checked={display[key]}
            onChange={(e) => onChange({ ...display, [key]: e.target.checked })}
            className="mt-0.5 size-5.5 cursor-pointer focus-visible:outline-none"
          />
          <span>
            <span className="font-bold">{need}</span> <span className="text-cacao-500">: {effect}</span>
          </span>
        </label>
      ))}
    </div>
  )
}

