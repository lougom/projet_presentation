# Fiche de défense : partie IA (Flowshopper)

Chaque réponse renvoie à un fichier et une ligne. Les numéros ont été vérifiés le 09/12/2026. Si le code change, relance `grep -n` sur le mot-clé cité.

Chemins : `src/` = `reco/flowshopper_IA/src/`, `scripts/` = `reco/flowshopper_IA/scripts/`. Racine = `CONTRACT.md` et `web/` à la racine du monorepo.

## 1. Vue d'ensemble

**Q : Que fait le module IA ?**
R : Il propose des produits à chaque villageois, via six modèles : `popular`, `habitual`, `buy_again`, `similar`, `hybrid` (« Recommandé pour vous ») et `cold_start`.
Réf : `src/api/api.py`, routes lignes 108 à 200.

**Q : Quelles routes exposent ces modèles ?**
R : `/reco/popular` (108), `/reco/usual` (116), `/reco/buy-again` (124), `/reco/similar` (132), `/reco/for-you` (146), `/reco/cold-start` (159), `POST /reco/search-reorder` (167), `POST /events` (183), `PUT /villagers/{id}` (188), `DELETE /villagers/{id}/profile` (194), `DELETE /villagers/{id}` (200), `PUT /products/{id}/availability` (206).

## 2. Découpage temporel (anti-triche)

**Q : Comment on coupe les données ?**
R : `fin` = dernière date de commande + 1 jour ; `debut_test` = `fin` − 21 jours. Avant `debut_test` : entraînement. Après : évaluation.
Réf : `scripts/evaluer_modeles.py`, lignes 296 et 297 (`main`), constante `FENETRE = 21` dans `src/models/buy_again.py`, ligne 23.

**Q : Pourquoi le « + 1 jour » ?**
R : La comparaison est stricte (`< fin`). Sans le +1, les commandes du dernier jour seraient exclues.
Réf : `scripts/evaluer_modeles.py`, ligne 296.

**Q : Pourquoi couper par date et pas au hasard ?**
R : Un mélange aléatoire laisse le modèle voir le futur (fuite de données). Les scores seraient trop optimistes. Le sujet le cite comme piège pour `buy-again`.

**Q : Pourquoi une validation en plus du test ?**
R : La validation (21 jours avant le test) sert à régler : poids de l'hybride, algorithme, seuil. Le test sert à juger une seule fois.
Réf : `scripts/evaluer_modeles.py`, ligne 153 (`debut_validation`) pour l'hybride ; `src/models/buy_again.py`, lignes 44 à 46 (fenêtre de validation).

## 3. Le corrigé et la comparaison

**Q : Que renvoie `paniers_suivants` ?**
R : Pour chaque villageois, l'ensemble des produits de sa première commande dans `[debut, fin)`.
Réf : `scripts/evaluer_modeles.py`, lignes 52 à 56.
Appels : ligne 88 (`buy_again`), ligne 156 (hybride, validation), ligne 172 (hybride, test), ligne 239 (courbe cold start).

**Q : Pourquoi seulement la première commande ?**
R : `buy_again` prédit la prochaine commande. Prendre toute la période mélangerait des achats proches et lointains.

**Q : Que fait `top_k` ?**
R : Pour chaque villageois, garde les K premiers produits, triés par score décroissant. K = 10.
Réf : `scripts/evaluer_modeles.py`, lignes 43 (K) et 76 (`top_k`).

**Q : Que fait `mesurer` ?**
R : Compare la liste du modèle au corrigé. Calcule precision, rappel et NDCG par villageois, puis fait la moyenne.
Réf : `scripts/evaluer_modeles.py`, lignes 59 à 73. Precision ligne 64, rappel ligne 65, NDCG ligne 68.

## 4. Les métriques

**Q : Precision@10 ?**
R : Nombre de bons produits parmi les 10 premiers, divisé par K = 10. Une place vide compte comme un raté.
Réf : `scripts/evaluer_modeles.py`, ligne 64 : `precisions.append(sum(touches) / K)`.

