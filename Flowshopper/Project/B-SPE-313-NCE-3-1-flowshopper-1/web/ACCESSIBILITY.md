# Flowshopper | Accessibilité

Ce document décrit ce que la boutique et le back-office font pour être utilisables par tous, comment chaque point est vérifié, et ce qui ne l'est pas encore.

## 1. Reference

Le site suit les **WCAG 2.2, niveau AA**. Ce sont les règles reprises par le RGAA en France.

Il est conçu pour les profils du contrat (`CONTRACT.md`, section 3), en priorité :

| Profil | Besoin | Réponse du site |
|---|---|---|
| Blathers, le hibou | Voit mal, utilise un lecteur d'écran | Texte de base en 18 px, zoom jusqu'à 200 % dans le panneau « Affichage », contraste renforcé, tout est annoncé au lecteur d'écran |
| K.K. | Clavier seul, jamais de souris | Tout le parcours d'achat se fait au clavier, focus toujours visible, lien « Aller au contenu » |
| Tortimer, la vieille tortue | Peur de l'informatique | Mots simples, peu d'étapes, chaque suggestion dit pourquoi elle est proposée et peut être ignorée |
| Resetti, la taupe | Pressé | Grandes cibles, ajout en un geste, moins de mouvement sur demande |

## 2. Conventions applied

