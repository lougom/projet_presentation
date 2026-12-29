# Flowshopper | Paiement (Stripe, mode test)

Issue #17. Une commande n'est **confirmée que lorsque Stripe prouve le paiement** (webhook signé), jamais parce que le navigateur revient sur le site.

## 1. Provider and test mode

Prestataire : **Stripe Checkout**, en **mode test** uniquement (aucun vrai paiement possible). Le villageois paie sur la page hébergée par Stripe : le site ne voit jamais la carte.

**Mise en place**

1. Créer un compte Stripe et rester en mode test.
2. Dans `web/.env` (jamais commité, jamais dans le chat ni dans une issue) :

| Variable | Où la trouver | Sans elle |
|---|---|---|
| `STRIPE_SECRET_KEY` | Dashboard → Développeurs → Clés API (`sk_test_…`) | `POST /api/checkout` répond `503 payment_unavailable` |
| `STRIPE_WEBHOOK_SECRET` | Affiché par `stripe listen` (`whsec_…`), ou par le webhook créé dans le dashboard | Le webhook répond `503` |
| `PUBLIC_URL` | Adresse du site dans le navigateur : `http://localhost:5173` (Vite) ou `http://localhost:3000` (docker) | Retour de Stripe sur `http://localhost:3000` |

En docker : `STRIPE_SECRET_KEY=sk_test_… STRIPE_WEBHOOK_SECRET=whsec_… docker compose up`, ou les mettre dans un `.env` à la racine (ignoré par git).

**Montants** : les prix sont en clochettes ; en mode test, **1 clochette = 1 centime d'euro**. Stripe refuse les paiements sous 0,50 €, d'où un minimum de 50 clochettes (`400 amount_too_small`).

**Cartes de test**

| Carte de test | Résultat |
|---|---|
| `4242 4242 4242 4242` | Paiement accepté |
| `4000 0000 0000 0002` | Carte refusée |
| `4000 0000 0000 9995` | Fonds insuffisants |
| `4000 0025 0000 3155` | Demande d'authentification 3-D Secure |

N'importe quelle date future, n'importe quel CVC.

## 2. Payment flow

```mermaid
sequenceDiagram
    actor V as Villageois
    participant F as Front (React)
    participant S as Serveur (Express)
    participant DB as PostgreSQL
    participant St as Stripe
    participant R as Reco

    V->>F: « Payer » dans le panier
    F->>S: POST /api/checkout
    S->>DB: commande O-S-… en pending, prix figés
    S->>St: création de la page Checkout (produits, quantités, prix, orderId)
    St-->>S: url de la page
    S-->>F: 201 { orderId, url }
    F->>St: redirection vers la page Stripe
    V->>St: saisit sa carte et paie
    St->>S: webhook signé checkout.session.completed
    S->>DB: une transaction : paid, stock décrémenté, panier vidé, order_paid en file
    Note over S,DB: La commande est confirmée ici, et seulement ici
    S-->>St: 200 { received: true }
    S-->>F: order.updated (WebSocket) : la page /commande/:id passe à « Commande confirmée »
    S-->>R: order_paid, puis PUT /products/{id}/availability pour chaque rupture
    St-->>V: retour sur /commande/:id
```

**Quand la commande est confirmée** : à la réception du webhook signé de Stripe, au moment où la transaction passe la commande en `paid` et remplit `paid_at`. Le retour du navigateur sur `/commande/:id` ne confirme rien ; si le webhook tarde, `POST /api/checkout/:id/sync` demande l'état à Stripe (section 6).

| Étape | Qui | Où |
|---|---|---|
| Créer la commande et la page de paiement | Serveur | `server/src/payments/orders.ts` (`startCheckout`) |
| Payer | Villageois, sur la page Stripe | hébergée par Stripe |
| Confirmer | Stripe → webhook | `server/src/payments/webhook.ts` |
| Afficher le résultat | Front | `client/src/pages/OrderPage.tsx` (`/commande/:id`) |

Création du paiement (`POST /api/checkout`, villageois connecté → `201 { orderId, url }`) :

- Refusé si le panier est vide (`400 cart_empty`) ou si une ligne n'est plus disponible (`409 cart_unavailable_items`).
- La commande `O-S-<uuid>` est créée **avant** Stripe, avec le prix de chaque produit au moment du paiement (`order_item.unit_price_bells`) : le montant payé ne dépend plus du catalogue.
- La page Stripe reçoit seulement les produits, quantités et prix, et l'identifiant de commande en `metadata`. **Aucune donnée personnelle** (ni nom, ni e-mail, ni identifiant `V-xxxx`).
- La page expire au bout de 30 min (minimum Stripe) : la commande passe alors en `cancelled`.
- Clé d'idempotence = identifiant de commande : un double envoi ne crée qu'une page de paiement.
- Le stock n'est **pas** réservé pendant le paiement : il est décrémenté à la confirmation (voir les limites, section 6).

Statuts de `customer_order` : `pending` (page de paiement ouverte), `paid` (preuve Stripe reçue), `failed` (paiement refusé), `cancelled` (page abandonnée ou fermée). Seul `paid` remplit `paid_at`.

## 3. Webhooks handled

Point d'entrée : `POST /api/payments/webhook` (`server/src/payments/webhook.ts`).

| Événement Stripe | Effet sur la commande | Effet sur le stock | Mise à jour en direct |
|---|---|---|---|
| `checkout.session.completed` (`payment_status = paid`) | `paid`, `paid_at` rempli, produits achetés retirés du panier | Décrémenté (jamais sous 0) ; chaque produit passé à 0 est signalé à la reco | `order.updated` au villageois ; `sale.recorded` et `stock.updated` au back-office |
| `checkout.session.async_payment_succeeded` | `paid` (moyens de paiement différés) | Idem | Idem |
| `checkout.session.async_payment_failed` | `failed` | Aucun | `order.updated` au villageois |
| `checkout.session.expired` | `cancelled` | Aucun | `order.updated` au villageois |
| Autres (`payment_intent.payment_failed`…) | Gardés, sans effet : le villageois peut réessayer sur la même page | Aucun | Aucune |