**Q : Rappel@10 ?**
R : Nombre de bons produits trouvés, divisé par la taille du vrai panier.
Réf : ligne 65 : `rappels.append(sum(touches) / len(panier))`.

**Q : NDCG@10 ?**
R : *Normalized Discounted Cumulative Gain*. Un bon produit en haut compte plus qu'en bas. Chaque position est pondérée par 1 / log₂(rang + 1). Le score est divisé par le score idéal, entre 0 et 1.
Réf : `scripts/evaluer_modeles.py`, ligne 68 : `ndcgs.append(dcg / ideal)`.

**Q : Pourquoi un logarithme ?**
R : Formule standard de la recherche d'information (Järvelin et Kekäläinen, 2002). Elle réduit le poids du rang, mais doucement : 1, 0,63, 0,50 pour les rangs 1, 2, 3 ; environ 0,29 au rang 10.

**Q : Quelle différence entre `precision` et `Precision@10` ?**
R : `precision` (ligne 104) est calculée par couple villageois-produit, pour `buy_again`, avec `precision_score`. `Precision@10` (ligne 64) est calculée par liste, divisée par 10.

**Q : PR-AUC ?**
R : Aire sous la courbe précision-rappel. Adaptée aux classes déséquilibrées : peu de produits sont rachetés.
Réf : `src/models/buy_again.py`, ligne 236 ; `scripts/evaluer_modeles.py`, ligne 102.

**Q : Pourquoi K = 10 ?**
R : C'est le défaut de l'API : `reco/flowshopper_IA/CONTRAT.md`, ligne 24 (`k` de 1 à 50, défaut 10). Mais le site demande 3 ou 5 suggestions, 5 par défaut : racine `CONTRACT.md`, lignes 80 et 319. Le site en demande au plus 20 (ligne 216). L'évaluation ne reflète donc pas exactement ce que voit le villageois.

## 5. Buy again

**Q : Quel est le principe ?**
R : Pour chaque couple villageois-produit déjà acheté, le modèle donne une probabilité de rachat à la prochaine commande. Il trie par probabilité et ne garde que ce qui dépasse le seuil.
Réf : `src/models/buy_again.py`, ligne 223 (`predict_proba`) et ligne 243 (`recommend`). Le tri par probabilité est aussi décrit dans `DECISIONS.md` (entrée du 06/12/2026).

**Q : Quels algorithmes sont comparés ?**
R : Régression logistique et gradient boosting, entraînés sur les mêmes données ; la baseline de fréquence sert de référence.
Réf : `src/models/buy_again.py`, lignes 168 à 176 (`nouveaux_candidats`) ; `RESULTATS_MODELES.md`, section « Buy it again ».

**Q : Résultats ?**
R : PR-AUC de 0,840 (gradient boosting), 0,768 (régression logistique), 0,713 (baseline). NDCG@10 du gradient boosting : 0,827.
Réf : `RESULTATS_MODELES.md`, section « Buy it again » (chiffres recopiés à la main, à relancer avant la soutenance).

**Q : Comment on choisit le modèle ?**
R : Sur la PR-AUC en validation, jamais sur le test. Pas de réentraînement ensuite.
Réf : `src/models/buy_again.py`, ligne 241 : `self.choisi = max(self.pr_auc_validation, key=self.pr_auc_validation.get)`. Affichage : `scripts/evaluer_modeles.py`, ligne 113.

**Q : Comment on choisit le seuil ?**
R : Par le F-bêta avec bêta = 0,5, sur la validation : la précision compte plus que le rappel. Sous le seuil, rien n'est proposé.
Réf : `src/models/buy_again.py`, ligne 27 (`BETA = 0.5`), ligne 237 (`choisir_seuil`).

**Q : Que se passe-t-il sans candidat utilisable ?**
R : Repli sur la fréquence d'achat (`part_commandes`).
Réf : `src/models/buy_again.py`, lignes 220 et 221.

