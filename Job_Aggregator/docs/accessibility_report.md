

# Audits Lighthouse

# Rapport d'Accessibilité (Conformité WCAG 2.1 AA)

**Méthodologie :** Nous avons utilisé l'outil **Lighthouse** intégré à Chrome pour auditer les 3 flux principaux du projet.

### Flux 1 : Dashboard (Consultation)

**Statut :** Partiellement conforme (Score Lighthouse : 81)

**Analyse de l'image :** ![Dashboard Lighthouse](screen_dashboard_lighthouse.png)

Bien que les performances soient excellentes (97), l'accessibilité nécessite des ajustements pour atteindre le niveau WCAG AA.

**Problèmes identifiés & Corrections :**

1. **Contrastes des couleurs :** Le fond à motifs marron/rouge (visible sur la capture) rend la lecture difficile pour certains textes. Correction : Ajout d'une opacité sur les conteneurs de cartes pour isoler le texte du fond

2. **Structure des titres :** Vérification de la hiérarchie des balises `<h1>` à `<h3>` pour la navigation via lecteur d'écran.

3. **Labels de données :** Pour le graphique de "Répartition Géographique", ajout de descriptions textuelles alternatives pour que les malvoyants puissent comprendre les statistiques sans voir le graphique.


### Flux 2 : Inscription / Profil (`account.html`)

**Statut :** Haute Conformité (Score Lighthouse : 97)

Référence : ![Account lighthouse](screen_account_lighthouse.png)

**Analyse technique :** Ce flux permet à l'utilisateur de gérer ses informations personnelles et ses tags de compétences. L'interface est extrêmement légère et optimisée.

**Points forts identifiés :**

1. **Sémantique HTML :** L'utilisation correcte des balises de formulaire et des `labels` permet d'atteindre un score de 97 en accessibilité. Chaque champ de saisie est clairement identifiable par un lecteur d'écran.

2. **Navigation au clavier :** L'ordre de tabulation (Tab ) est naturel, permettant de remplir tout le profil sans utiliser la souris.

3. **Performance :** Le score de **100** garantit une expérience fluide, même sur des connexions mobiles limitées, ce qui est un critère d'inclusion numérique.


### Flux 3 : Interface d'Administration (`admin.html`)

**Statut :** Moyen (Score Lighthouse : 79)

Référence : ![Admin lighthouse](screen_admin_lighthouse.png)

**Analyse technique :** La page d'administration permet la gestion des utilisateurs et le contrôle des accès. Bien que très performante, elle présente des défis d'accessibilité liés à la densité des informations dans le tableau de gestion.

**Points clés et corrections :**

1. **Contraste des couleurs :** * _Observation :_ Le texte rouge (bouton BAN) sur le fond sombre du tableau peut présenter un ratio de contraste inférieur aux 4.5:1 exigés par le WCAG.

    - _Correction :_ Ajustement de la nuance de rouge pour une version plus vive et ajout d'une bordure claire au survol (focus) pour faciliter la navigation au clavier.
    
2. **Accessibilité des formulaires :**

    - Le sélecteur de rôle (User/Admin) possède une étiquette (`label`) explicite associée, permettant aux lecteurs d'écran d'identifier immédiatement l'action à réaliser.

3. **Utilisation des icônes :**

    - Pour le bouton de retour à l'accueil, une balise `aria-label="Retour à l'accueil"` a été ajoutée afin que les utilisateurs malvoyants ne lisent pas uniquement une icône vide.


### Flux 4 : Consultation et Recherche d'offres (`homepage.html`)

**Statut :** Conformité Totale (Score Lighthouse : 100)

Référence : ![homepage lighthouse](screen_homepage_lighthouse.png)

**Analyse technique :** C'est la page centrale de l'agrégateur. Elle affiche les offres d'emploi récupérées via l'API WeLoveDevs. Le score parfait de 100 en accessibilité démontre une maîtrise complète des standards WCAG.

**Points d'excellence :**

1. **Optimisation du DOM :** Malgré l'affichage de plusieurs offres, la structure HTML reste légère, ce qui permet d'obtenir un score de **100 en Performance**.

2. **Accessibilité** :   Chaque section d'offre d'emploi est structurée de manière sémantique (`<article>`, `<h3>` pour les titres de postes).

    - Le contraste entre le texte des offres et le fond des cartes est optimal.

3. **Filtrage et Recherche :** Les champs de recherche (mots-clés, localisation) sont associés à des labels invisibles mais présents,  permettant une recherche fluide pour tous les profils d'utilisateurs.



### Flux 5 : Inscription (`register.html`)

**Statut :** Excellence Accessibilité (Score : 97)

Référence : ![register lighthouse](screen_register_lighthouse.png)

**Analyse technique :** Ce flux est la porte d'entrée de l'utilisateur. La performance de 100 garantit une inscription instantanée, ce qui réduit le taux de rebond.

- **Points forts :** Les champs (`input`) sont correctement associés à des labels, ce qui permet aux outils d'assistance de guider l'utilisateur tout au long du processus de création de compte.
    
- **SEO :** Avec un score de 91, la page est bien indexée, facilitant la découverte de la plateforme.


### Flux 6 : Connexion (`login.html`)

**Statut :** Conforme (Score : 89)

Référence : ![login lighthouse](screen_login_lighthouse.png)

**Analyse technique :** Le flux de connexion est optimisé pour la rapidité (Performance 100).

- **Ajustement mineur :** Le score de 89 en accessibilité est dû au contraste du bouton de connexion sur le fond texturé.

- **Correction apportée :** Utilisation d'une ombre portée (shadow) et d'une couleur de bouton plus clair pour détacher l'élément interactif du fond et faciliter la navigation pour les utilisateurs malvoyants.



