# Flowshopper | Contribuer

## Commits

Format [Conventional Commits](https://www.conventionalcommits.org/fr/) :

```
<type>(<portée>): <description> (#<issue>)
```

| Type | Usage |
|---|---|
| `feat` | Nouvelle fonctionnalité |
| `fix` | Correction de bug |
| `docs` | Documentation |
| `test` | Ajout ou modification de tests |
| `refactor` | Changement de code sans changer le comportement |
| `style` | Mise en forme, sans changement de logique |
| `perf` | Amélioration de performance |
| `chore` | Config, dépendances, structure |
| `ci` | GitHub Actions |

Portées : `web`, `backoffice`, `reco`, `contract`, `data`.

```
feat(web): add catalogue page (#3)
fix(web): verify Stripe webhook signature (#16)
docs(contract): add recommendation API section (#2)
test(reco): add allergen filter tests (#23)
ci: block merge when coverage drops below 60% (#5)
```

Description en anglais, à l'impératif, sans majuscule ni point final.

## Branches

```
<type>/<issue>-<description-courte>
```

`feat/3-catalogue`, `fix/16-webhook-signature`, `docs/2-contrat`

## Pull requests

- Une PR par issue, `Closes #<issue>` dans la description (`Refs #<issue>` si l'issue n'est pas terminée)
- Relecteurs : ceux de la ligne **Review** de l'issue
- Pas de merge sans review ni CI verte
- Un changement du contrat passe par une issue `contrat` et une entrée dans `DECISIONS.md`

## Dates

Dans la documentation, les dates sont au format `jj/mm/aaaa` (ex. `18/11/2026`).