| Convention (WCAG) | Où | Vérification | État |
|---|---|---|---|
| Pages « Accessibilité » et « Pourquoi ces suggestions ? » | Liens du pied de page : réglages, ce qui est en place, limites ; d'où viennent les suggestions et comment les ignorer | `e2e/accessibilite.spec.ts` (axe-core, zoom, 320 px) | OK |
| Langue de la page, titres de page (3.1.1, 2.4.2) | `lang="fr"`, un `document.title` par page | axe-core sur chaque page testée en E2E | OK |
| Structure et repères (1.3.1) | En-tête, `nav` nommées, `main`, un `h1` par page, sections titrées, tableaux avec `caption` et en-têtes `scope` | axe-core | OK |
| Lien d'évitement (2.4.1) | « Aller au contenu », visible au premier Tab | `e2e/accessibilite.spec.ts` | OK |
| Clavier, sans piège (2.1.1, 2.1.2) | Tout le site ; panneau « Affichage » fermé par Échap, focus rendu au bouton | `e2e/accessibilite.spec.ts` (parcours complet au clavier), `e2e/affichage.spec.ts` | OK |
| Focus visible (2.4.7) | Contour de 3 px partout, y compris dans les champs de saisie | `e2e/accessibilite.spec.ts` : vérifié à chaque étape du parcours clavier | OK (corrigé dans l'issue #37 : les champs n'avaient qu'un changement de couleur de bordure) |
| Focus après navigation | Le `h1` reçoit le focus après une recherche, un changement de page ou une confirmation | Tests E2E des pages concernées | OK |
| Étiquettes (1.3.1, 4.1.2) | Chaque champ a son `label` ; boutons icônes nommés (« Affichage », « Ignorer … ») | axe-core | OK |
| Contrastes (1.4.3, 1.4.11) | Palette AA ; réglage « contraste renforcé » en noir sur blanc | axe-core, aussi en contraste renforcé (`e2e/accessibilite.spec.ts`) | OK |
| Pas seulement la couleur (1.4.1) | Nutri-Score, stock, allergènes et alertes ont toujours un texte | axe-core et relecture | OK |
| Texte agrandi à 200 % (1.4.4) | Panneau « Affichage » : 125, 150 ou 200 % ; zoom du navigateur | `e2e/accessibilite.spec.ts` : 9 pages à 200 % sans défilement horizontal | OK |
| Reflow à 320 px (1.4.10) | Toutes les pages ; les tableaux larges défilent dans une zone atteignable au clavier | `e2e/accessibilite.spec.ts` : 9 pages à 320 px | OK (corrigé dans l'issue #37 : zones de défilement des tableaux atteignables au clavier) |
| Mouvement réduit (2.3.3) | Réglage du système ou du panneau « Affichage » : animations et transitions coupées | `e2e/accessibilite.spec.ts` | OK |
| Taille des cibles (2.5.8) | Boutons de 48 px de haut au moins ; « boutons plus grands » dans le panneau | Relecture et `e2e/affichage.spec.ts` | OK |
| Messages d'état (4.1.3) | Nombre de résultats, panier mis à jour, quantité, chargements : `role="status"` | axe-core et tests à la main | OK |
| Mises à jour en direct sans inonder | Une seule zone `aria-live="polite"`, au plus une annonce toutes les 10 s, regroupées (« 3 produits mis à jour ») | `e2e/realtime.spec.ts`, `e2e/accessibilite.spec.ts` | OK |
| Smartphone, portrait et paysage (1.3.4) | Toutes les pages, aucune orientation imposée | Projet `mobile` (Pixel 7) de Playwright, test à la main (section 3) | OK |

## 3. Screen reader tests

Parcours de référence : connexion → recherche « lait » → fiche produit → ajout au panier → panier → paiement de test → commande confirmée, puis réglage du panneau « Affichage ».

| Date | Testeur | Lecteur d'écran | Appareil et navigateur | Parcours | Résultat |
|---|---|---|---|---|---|
| 2 décembre 2026 | Sofia | VoiceOver | MacBook Pro, macOS, Safari | Parcours de référence (jusqu'au panier) | OK : titres de page lus à l'arrivée, nombre de résultats annoncé, prix, Nutri-Score et allergènes lus en texte, ajout au panier annoncé, aucun blocage au clavier |

Test sur un vrai smartphone, sans lecteur d'écran :

| Date | Testeur | Appareil et navigateur | Parcours | Résultat |
|---|---|---|---|---|
| 1er décembre 2026 | Sofia | iPhone, iOS, Safari, portrait | Catalogue, rayons, « Populaire sur l'île » avec raisons et « Ignorer », pagination, pied de page | OK : une colonne, rien de coupé, boutons faciles à toucher. Raison en anglais (section 6). Liens « Accessibilité » et « Pourquoi ces suggestions ? » du pied de page cassés, corrigés dans l'issue #37 |
| 2 décembre 2026 | Sofia | iPhone, iOS, Safari, paysage | Catalogue, fiche produit, panier | OK : mise en page adaptée à la largeur, rien de coupé ni de masqué, tout reste utilisable |

Points vérifiés à chaque test : le titre de chaque page est lu à l'arrivée, le nombre de résultats est annoncé, l'ajout au panier est annoncé, les allergènes et le Nutri-Score sont lus en texte, et on peut ignorer une suggestion et savoir pourquoi elle est proposée.

## 4. Automated checks

| Outil | Ce qu'il couvre | Où |
|---|---|---|
| axe-core (`@axe-core/playwright`) | Règles WCAG A et AA détectables automatiquement : contrastes, noms accessibles, structure, ARIA, zones de défilement | 23 fichiers de tests E2E, dont toutes les pages du parcours d'achat, le back-office et le contraste renforcé |
| Playwright, `e2e/accessibilite.spec.ts` | Parcours d'achat complet au clavier seul avec focus visible à chaque étape ; texte à 200 % et largeur de 320 px sans défilement horizontal ; mouvement réduit ; tableaux équivalents du back-office | Ordinateur et téléphone (Pixel 7) |
| Playwright, `e2e/affichage.spec.ts` | Panneau « Affichage » : réglages appliqués sur toutes les pages, gardés dans le compte ou sur l'appareil, Échap et focus | Ordinateur et téléphone |

Ces tests tournent dans la CI (job « Tests e2e et accessibilité ») à chaque pull request. Une violation axe-core ou un test en échec bloque le merge.

## 5. Back-office

- **Tableaux équivalents** : chaque graphique (« Suggestions par feature », « Fonctions de la boutique ») a un bouton « Tableau » qui affiche les mêmes chiffres en tableau, avec `caption` et en-têtes de ligne et de colonne. L'activité en direct et la santé de l'instrumentation sont déjà des tableaux. Les barres des graphiques ont toujours leur nom et leur valeur écrits à côté.
- **Mises à jour en direct** : les indicateurs se rafraîchissent sans bruit, car un tableau de bord qui parle à chaque événement serait inutilisable. Seuls les faits qui demandent une action sont annoncés, par la zone polie commune : ruptures de stock (regroupées : « 3 nouvelles ruptures de stock ») et événements remis en file. Pas plus d'une annonce toutes les 10 s.
- **Coupure** : un bandeau « Mises à jour en direct interrompues, reconnexion… » apparaît après 5 s de coupure, annoncé une seule fois.
- **Clavier et zoom** : tout le back-office se pilote au clavier et se lit à 320 px de large (`e2e/accessibilite.spec.ts`).

## 6. Known limits

| Limite | Qui est concerné |
|---|---|
| Les raisons des suggestions viennent de l'API de recommandation et peuvent contenir des noms de produits en anglais. Le lecteur d'écran les prononce avec l'accent français. | Blathers et tout utilisateur de lecteur d'écran |
| Seul VoiceOver sur macOS a été testé ; ni NVDA, ni VoiceOver sur iPhone, ni TalkBack. | Utilisateurs de Windows, d'iPhone et d'Android qui utilisent un lecteur d'écran |
| La page de paiement de test est celle de notre faux Stripe ; avec un vrai compte, l'accessibilité de la page de paiement dépend de Stripe. | Tous, au moment de payer |
| Les rayons de l'accueil défilent horizontalement sur téléphone (liste de liens, atteignable au clavier et au balayage). | Utilisateurs d'écran étroit qui ne savent pas qu'il faut faire défiler |
| Les graphiques du back-office ne sont pas zoomables séparément : on agrandit toute la page. | Analystes malvoyants |