**Q : Quelles variables ?**
R : 14 variables : villageois (nb_commandes, taille_panier, delai_commandes), produit (popularite, taux_reachat), relation (nb_achats, part_commandes, part_recente, jours_depuis, commandes_depuis, delai_moyen, irregularite, retard, quantite_moyenne).
Réf : `src/models/buy_again.py`, lignes 29 à 37 (`FEATURES`).

**Q : Régression logistique ?**
R : `make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))`. `StandardScaler` met les variables à la même échelle. La régression apprend un poids par variable, additionne, puis transforme le total en probabilité entre 0 et 1. Elle ne voit que des effets simples, pas les combinaisons.
Réf : `src/models/buy_again.py`, lignes 170 à 172 ; entraînement ligne 233.

**Q : Gradient boosting ?**
R : `HistGradientBoostingClassifier(learning_rate=0.05, max_iter=200, random_state=0)`. Une série de petits arbres, chacun corrige les erreurs des précédents. Il capte les combinaisons et les seuils.
Réf : `src/models/buy_again.py`, lignes 173 à 174 ; entraînement ligne 233.

**Q : Pourquoi le gradient boosting a-t-il gagné ?**
R : Meilleure PR-AUC en validation (ligne 241), et meilleure PR-AUC sur le test.

**Q : Baseline de fréquence ?**
R : Compte les dates d'achat par produit et par villageois. Très proche de `habitual`, mais sans la même logique de score.
Réf : `src/models/habitual.py`, lignes 25 (comptage) et 54 (tri).

## 6. Recommandé pour vous (hybride)

**Q : Quels avis sont mélangés ?**
R : Quatre, chacun ramené entre 0 et 1 : habitude, collaboratif, contenu, populaire.
Réf : `src/models/hybrid.py`, lignes 110 à 127 (`signaux`) ; normalisation lignes 30 à 33.

**Q : Quels poids ?**
R : Habitude 0,70, collaboratif 0,10, contenu 0,05, populaire 0,15.
Réf : `src/models/hybrid.py`, ligne 21 (`POIDS`).

**Q : D'où viennent ces poids ?**
R : `chercher_poids` teste toutes les combinaisons par pas de 0,05, somme égale à 1, sur la validation, et garde le meilleur NDCG. Elle donne 0 au collaboratif et au contenu (NDCG 0,816). Les 0,10 et 0,05 sont donc un choix volontaire, pour la découverte. Coût : environ 0,006 de NDCG (0,810 contre 0,816).
Réf : `scripts/evaluer_modeles.py`, lignes 136 à 149 (`chercher_poids`), ligne 159 (appel) ; `RESULTATS_MODELES.md`, ligne 40.

**Q : Habitude de l'hybride ?**
R : Comme `habitual`, mais pondérée par la récence : chaque commande vaut 0,9 fois la suivante (`OUBLI`). Puis ramenée entre 0 et 1.
Réf : `src/models/hybrid.py`, ligne 27 (`OUBLI`), lignes 65 à 89 (`fit`).

**Q : Collaboratif ?**
R : Similarité cosinus entre produits, sur le log des achats. Chaque produit ne garde que ses 30 voisins les plus proches.
Réf : `src/models/hybrid.py`, ligne 24 (`VOISINS = 30`), lignes 94 à 101.

**Q : Contenu ?**
R : Le score de `similar`, qui combine cinq critères : nom (0,35), description (0,20), rayon (0,20), nutrition (0,15), prix (0,10). Il ne regarde pas les achats.
Réf : `src/models/similar.py`, ligne 18 (`POIDS`), lignes 84 à 104 (`fit`).

**Q : Où est le filtre allergènes ?**
R : Dans `recommend`, avant `head(k)`, pour que la liste reste pleine après retrait.
Réf : `src/models/hybrid.py`, ligne 166 (filtre) puis ligne 174 (`head(k)`).

**Q : Pourquoi l'habitude pèse-t-elle le plus ?**
R : Dans une épicerie, on rachète surtout les mêmes produits. La recherche de poids le confirme.
Réf : `RESULTATS_MODELES.md`, ligne 40.

**Q : Résultats de l'hybride ?**
R : NDCG@10 de 0,810, contre 0,772 pour l'habitude seule. Couverture de 64 % du catalogue.
Réf : `RESULTATS_MODELES.md`, ligne 37 (ligne du tableau hybride).

