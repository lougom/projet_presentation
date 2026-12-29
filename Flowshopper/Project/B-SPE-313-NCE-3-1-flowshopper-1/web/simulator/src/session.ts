// Une visite simulée : les étapes du profil (CONTRACT.md, section 3), avec les appels du site et ses événements.
import { SimulatedBrowser } from './client.ts'
import type { Profile } from './profiles.ts'
import type { Stats } from './stats.ts'

type Product = { id: string; stock: number }
type ProductPage = { items: Product[]; total: number; personalOrder?: 'on' | 'off' }
type SuggestionList = { requestId: string; feature: string; list: string; items: { product: Product }[] }

const PAGE_SIZE = 12
const SEARCHES = ['pain', 'lait', 'riz', 'pommes', 'chocolat', 'eau', 'fromage', 'pâtes', 'café', 'yaourt', 'jus', 'savon']

export interface SessionOptions {
  siteUrl: string
  stats: Stats
  // Multiplie le temps passé par page : 1 = rythme réaliste, 0 = aussi vite que possible
  speed: number
}

const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]
const chance = (p: number) => Math.random() < p
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function runSession(profile: Profile, villagerId: string, options: SessionOptions) {
  const browser = new SimulatedBrowser(options.siteUrl, villagerId, options.stats)
  const read = () => sleep(between(profile.secondsPerPage[0], profile.secondsPerPage[1]) * 1000 * options.speed)
  const wanted = between(profile.productsPerOrder[0], profile.productsPerOrder[1])
  let added = 0
  let catalogPages = 75

  const signIn = await browser.api('POST', '/api/auth/villager', { villagerId })
  if (signIn.status !== 200) return
  options.stats.session(profile.name)
  await browser.api('PUT', '/api/me/consents', profile.consents)
  browser.consents = profile.consents
  // Chaque visite part d'un panier vide : les paniers simulés restent comparables
  await browser.api('DELETE', '/api/me/cart')

  async function addToCart(product: Product, addedFrom: string, requestId?: string) {
    if (added >= wanted || product.stock <= 0) return false
    const quantity = Math.min(product.stock, chance(0.2) ? 2 : 1)
    const { status } = await browser.api('PUT', `/api/me/cart/items/${product.id}`, { quantity, addedFrom })
    if (status !== 200) return false
    added++
    browser.track('cart_item_added', { productId: product.id, quantity, addedFrom, ...(requestId && { requestId }) })
    return true
  }

  async function viewProduct(product: Product, source: string, feature?: string) {
    await browser.api('GET', `/api/products/${product.id}`)
    browser.track('page_viewed', { page: 'product' })
    browser.track('product_viewed', { productId: product.id, source, ...(feature && { feature }) })
    await read()
  }

  // Une liste de suggestions : affichée, puis chaque produit ajouté, ignoré ou laissé selon le profil
  async function suggestions(list: string, extra = '') {
    const k = profile.preferences?.suggestionCount === 3 ? 3 : 4
    const { status, data } = await browser.api<SuggestionList>('GET', `/api/recommendations?feature=${list}&k=${k}${extra}`)
    if (status !== 200 || !data || data.items.length === 0) return
    const { feature, requestId } = data
    browser.track('recommendation_shown', { feature, requestId, productIds: data.items.map((i) => i.product.id) })
    for (const [index, { product }] of data.items.entries()) {
      if (chance(profile.addsSuggestions)) {
        // Tortimer lit la fiche avant d'ajouter ; les autres ajoutent depuis la liste
        if (profile.name === 'tortimer') {
          browser.track('recommendation_clicked', { feature, requestId, productId: product.id, position: index + 1 })
          await viewProduct(product, 'recommendation', feature)
        }
        if (await addToCart(product, feature, requestId)) browser.track('recommendation_added', { feature, requestId, productId: product.id })
      } else if (chance(profile.dismissesSuggestions)) {
        const { status: dismissed } = await browser.api('POST', '/api/me/dismissed-suggestions', { feature: data.list, productId: product.id })
        if (dismissed === 204) {
          browser.track('recommendation_dismissed', { feature, requestId, productId: product.id })
          browser.track('recommendation_dismissed_stat', { feature, requestId })
        }
      }
    }
  }

  async function browseCatalog() {
    const subcategory = profile.preferences?.favoriteCategories ? pick(profile.preferences.favoriteCategories) : null
    const page = subcategory ? 1 : between(1, catalogPages)
    const query = subcategory ? `subcategory=${encodeURIComponent(subcategory)}&page=1` : `page=${page}`
    const { data } = await browser.api<ProductPage>('GET', `/api/products?${query}&pageSize=${PAGE_SIZE}`)
    if (!data || data.items.length === 0) return
    browser.track('page_viewed', { page: 'home' })
    await read()
    const product = pick(data.items)
    // Resetti ajoute sans ouvrir la fiche
    if (profile.name !== 'resetti') await viewProduct(product, 'catalog')
    await addToCart(product, 'manual')
  }

  async function search() {
    const word = pick(SEARCHES)
    // Le nouveau villageois filtre parfois sur son régime
    const diet = profile.preferences?.diets?.length && chance(0.5) ? profile.preferences.diets[0] : null
    const filter = diet ? `&diet=${diet}` : ''
    const { data } = await browser.api<ProductPage>('GET', `/api/products?q=${encodeURIComponent(word)}${filter}&pageSize=${PAGE_SIZE}`)
    if (!data) return
    browser.track('page_viewed', { page: 'search' })
    browser.track('search_performed', { query: word, resultCount: data.total, reordered: data.personalOrder === 'on' })
    if (diet) browser.track('feature_used', { name: 'filters' })
    await read()
    if (data.items.length === 0) return
    const position = between(1, Math.min(3, data.items.length))
    const product = data.items[position - 1]
    browser.track('search_result_clicked', { query: word, productId: product.id, position })
    await viewProduct(product, 'search')
    await addToCart(product, 'manual')
  }

  // --- La visite
  if (profile.name === 'new_villager') {
    // Premier passage complet : régime et allergie déclarés
    browser.track('page_viewed', { page: 'welcome' })
    const { status } = await browser.api('PUT', '/api/me/preferences', profile.preferences)
    if (status === 200) browser.track('feature_used', { name: 'preferences_edit' })
    await read()
  } else if (profile.preferences?.favoriteCategories && chance(0.1)) {
    await browser.api('PUT', '/api/me/preferences', profile.preferences)
  }
  if (profile.display && chance(0.2)) {
    await browser.api('PUT', '/api/me/preferences/display', { display: profile.display, suggestionCount: 5 })
    browser.track('feature_used', { name: 'display_settings' })
  }
  if (profile.name === 'resetti' && chance(0.2)) {
    await browser.api('PUT', '/api/me/preferences/display', { display: {}, suggestionCount: 3 })
    browser.track('feature_used', { name: 'suggestion_count' })
  }

  const home = await browser.api<ProductPage>('GET', `/api/products?page=1&pageSize=${PAGE_SIZE}`)
  if (home.data) catalogPages = Math.max(1, Math.ceil(home.data.total / PAGE_SIZE))
  browser.track('page_viewed', { page: 'home' })
  await read()

  if (profile.name === 'new_villager') await suggestions('cold_start')
  else if (profile.consents.personalization) {
    if (profile.name === 'gulliver') {
      const { status } = await browser.api('POST', '/api/me/cart/reorder', {})
      if (status === 200) browser.track('feature_used', { name: 'usual_cart_reorder' })
    }
    await suggestions('dont_forget')
    if (profile.name !== 'resetti') await suggestions('usual')
    if (profile.name === 'tortimer' || profile.name === 'blathers') await suggestions('for_you')
  }
  await suggestions('trending')

  // Le reste de la commande : recherche, catalogue ou rayons favoris
  for (let step = 0; added < wanted && step < wanted * 2; step++) {
    if (profile.name === 'resetti') await browseCatalog()
    else if (profile.name === 'new_villager' || profile.name === 'no_consent' ? chance(0.6) : chance(0.3)) await search()
    else await browseCatalog()
    if (profile.name === 'tortimer' && chance(0.3)) break // peu de pages
  }

  const cart = await browser.api('GET', '/api/me/cart')
  if (cart.status === 200) browser.track('page_viewed', { page: 'cart' })
  await browser.flush()
  await browser.api('POST', '/api/auth/logout')
}
