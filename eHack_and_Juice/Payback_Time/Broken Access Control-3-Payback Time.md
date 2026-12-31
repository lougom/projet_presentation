# Payback Time  
*(Broken Access Control / Business Logic – Niveau 3)*

---

## 1. Objectif du challenge

L’objectif du défi *Payback Time* est de détourner la logique de paiement afin de **gagner de l’argent au lieu d’en dépenser**, en exploitant une faille de validation côté serveur lors du calcul du montant total d’une commande.

---

## 2. Approche initiale

Au début du challenge, l’hypothèse était qu’une requête POST envoyée au serveur devait contenir un champ représentant le **montant débité** (prix, total, amount).

Pour vérifier cela, les actions suivantes ont été effectuées :

- Ajout d’un produit au panier
- Accès au panier
- Lancement du processus de paiement (Checkout)


![[Pasted image 20251212123619.png]]

![[Pasted image 20251212123650.png]]

---
## 3. Analyse du checkout

Lors du passage au checkout, plusieurs requêtes ont été interceptées avec Burp Suite :

- Sélection de l’adresse
- Sélection de la carte bancaire
- Validation intermédiaire de la commande

Le JSON envoyé lors du checkout ne contenait **aucun champ lié au prix ou au montant total**, ce qui indique que :

- Le prix est calculé côté serveur
- Le débit réel ne se fait pas à cette étape



![[Pasted image 20251212123916.png]]

---

## 4. Remontée du workflow de paiement

En constatant l’absence de logique financière dans les requêtes finales, l’analyse a été faite En remontant, étape par étape :

- Paiement
- Sélection de la carte (GET uniquement)
- Sélection de l’adresse
- Gestion du panier
Les requêtes liées à la création de cartes (`POST /api/Cards`) ont également été testées, mais aucune ne manipulait le solde ou l’argent.


![[Pasted image 20251212142832.png]]

Conclusion intermédiaire :  
L’argent n’est pas manipulé lors du paiement, mais **avant**, au niveau du panier.

---

## 5. Hypothèse sur la logique métier

Deux observations importantes ont été faites :

- Il est impossible d’ajouter plus de 5 articles positifs au panier
- Le total du panier est calculé en fonction de la quantité

L’idée suivante a alors émergé :

> Si une quantité positive enlève de l’argent,  
> une quantité négative pourrait en ajouter.

Rien ne semblait empêcher une valeur négative côté serveur.

---

## 6. Test d’une quantité négative

Une requête POST vers l’API du panier a été modifiée comme suit :

```json
{
  "ProductId": 3,
  "BasketId": "6",
  "quantity": -10000
}
```

Cette requête a été envoyée via **Burp Repeater**.

![[Pasted image 20251212143237.png]]

---

## 7. Résultat observé

Après l’envoi de cette requête :

- Le panier a été modifié
- La quantité affichée est devenue négative
- Le total du panier est devenu **négatif**

Exemple observé :

- Produit : Green Smoothie
- Quantité : -10000
- Prix unitaire : 1.99
- Total : -19900

![[Pasted image 20251212143430.png]]

---

## 8. Validation du challenge

Une fois le panier avec un total négatif :

- La commande a été validée normalement via le bouton *Checkout*
- Le système a accepté la commande
- Le défi *Payback Time* a été validé

Cela prouve que la logique serveur accepte un montant négatif et le traite comme valide.

![[Pasted image 20251218180211.png]]
![[Pasted image 20251218180159.png]]

---

## 9. Vulnérabilité exploitée

- Type : Business Logic Flaw / Broken Access Control
- Problème principal :
  - Aucune validation côté serveur sur la valeur de `quantity`
  - Les quantités négatives sont acceptées
  - Le total négatif est traité comme une transaction valide

Il s’agit d’une **faille métier**, et non d’un problème d’authentification.

---

## 10. Impacts potentiels

- Crédit illimité du wallet
- Fraude financière
- Perte directe d’argent pour la plateforme
- Exploitation automatisable
- Impact critique sur un site e-commerce réel

---

## 11. Mitigations recommandées

### Correctifs techniques

- Interdire toute valeur négative pour `quantity`
- Valider strictement les entrées côté serveur
- Forcer des bornes logiques (min = 1, max raisonnable)
- Recalculer et vérifier le total avant validation de commande
- Refuser toute commande avec un total négatif

### Bonnes pratiques

- Tests de logique métier automatisés
- Revue de sécurité des endpoints financiers
- Respect des recommandations OWASP pour les failles de logique

---

## 12. Outils utilisés

- Navigateur web (Chrome)
- Burp Suite Community Edition
  - Proxy
  - Repeater

---

## 13. Évidence



- Capture de la requête POST avec `quantity` négative
![[Pasted image 20251212143237.png]]

- Capture du panier avec total négatif
![[Pasted image 20251212143430.png]]

- Capture de la validation du challenge (flag)

![[Pasted image 20251218180159.png]]