À la confirmation, tout se fait dans **une seule transaction** : statut `paid` et `paid_at`, stock décrémenté, panier vidé, événement `order_paid` mis en file pour la reco (sans villageois s'il n'a pas consenti à la personnalisation, contrat section 4). Les messages en direct et l'appel `PUT /products/{id}/availability` partent après la transaction (colonne « Signalé à la reco » du back-office).

## 4. Signature verification

Le webhook est branché **avant** `express.json()` dans `app.ts` : la signature se vérifie sur le corps brut, octet pour octet, avec `stripe.webhooks.constructEvent` et `STRIPE_WEBHOOK_SECRET`.

Signature absente ou fausse : réponse `400 invalid_signature`, rien n'est lu ni enregistré, aucune commande ne change. Sans `STRIPE_WEBHOOK_SECRET` configuré, le webhook répond `503`.

Test : `server/test/payment.test.ts` (webhooks signés avec un secret de test, et refus d'une signature fausse).

## 5. Duplicate events

Stripe renvoie un webhook tant qu'il n'a pas reçu de réponse 2xx, et peut en envoyer plusieurs pour un même paiement.

1. **Même événement** : son identifiant (`evt_…`) est inséré dans `payment_webhook_event` dans la même transaction que son effet. Reçu une 2e fois, l'insertion ne fait rien (`ON CONFLICT DO NOTHING`) et la réponse est `{ received: true, duplicate: true }`. Deux envois simultanés : le second attend la fin du premier sur la clé primaire.
2. **Événements différents pour le même paiement** (`completed` puis `async_payment_succeeded`, ou webhook + vérification au retour) : la ligne de la commande est verrouillée (`FOR UPDATE`) et rien n'est fait si elle est déjà `paid`.
3. En cas d'erreur pendant le traitement, tout est annulé (y compris l'identifiant) : Stripe renverra l'événement.

Test : `server/test/payment.test.ts`, « le même webhook rejoué deux fois ne décrémente le stock qu'une fois ».

## 6. Failure cases

| Cas | Ce qui se passe | Ce que voit le villageois |
|---|---|---|
| Carte refusée | Stripe l'affiche sur sa page ; rien ne change chez nous | Il peut réessayer une autre carte sur la même page |
| Paiement abandonné | « Retour » : `POST /api/checkout/:id/cancel` ferme la page Stripe et annule la commande. Onglet fermé : la page expire au bout de 30 min → `cancelled` | « Paiement annulé », panier gardé |
| Paiement différé refusé | `async_payment_failed` → `failed` | « Paiement refusé », rien n'est débité, panier gardé |
| Webhook jamais reçu | Au retour, `POST /api/checkout/:id/sync` demande l'état à Stripe ; et toutes les 10 min, le serveur vérifie les commandes `pending` de plus de 5 min | Confirmation affichée quand même ; sinon « vous pouvez quitter cette page » |
| Stripe indisponible au paiement | Erreur réseau ou 5xx de Stripe : la commande est supprimée, `503 payment_unavailable` | « Le paiement est momentanément indisponible », panier gardé |
| Stripe indisponible à la vérification | `503`, la commande reste `pending` ; le webhook ou la vérification suivante la confirmera | « Nous attendons la confirmation de Stripe » |
| Signature de webhook fausse | `400`, aucun effet | — |

**Limites connues**

- Pas de réservation du stock pendant le paiement : deux villageois peuvent payer le dernier exemplaire en même temps. Le stock reste à 0 et la survente est écrite dans les logs ; le remboursement se fait à la main dans le dashboard Stripe.
- Si Stripe crée la page mais que sa réponse se perd, la commande est supprimée chez nous : un paiement sur cette page arriverait sans commande (écrit dans les logs). La clé d'idempotence évite ce cas quand le villageois réessaie.
- Pas de remboursement depuis le back-office.

## 7. Local testing

Les webhooks de Stripe ne peuvent pas joindre `localhost` directement : la Stripe CLI les reçoit et les transfère à la machine du développeur.

```bash
# 1. Une fois : installer la Stripe CLI, puis
stripe login

# 2. Transférer les webhooks vers le serveur local (garde ce terminal ouvert)
stripe listen --forward-to localhost:3000/api/payments/webhook --events checkout.session.completed,checkout.session.expired,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,payment_intent.payment_failed
#    → copier le whsec_… affiché dans STRIPE_WEBHOOK_SECRET (web/.env), puis relancer le serveur

# 3. Lancer le site, se connecter (V-0042), remplir le panier et payer avec une carte de test (section 1)
```

Rejouer un webhook pour vérifier l'idempotence : `stripe events resend evt_…` (l'identifiant est affiché par `stripe listen`) : la commande reste payée une seule fois et le stock ne bouge pas.

Tests automatiques (sans compte Stripe, aussi en CI) : `server/test/payment.test.ts` (faux client Stripe, webhooks signés avec un secret de test), `e2e/paiement.spec.ts` (confirmation en direct à la réception du webhook) et `e2e/parcours-achat.spec.ts` (parcours complet catalogue → panier → paiement → confirmation, issue #13). Ce dernier tourne sur le second site E2E (port 3101), branché à un faux Stripe local (`e2e/fake-stripe.ts`, variable `STRIPE_API_URL`, tests uniquement) : il imite l'API Checkout, affiche une page « Paiement de test » et envoie le webhook signé après « Payer ».
