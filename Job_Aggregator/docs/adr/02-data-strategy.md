
# ADR 2 : Stratégie d'Ingestion et de Normalisation


### 1. Pourquoi (Context)

Nous avons besoin de récupérer des offres réelles depuis l'API **WeLoveDevs** (obligatoire). Les données brutes de l'API ne correspondent pas exactement à notre schéma de base de données MySQL et doivent être traitées pour alimenter nos graphiques (Data Feature).

### 2. Comment (Implementation)

* **Source** : Intégration de l'API WeLoveDevs avec respect du **Rate Limit** (1 requête/seconde).

- **Trigger** : Utilisation d'un **On-demand trigger** situé dans l'interface Admin (`admin.html`). Cela permet de mettre à jour les offres manuellement sans surcharger l'API.

- **Fonctionnement technique du trigger** : Le bouton envoie une requête GET vers la route backend `db_restore` et la route complete c'est http://localhost:3000/admin/db_restore

    * Une fois les données récupérées, le script de normalisation s'exécute.

- **Normalisation  des données** :

![[Pasted image 20260513120830.png]]


	- Dates : Conversion des dates reçues en format anglais **ISO** pour permettre le tri chronologique en SQL.

	- Tri SQL : Ce format permet d'effectuer des tris chronologiques (`ORDER BY created_at DESC`) directement en base de données de manière très performante.

	- Localisation : Extraction de la ville pour alimenter le graphique de 
	    répartition Géographique** visible sur le dashboard.

### 3. Compromis (Trade-offs)

 * **Alternative rejetée** : Nous avons refusé l'automatisation totale pour privilégier le contrôle manuel 1 fois par sec comme demandé par le sujet, évitant ainsi de bannir notre clé API durant la phase de test.
 
 * **Avantage** : Les données en base sont "propres", ce qui sécurise l'affichage frontend contre les injections.