## 7. Similar

**Q : Que renvoie `similar` ?**
R : Les produits les plus proches d'un produit donné, dans la même catégorie, sans le produit lui-même ni ses autres tailles.
Réf : `src/models/similar.py`, lignes 144 à 170 (`recommend`), filtre de catégorie lignes 160 à 162, dédoublonnage ligne 170.

**Q : Pourquoi `similar` n'utilise-t-il pas l'historique ?**
R : Il ne regarde que le catalogue. C'est une ressemblance entre produits, pas un comportement d'achat.
Réf : `src/models/similar.py`, lignes 1 à 5 (docstring).

## 8. Cold start

**Q : Que fait un villageois sans commande ?**
R : Il reçoit les produits populaires, avec ses catégories préférées et ses régimes respectés.
Réf : à compléter, `src/models/cold_start.py` non relu dans cette fiche.

**Q : Quand bascule-t-on vers l'hybride ?**
R : Dès la première commande. NDCG de 0,186 avec zéro commande, 0,633 avec une seule (chiffres à relire dans `RESULTATS_MODELES.md`, section cold start).

**Q : Comment on évalue le cold start ?**
R : On masque l'historique de villageois réels. Les villageois sont répartis en 5 groupes ; on garde N dernières commandes, avec N dans [0, 1, 2, 3, 5, 8, 12, 20, tout].
Réf : `scripts/evaluer_modeles.py`, lignes 46 (`HISTORIQUES`), 48 (`GROUPES`), 233 (`evaluer_courbe`).

## 9. Filtre allergènes

**Q : Règles ?**
R : Un allergène déclaré retire le produit. Un produit aux allergènes inconnus est retiré dès que le villageois a déclaré au moins un allergène. Si rien n'est déclaré, rien n'est retiré.
Réf : `src/filters.py`, lignes 135 à 144 (`est_a_risque`), 147 à 161 (`filters`), en particulier le cas « rien déclaré » lignes 156 et 157.

**Q : Point faible ?**
R : Le sujet dit qu'un allergène inconnu n'est jamais considéré comme sûr. Dans le cas « rien déclaré », le code ne retire rien. À assumer et noter dans `DECISIONS.md`, ce qui n'est pas encore fait.

**Q : Comment on prouve le filtre ?**
R : `tests/test_filters.py` : cinq tests sur des données fabriquées. Non encore commité.

## 10. Vie privée côté IA

**Q : Peut-on déduire une allergie ou une santé des achats ?**
R : Non. `CONTRACT.md` (racine), ligne 81 : « N'infère jamais de santé ni de handicap à partir des achats. » `web/PRIVACY.md`, ligne 34 : l'exemple du pain sans gluten.

**Q : Sans consentement ?**
R : Pas d'événements de suivi. Le villageois reçoit les suggestions populaires. Ses allergènes sont passés dans la requête, sans être stockés.
Réf : `CONTRACT.md` (racine), ligne 81 ; `web/ARCHITECTURE.md`, ligne 145.

**Q : Que fait l'effacement ?**
R : `DELETE /villagers/{id}` enregistre le villageois dans `effaces.json`. Il est ensuite traité comme un nouveau. Les modèles ne sont pas réentraînés, car les CSV ne changent pas.
Réf : `src/api/api.py`, ligne 200.

## 11. Limites à avouer

- Le script d'évaluation est monolithique : découpage, métriques et tracé dans un seul fichier.
- Le gain de l'hybride vient surtout de l'habitude. Le collaboratif pèse peu.
- Le commentaire de la grille dit « Buy It Again pas encore implémenté sur produits usuels ». À vérifier avant de le revendiquer.
- Les résultats de `RESULTATS_MODELES.md` sont recopiés à la main. Relancer `uv run python -m scripts.evaluer_modeles` avant la soutenance.
- Seuil, fenêtre de 21 jours et règle « rien déclaré » ne sont pas justifiés dans le code : ce sont des choix d'équipe à défendre.
