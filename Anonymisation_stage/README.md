# Étude d’outils IA pour cabinet de psychologie
> Rapport de recherche : résumé, anonymisation & transcription.  
> Conformité RGPD / LPD, souveraineté des données, coût minimal.

## 📦 Livrables du dépôt
- `/cahier_des_charges` : cahier des charges, tableau comparatif, notes juridiques.  
- `Anonymiseur_py.zip/ : scripts Python Anonymiseur de texte Avec (GLiNER 2).

## 🔍 Résumé des conclusions
| Fonctionnalité    | Solution retenue                     | Pourquoi                                                                           |
| ----------------- | ------------------------------------ | ---------------------------------------------------------------------------------- |
| **Résumé texte**  | **Euria (Infomaniak)**               | Stockage en Suisse, aucune réutilisation des données, modèle open‑source, gratuit. |
| **Anonymisation** | **Script Python + GLiNER 2** (local) | 100 % hors‑ligne, réglage fin des entités, très bonne précision, gratuit.          |
| **Transcription** | **Vibe** (local Whisper)             | Rapide avec GPU, aucune fuite de données, interface drag‑and‑drop.                 |

## ⚖️ Contraintes juridiques respectées
- **RGPD / LPD** : aucune donnée identifiable n’est transférée hors UE/CH.  
- **Chiffrement** : les solutions hébergées (Euria, Lumo) offrent chiffrement au repos et en transit.  
- **Aucun entraînement supplémentaire** : les fournisseurs (Euria, GLiNER 2, Vibe) ne réutilisent pas les textes soumis.

## 🚀 Quick start (prototype)

1. Ouvrir le fichier `Anonymiseur_py.zip` Extraire, ce dernier.
	
2. Se rendre à la suite sur le dossier `Anonymiseur_py` ouvrir ce dernier 
	
3. Ouvrir le fichier `WPy64-3.13.12.0` ( Ce dernier est une instance complète de Python figée avec l'indépendance nécessaire ). 
	
4. Pour Windows / Linux.
	1. Sur **Windows** double cliquez sur le fichier `run.bat`.
	2. Sur **Linux** double cliquer sur le fichier `run.sh`.
	
5. ( Conseils ) : Pour plus de confort créer un raccourci sur le Bureau.