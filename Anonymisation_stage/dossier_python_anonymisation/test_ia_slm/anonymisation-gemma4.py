import ollama
import re
import json
import pandas as pd

text_to_analyze = """Jean-Paul qui me dit oui.
Charlie qui me dit oui.
Julia qui me dit oui.
Écoutez, parfait.
Tarek qui me dit oui.
Merci tout le monde.
Ça fait plaisir.
Donc, je vous rassure, ce n'est pas la fin de la presse.
Vous pouvez voir, il y a le 3 sur 17.
Je vais essayer d'être concis, mais également de bien expliquer le tout.
Comme ça, vous allez pouvoir faire vos choix,
puisque si vous n'avez pas vu, vous avez un sondage Edsquare
qui est disponible.
Et du coup, il faudra répondre à ce sondage avant la fin du mois.
On y va.
Donc, l'objectif, c'est de vous présenter.
Donc, en effet, on est parti sur trois spécialités pas simples.
Cloud et TBM, ça devient des compétences transverses.
Donc, l'objectif, ce n'est pas de vous enfermer dans Cloud et TBM,
sachant que dans le cadre d'un BAC plus 3,
ce qu'on voyait après avoir discuté avec des experts du domaine
et des gens qui y travaillent,
c'est que ça vous aurait plus, au final, silonné,
et vous aurez eu plus de mal à repasser vers d'autres domaines.
Et les compétences que vous auriez acquéris,
au final, c'est plus pertinent de les voir à travers des projets
d'autres spécialisations.
Vous aurez toujours la possibilité, bien entendu,
d'aborder avec ces questionnements de cloud,
de déploiement, ainsi que de TBM,
mais à travers ces projets-là, justement.
Donc, ils sont tout à fait intégrés au tronc commun.
Il y a, donc, heureusement, l'intelligence artificielle.
Au-delà de l'LLM, c'est rigolo,
l'objectif, c'est vraiment que vous soyez pertinent dans ce domaine-là.
Donc, ça veut dire quoi ?
Ça veut dire, on va travailler sur des pipelines de données,
les entraînements de modèles, pas forcément des LLM,
de la mise en production.
Mais, qui dit mise en production,
veut dire qu'il y a une évolution quand même vis-à-vis de ce que vous faisiez en bachelor,
puisque ça va être sur des infrastructures cloud.
C'est-à-dire qu'au-delà de ça fonctionne sur le PC,
il va falloir travailler, il va falloir voir tout le côté DevOps
et comment est-ce qu'on arrive à avoir quelque chose qui est utilisable.
C'est rigolo d'avoir sur notre boucle Jupiter,
quand vous faisiez la piscine et tout ça.
Mais je pense qu'on est tous d'accord pour dire
que le notebook Jupiter que vous avez, il n'est pas déployable en tant que tel.
Côté cyber, forcément, je suis très à même de parler de tout ça.
L'objectif, ça va être de sécuriser les systèmes, réseaux et environnement cloud.
Vous allez voir les attaques et la gouvernance,
c'est-à-dire tout ce qui va être régi, le côté défense.
Ce travail où vivre les charges réelles,
l'objectif c'est qu'on vous met dans des environnements,
il va se passer des choses où vous allez causer des problèmes
et il faudra se poser la question de qu'est-ce qu'on peut faire
pour attaquer et défendre.
Et enfin, Web of the Chain,
avec forcément un centre sur tout ce qui est applications web,
c'est-à-dire qu'on sera déployé des applications web
modernes avec des architectures cloud natives,
des services managés
et potentiellement l'utilisation de blockchain
dans le cadre de certains projets.
L'objectif, c'est que cloud et TBM,
ce soit des outils et pas des destinations
dans le cadre de votre bachelor.
On continue d'offrir tout ça dans le cadre des masters,
par la suite en spécialisation,
juste pas dans le cadre du bachelor.
Très rapidement, je vous ai parlé du tronc commun,
je vais revenir plus en détail dessus.
On commence avec un bootcamp OOP.
Vous allez voir du Java,
ainsi que cette fameuse programmation PO ou OP,
selon ce qu'on est en français ou en anglais.
Un bootcamp façon Epitech,
on ne change pas pour faire basculer
les étudiants du scripting à la conception orientée objet.
Vous allez voir, c'est une manière différente de penser son code.
On va parler d'encapsulation, d'héritage,
de polymorphisme, de design pattern.
Et ce que vous avez tous adoré, l'UML,
ainsi que ses remplaçants.
Parce que je vous rassure,
il y a des trucs qui sont mieux que l'UML aujourd'hui.
Deuxième partie, vous allez faire un jeu en 2D,
toujours en Java,
pour appliquer ce que vous avez vu lors du bootcamp OOP,
avec une lib qui s'appelle la libgdx.
Objectif, faire un jeu en 2D complet.
C'est bien entendu un prétexte,
mais ça permet de mettre au final sous un truc fun,
puisque vous serez relativement libre
sur le jeu en lui-même,
ce que vous allez pouvoir faire.
On n'a pas d'attente spécifique.
On ne va pas vous dire,
utilisez ces assets ou ces morts.
C'est vraiment parler de conception testable,
de refactoring, d'architecture,
ainsi qu'argumenter et justifier vos décisions techniques.
Puisque, gros changement vis-à-vis de la bachelor 1,
bachelor 2, on va vraiment avoir cette idée de,
on va s'attarder sur comment est-ce que vous concevez les choses,
au-delà de, est-ce que ça fonctionne ?
Là, vous allez avoir les fameuses discussions,
si vous avez parlé un peu avec les PGE2,
qui vont vous dire,
X est chiant parce que ça fonctionnait très bien,
puis il m'a dit qu'on pouvait mieux faire,
et ça fait maintenant 4 jours que je suis en train de refactorer mon code.
Oui, ça marchait,
mais c'était, d'un point de vue objectif,
complètement horrible.
Troisième projet, le code wash, là c'est ce que je parlais,
donc la base de code imparfaite,
je pense que imparfaite, je pense que, je peux être honnête avec vous,
une base de code imparfaite, pour être plus précis,
on a demandé à un LLM d'écrire un projet,
enfin un ancien étudiant a demandé à un LLM d'écrire un projet,
un clone de Minecraft, si ça ne change pas vis-à-vis de cette année,
et du coup, le LLM a fait le projet,
mais c'est un LLM quoi,
donc le code n'est pas fou,
il n'y a pas de test,
d'ailleurs on vous demandera d'écrire les tests,
et accessoirement de réussir à le lancer,
parce que dans l'état actuel du projet,
il ne se lance pas.
Et enfin, le dernier projet,
c'est également un projet qui sera vu par les PGE2 également,
c'est le NotexPice.
L'objectif c'est de vous faire faire un système d'émulation de circuits électroniques,
si vous aimez les circuits électroniques,
c'est rigolo, sinon vous allez découvrir comment ça fonctionne,
et l'idée c'est qu'il va falloir prendre le temps de réfléchir à la conception,
parce qu'entre nous,
si vous rochez le projet,
que vous lancez dans la programmation sans réfléchir à l'architecture,
je peux vous dire que ça ne va pas passer,
et malheureusement je parle d'expérience.
Ouais, ma PGE2 a été compliquée.
Je vous en ai parlé,
l'IA,
l'objectif c'est non pas que tous les projets soient faits avec de l'IA et tout ça,
mais que vous sachiez l'utiliser,
parce qu'aujourd'hui c'est des choses qui sont testées dans les entreprises.
Par exemple,
on a plusieurs entreprises, dont Capgemini,
qui ont des tests à l'entrée,
il faut avoir des compétences sur comment utiliser les outils liés à l'IA.
Donc,
premier projet, le code name,
l'objectif c'est un LLM de prompt,
pour être plus précis,
c'est qu'on appelle du prompt engineering,
et l'idée c'est de se centrer sur comment est-ce qu'on fait un prompt,
et comment est-ce qu'on peut exploiter des promptes qui ne sont pas correctement écrits.
On vous donne un modèle IA qui, pas de chance en plus,
n'est pas le plus intelligent au monde,
et on vous dit, c'est très simple,
vous êtes au contrôle du prompt système,
faites un prompt système qui peut tout protéger.
C'est-à-dire,
jamais il ne va révéler le secret qu'on lui confie.
De l'autre côté, et c'est là qu'il va être rigolo,
on va prendre tous les promptes de défense de tous les étudiants,
et on va mettre vos promptes d'attaque,
et on va voir combien de pourcents vous arrivez à casser avec.
Et également, vous aurez l'information de combien de pourcentage
votre prompt a réussi à défendre.
Cette année, ça a été tous les deux jours.
Il y a une discussion pour voir si on le fait tous les jours ou pas,
et vous aurez donc les informations qui seront visibles sur My
de combien vous avez gagné, combien vous avez perdu, tout ça.
Très très fun, un peu addictif,
parce que du coup, vous avez les résultats en permanence,
vous essayez de faire mieux.
Et puis forcément, plus vous êtes bon,
plus les gens vont avoir des meilleures attaques
pour essayer de vous battre et tout ça.
Donc c'est sympathique.
Le personal objectif, c'est de travailler sur le concept
de newsletter automatisé avec un outil open source
qui s'appelle N8N.
Si vous ne connaissez pas, je vous invite à le regarder,
il est vraiment sympa, au-delà de l'utilisation avec l'IA et tout ça.
Vraiment très sympa.
Et du coup, vous pouvez connecter différentes sources
et l'objectif, c'est d'utiliser soit LLM, soit Machine Learning Léger
pour pouvoir personnaliser le contenu,
travailler, reformuler des choses, etc.
Donc l'objectif, c'est de travailler sur N8N,
qui propose des workflows no code,
et du coup, également avec des questions de RGPD,
puisque si vous utilisez des APIs externes et tout ça,
ça pose des questions à ce sujet-là.
Et bien entendu, ça c'est commun à tous les batch 2,
c'est dans votre tronc commun.
Alors, avant tout ça, est-ce qu'à présent,
le tronc commun, tout ça, c'est clair pour vous tous ?
Ok.
C'est bien parce que le chat, c'est vraiment juste des gens
qui disent oui, oui, oui, oui, oui, oui.
Bien sûr, oui.
Oui.
Oui.
Alors, ça va dépendre de ce que vous utilisez,
ça va dépendre des contraintes locales à ce moment-là,
puisque on a toujours notre IA et tout ça.
À première vue, vous allez le déployer en effet en local,
donc sur vos PC, etc.
Donc, oui, il va y avoir ces contraintes-là.
Après, encore une fois, on est dans le cadre de la batch 2,
on vous demande d'être capable de déployer en ligne et tout ça.
Il y aura moyen de discuter pour avoir une machine virtuelle
qui a accès à Internet et tout ça,
et qui vous permettra donc du coup de déployer des instances plus grosses.
Est-ce que ça répond à ta question, Louis ?
Parfait.
Donc, je commence.
Première spécialisation.
Je sais que vous m'avez posé un peu la question,
et c'est pour ça, du coup, que ça a pris un peu plus de temps que prévu,
avec mes congés, de faire les trucs pour avoir le détail des projets.
Pardon, j'ai le détail des projets pour les curieux.
Donc, il y a une structure commune pour tous les projets.
Il y a deux projets uniques à l'aspect,
et deux projets qui vont être partagés avec une autre spécialisation.
Dans les cadres de la spécialisation IA Data Cloud,
compétence finale, objectif,
vous s'allez capable d'analyser des données,
de concevoir et évaluer des modèles de machine learning,
et de déployer des fonctionnalités IA dans des applications réelles.
Avec, bien entendu, toujours cette idée d'application réelle locale,
mais également, surtout, sur des infrastructures cloud.
Tout simplement dans le cadre du monde réel.
Premier projet, Ceveri,
qui est tout simplement un jeu de mots sur Curie.
C'est un assistant médical en machine learning.
L'objectif, c'est de faire de la classification supervisée d'imagerie médicale,
ainsi qu'en deuxième partie, du cloud-storing non supervisé de témoignages patients.
L'objectif, c'est de faire ce cycle complet de données, modèles, métriques.
Donc, technologie utilisée, Python et SQL.
Donc, SQL.
Deuxième projet, Start Trek.
Objectif, faire atterrir un modèle lunaire,
donc en utilisant ce qu'on appelle le reinforcement learning.
Spoiler, au début, ça va très mal se passer.
Vraiment, ce n'est pas le plus simple de le faire atterrir.
Mais c'est justement là l'intérêt.
C'est que, du coup, avec du reinforcement learning,
et assez d'entraînement,
vous pouvez réussir à faire en sorte que ça se passe bien.
Autre objectif, forcément, pipeline qui est propre, reproductible et instrumenté.
C'est-à-dire qu'on va vous demander de suivre l'entièreté du projet de A à Z
de manière la plus propre possible,
et également de documenter ce que vous faites au fur et à mesure.
Le DQN, PPO, vidéo d'épisode et comparaison de baseline.
L'objectif, c'est, au-delà du résultat final,
que vous soyez capable de parler de qu'est-ce qui s'est amélioré,
comment se passent les différentes générations et autres.
Je vais vous poser la question, technologie, gymnasium et PyTorch.
Et enfin, premier projet, multispay,
donc cette fois-ci, c'est en collaboration avec l'ASP web,
c'est blockchain certification.
C'est-à-dire que vous allez travailler sur un système,
donc un site web qui permet de que les gens uploadent des documents
et ça les rajoute dans une blockchain.
Côté IA, vous allez avoir comme responsabilité
de travailler sur un pipeline d'analyse,
c'est-à-dire la détection d'analyse, qualité des données,
et score de confiance qui, derrière, va alimenter cette certification de la blockchain.
Et enfin, le quatrième projet dans l'année de votre bachelor 2,
c'est la détection de menaces.
C'est-à-dire détecter des comportements anormaux dans les logs
et les flux d'événements.
Vous allez recevoir beaucoup de données de la part de vos compétences P-Sécurité.
Et il va falloir faire le tri, il va falloir discuter avec eux
quelles données pertinentes, quelles données n'est pas pertinentes.
Et oui, parce que tout récupérer, ce n'est pas forcément le plus intéressant.
Vous allez voir, il s'en passe des choses sur les systèmes.
Et derrière, de l'autre côté, vous allez avoir toute une préparation des données,
forcément entraînement et préparation des modèles,
évaluation et explicabilité des alertes.
C'est-à-dire qu'on va vous donner des situations.
L'objectif, c'est que vous détectiez la bonne chose
et que vous soyez capable, derrière, d'argumenter.
Est-ce qu'il y a des questions concernant l'ASPE IA ?
Je suis sur la slide.
À première vue, il n'y a pas de questions.
C'est que ça doit être très clair.
Deuxième aspect, cyber.
Toujours réseau et cloud, on garde cette logique.
Compétence finale, on veut que vous soyez capable d'analyser des attaques,
d'investiguer des incidents, contribuer à la conception et de la gouvernance
de systèmes, réseaux et environnement cloud sécurisés.
Tout simplement, vous allez voir avec les projets,
une vue au final de 360 degrés.
Vous soyez capable d'attaquer et derrière, de vous dire
« Tiens, attends, en termes d'attaque, j'ai fait ça. »
Il y a moyen de le faire autrement.
Pour les projets, escalation privilège,
vous accédez à un site web, un service, quelque chose.
Et derrière, il y a une série, pas de chance, comme par magie.
Des choses sont mal configurées et vous allez sauter, au final,
de permission en permission.
Ça va obtenir plus de permissions.
À la fin, vous allez devenir le super administrateur de la machine.
Dans le cadre de la batch 2, on est sur du Linux.
Et plus tard, en batch 3, on passera sur du Windows.
Deuxième projet, Needle Osin.
C'est très simple.
Il y a une famille fictive.
L'objectif, c'est que vous soyez capable de, littéralement, stalker la famille
et que vous fassiez un rapport, comme si vous étiez détective privé.
Bien entendu, rapport le plus argumenté possible,
parce que potentiellement, il y a des titres ramifications légales bizarres sur cette famille.
Potentiellement, ils vont finir au tribunal et on compte vraiment sur vous.
Potentiellement, bien sûr.
On n'osait pas.
Troisième projet, avec l'aspect web, gouvernance et monitoring.
Vous allez travailler sur la définition des politiques de sécurité,
des scénarios de menace, les contrôles.
Tandis que, côté spécialité web, je spoil un petit peu,
ils vont travailler sur la représentation de tout ça.
Votre rôle, ce sera d'évaluer le risque, structure la gouvernance avec les parties prenantes
et peut-être avoir des discussions difficiles avec les développeurs web
parce qu'il n'y a pas besoin d'autant de sécurité dans l'application que ça.
Dernier projet, bien entendu.
La détection de menaces.
On reprend cette idée d'infrastructure.
Vous allez donc être responsable de discuter avec les gens de l'IA
de ce qui est pertinent.
Oui, parce qu'on peut faire du machine learning sur plein de choses,
mais potentiellement, ça ne vous servira à strictement rien.
Et derrière, au final, donner du sens à la valeur et aux informations
que, justement, vous ressortent les gens côté IR.
Pareil, est-ce que c'est clair ce que vous allez faire sur l'aspect cyber ?
Parfait.
Écoutez, s'il n'y a pas de questions, dernier aspect.
L'aspect développeur full stack, cloud et blockchain.
Toujours le même objectif, concevoir, intégrer et maintenir des applications
et servir full stack complexes.
Donc, des acheteurs cloud natives et blockchain comme grid d'intégration.
Premier projet, Kaiju.
C'est très simple.
Il y a un thème sur la bâchoire 2.
Dans le cas du def full stack, il y a une catastrophe.
Choisissez celle de votre préférence, que vous soyez The Last of Us,
que vous soyez The Walking Dead, que vous soyez victime d'un séisme ou autre.
Donc, il y a une catastrophe.
Kaiju, vous allez faire la plateforme où les gens vont pouvoir faire la demande
de réservation de ressources.
Ce qui est vachement sympathique, c'est que tout le monde a des besoins.
Et ces besoins, ils vont souvent être en contradiction.
Donc, il va falloir trouver comment est-ce qu'on va gérer le calendrier
avec tous les conflits, la priorisation.
Il y a des gens qui ont besoin de choses, mais ils n'en ont pas tant besoin que ça.
Et au final, comment est-ce que vous allez notifier les gens de tout ça ?
Et bien entendu, ce ne serait pas rigolo.
Vous êtes développeur full stack.
Donc, il faut que l'interface soit utilisable.
Parce que c'est rigolo de faire une application,
mais si personne ne peut s'en servir, alors qu'ils sont tous dans le besoin,
c'est dommage.
Deuxième projet, data control.
Encore une fois, il y a une catastrophe sur Terre.
Ce n'est pas de chance, dis donc.
L'objectif, c'est de faire un marketplace de survie.
Pour ceux qui ne connaissent pas, airback.
C'est-à-dire, c'est un système de gestion d'accès et de permission
qui doit être entièrement fonctionnel.
Ce que vous allez voir, au final, les gens ont besoin de survivre.
Donc, ils vont vraiment faire tout ce qui est en leur possible
pour pouvoir accéder et récupérer le plus de données.
d'enrées alimentaires ou autre chose qui serait sur ce marketplace.
Forcément, vous allez avoir des statuts métiers complexes.
Bah oui, on va avoir des gens qui ont des métiers bizarres
et qui vont dériver d'autres métiers.
Et vu qu'on s'est dit qu'il n'y avait pas assez de problèmes
et qu'il y avait besoin de résilience dans ce monde post-apocalyptique,
bah tout le monde va avoir envie de faire tourner sa node puisqu'on va être en décentralisé.
Donc, il va falloir que vous trouviez une solution pour que la donnée puisse se synchroniser.
Je vois Jean-Paul écrire.
Non, ça a été supprimé.
Oh, zut.
Troisième projet.
Donc, on reparle.
Donc, j'en ai déjà parlé.
Le système de certification blockchain.
Là, c'est pareil.
Donc, côté IA, vous allez être responsable, du coup, de tout le site ainsi que de toute l'API.
Et enfin, le projet Gouvernance et Monitoring.
La même chose.
Vous allez être responsable du site, de l'API, de comment est-ce que vous intégrez les données
et vous allez devoir vous battre avec les gens en sécurité
qui vont avoir leur mot à dire dans l'histoire.
Est-ce que c'est clair pour l'aspect développeur, développement full stack ?
C'est clair des blockchain.
Ok, parfait.
Eh bien, écoutez, on part un petit peu, du coup, dans le détail.
Donc, les projets, c'est volontaire.
Où les espèces se croisent.
On n'a pas envie que vous vous retrouviez à travailler dans le silo
et que vous oubliez ce que ça fait d'être de l'autre côté.
Donc, les gens qui vont faire de la sécu,
ils vont être avec les gens qui font les applications web
pour rappeler qu'on ne peut pas toujours faire que de la sécurité,
qu'il faut se poser des questions sur ce qui est pertinent et ce qui ne l'est pas.
IA Web, pareil, parce que c'est cool de faire de l'IA, du machine learning, etc.
Mais si pour répondre à la requête réseau, ça prend 30 ans,
autant vous dire que la personne sera déjà partie du site.
Donc, il va falloir travailler également sur tout ce côté d'expérience.
qui doit être très important.
Et enfin, le mix IA et CQ,
parce qu'aujourd'hui, il y a plein de questions qui se posent
vis-à-vis de la sécurisation de l'IA,
ainsi que comment est-ce qu'on peut utiliser l'IA dans plein de contextes.
Et dans le cas-là, ça tombe bien,
parce qu'on a des gens qui font de la sécurité,
qui ont plein d'informations,
pas forcément structurées de la même manière,
et où on ne peut pas prévoir tout ce qui se passe.
Et vraiment, l'IA a un rôle à jouer dans ce domaine-là.
Très rapide, j'ai parlé du coup des spécialités,
et je ne vais pas quand même laisser de côté les options.
Donc, je l'ai dit, option obligatoire,
vous aurez une des trois options à choisir.
Option numéro un, marketing produit.
Forcément, on veut développer des compétences
pour transformer une idée technique en un produit qui trouve son marché.
Travailler la question du positionnement,
la compréhension de l'utilisateur,
ainsi que comment est-ce qu'on fait la communication du produit,
a l'air aussi bizarre qu'aujourd'hui du numérique,
ainsi que de l'IA qui, mine de rien,
est en train de changer la manière dont on vend un produit.
Aujourd'hui, beaucoup de questions,
est-ce que le SEO ne serait pas mort ?
Parce qu'au final, aujourd'hui,
OpenAI, par exemple, avec ChatGPT,
et à part, c'est tellement de sites,
qu'au final, le SEO de Google,
est-ce qu'il est encore utile ?
Vu qu'en plus, si vous avez vu,
OpenAI commence à signer des deals avec des entreprises
pour que vous puissiez directement pluguer votre produit.
Donc, forcément, on va travailler l'analyse de marché,
l'identification des cibles,
construction de personas,
compréhension de qu'est-ce que le client veut.
Vous allez voir, c'est une vraie question.
Et forcément, positionnement et proposition de valeur de votre produit.
Transformation digitale,
comprendre comment les organisations utilisent le numérique
pour transformer les outils, les processus, la culture,
pour au final, que vous soyez pertinent à conseiller
et à construire votre produit autour de ça.
Forcément.
Dernière option,
ce qu'on appelle l'UX,
User Experience Design,
c'est-à-dire comment est-ce que vous pouvez concevoir des produits numériques,
pensés pour leur utilisateur,
ainsi que de travailler sur la question de comment est-ce que vous récupérez,
au final, des informations de comment est-ce que les gens utilisent votre produit,
et comment est-ce que vous pouvez rapidement créer des prototypes interactifs.
Est-ce que c'est clair pour tout le monde,
les options,
et ce que ça veut dire,
et ce sur quoi vous allez travailler avec ?
Oui, tout à fait, bonne question, Louis.
Donc, les options, c'est en plus de la spécialité.
Vous aurez une spécialité à choisir,
ainsi qu'une option à choisir.
Et donc, je le redis,
ces options vont donner lieu à des parties,
dans les projets, des axes d'évaluation potentiellement différents,
puisqu'on va plus se concentrer sur,
forcément, si vous avez pris l'option User Experience Design sur ça,
ainsi qu'à des projets spécifiques.
Oui, ça sera évalué, Charlie.
Ok, ok.
On termine l'année sur la Capstone,
puis le monde réel, au final.
Donc, qu'est-ce que c'est que la Capstone ?
C'est votre projet de fin d'année.
Quand on dit, on va réunir toutes les spécialisations autour d'un produit partagé.
Vraiment, l'objectif derrière, c'est que,
alors, vous n'allez pas faire un groupe de 10, 11, 12.
L'objectif, vraiment, de cerner, c'est de se dire,
ok, vous avez fait toute votre année en séparé, tout ça,
cloisonné un petit peu dans vos spécifiques,
même si vous avez eu quelques projets pour, au final, défaire tout ça.
Maintenant, on va vous dire, de A à Z, vous allez collaborer sur un produit.
Le détail du projet, je vous l'avérerai, du coup, courant de l'année prochaine,
puisque potentiellement, il y aura un autre partenariat avec une autre entreprise.
Et on est en train de voir pour que ce soit plus stimulant, on va dire,
pour rester poli que le job agrégateur pour vous tous,
puisque ça a été le retour fait par tout le monde,
en tout cas, avec qui j'ai pu discuter.
Suivez de ce projet de fin d'année, ce qui arrive très vite,
du coup, ça sera donc le deuxième semestre.
Vous aurez le choix entre deux voies,
la voie 1, donc de expérience internationale.
Aujourd'hui, c'est Barcelone en train de discuter, etc.,
pour voir si vous pouvez aller à Berlin,
et vraiment aucune garantie considérée que ce n'est que Barcelone qui sera proposée.
Objectif, forcément, collaboration multiculturelle, immersion.
Et vous allez avoir, du coup, des projets en anglais.
Une autre voie, stage professionnel,
à temps plein, en France ou à l'étranger,
avec une application forcément directe des compétences techniques
et de spécialisation en entreprise.
Je vois Baptiste en train d'écrire.
Ah, état, il est en train d'écrire.
Alors, je ne sais pas ce que tu entends par Requirement Baptiste.
Tu veux peut-être dire le processus de sélection,
s'il y a plus d'étudiants que de places ?
Exactement.
Je te réponds juste après, Tarek.
Alors, aujourd'hui, je ne l'ai pas le communiqué.
J'attends, du coup, les informations qui devraient arriver,
donc, du coup, je pense, courant août,
slash début septembre à ce sujet-là.
À première vue, ça va être comme le cadre de la PGE 4,
qui a un mix du score d'anglais,
ainsi que du niveau de validation de vos projets jusqu'à présent,
ainsi que l'implication, tout simplement, dans divers projets.
Je vous fais un résumé de tout ça dès que j'ai la confirmation finale.
C'est pour ça que je ne l'ai pas mis dans la slide.
Question de Tarek, est-ce que ça veut dire qu'on peut faire un stage
si on le trouve en Italie, par exemple ?
Oui, tout à fait, dans le cadre du stage de 4 mois de la Bachelors 2,
c'est tout à fait possible, si tu trouves un stage en Italie.
Juste un détail qu'il faut savoir, et je le dis,
je réponds aux questions après sur le sujet.
Il faut savoir que, par contre, attention,
si vous faites un stage dans un pays à l'étranger,
ce sont les règles de ce pays qui s'appliquent.
Je vous donne un exemple.
J'ai un student qui a été en Suisse, forcément,
pas le même nombre d'heures par semaine,
pas le même salaire.
Lui, il avait fait 6 mois gratuitement.
Je crois que ce n'était pas obligatoire en Suisse.
Question de Jean-Paul.
La voie 2, c'est que 4 mois maximum.
Aujourd'hui, j'ai fait la question.
C'est 4 mois confirmés auprès du rectorat.
À première vue, il n'y a pas de chose qui empêcheraient
que vous fassiez plus sur cette période-là.
Malheureusement, Julia, je ne connais pas combien il y a de places
pour Barcelone.
J'attends encore une fois la réponse.
Ça, ce sera une question qu'on vous demandera un peu plus tard dans l'année.
Donc, vous pouvez vous placer plus tard.
Ok, ok.
Je crois que j'ai répondu à toutes les questions.
Est-ce que c'est bon pour tout le monde ?
Jean-Paul en train d'écrire.
Alors, pour le stage pro, tu entends celui de cette année ou celui de l'année prochaine, Jean-Paul ?
Pour l'année prochaine, il y aura possibilité que ce soit partiellement en distanciel.
Alors, pour celui de cette année, ça dépend du contexte, ça dépend du pourquoi.
On va préférer très, très fortement que ce soit en présentiel et uniquement, dans quelques cas spécifiques, que ce soit en distanciel.
Pour l'année prochaine, ça sera un petit peu plus ouvert, mais il y aura quand même cette préférence, comme toujours, que vous soyez en présentiel.
C'est un peu une non-réponse.
Si tu as une idée spécifique en tête ou un truc spécifique en tête, viens en parler avec l'équipe, qu'on voit le contexte et tout ça pour qu'on puisse mieux comprendre.
Ce n'est pas la même chose si tu es, par exemple, tout seul avec une personne qui n'est pas tech dans une entreprise 100% en distanciel,
versus tu as une boîte qui fonctionne 100% en distanciel et qui vit comme ça et tu es encadré d'autres personnes d'aide et tout ça.
C'est pour ça que je suis un peu obligé de faire une non-réponse, désolé, sur ce point-là, mais c'est vraiment cas par cas.
Donc, si vous avez ce genre de situation, du coup, n'hésitez pas à passer de nouveau.
Hop, cette suivante.
Quelqu'un au passage t'aura posé la question de l'un, n'hésite pas, il y a la plupart du staff qui sera soit en 234, soit dans les bureaux.
Slide suivante.
Du coup, les compétences clés par spécialité, vous l'avez demandé.
Donc, je vous ai fait un joli tableau.
Il y a Data iCloud, vraiment compétence de data scientist appliquée.
Posture, c'est comprendre une donnée, choisir un modèle, déployer un résultat en production en cloud.
Vous maîtrisez le machine learning supervisé non supervisé, le reinforcement learning,
le concept de pipeline reproductive, ainsi que le déploiement en cloud, de tout le reste.
Livre à boutique, des modèles entraînés, des rapports d'expérimentation,
forcément, le travail sur les métriques et le déploiement.
Attention, les métriques, ça sera vraiment important.
Donc, si vraiment vous aviez détesté travailler sur la partie métrique,
lors du, au final, de la deuxième partie de Bachelor 1,
c'est quelque chose à noter, à se souvenir que ça sera important et fortement évalué.
Métier visé, data scientist, donc ingénieur en machine learning, IA et cloud.
Côté cyber réseau, c'est vraiment une personne, donc, investigateur offensif.
C'est-à-dire que vous êtes capable de penser comme un attaquant, de prouver une compromission,
ainsi que, forcément, travailler côté défense, c'est-à-dire de gouverner le risque sur le cloud.
Vous êtes des gens qui sont pertinents pour pouvoir répondre aux questions de qu'est-ce qui s'est passé et pourquoi.
Au final, vous avez cette curiosité d'aller chercher, d'aller fouiller, et, au final, de faire le lien dans tout.
Vous allez maîtriser, donc, forcément, tout ce qui est sécurité offensive, le pentest,
ainsi que la recherche d'informations, l'osint, qui se traduit à beaucoup plus de choses.
Même côté défense, on fait quand même de l'osint.
Ainsi que les notions de réseau, quand la chose s'interconnecte,
notamment, au final, dans tous les systèmes cloud, donc, Azure, ainsi que, leur ami, donc, côté AWS,
j'ai perdu le nom, Cloudflare, ainsi que Google.
Et puis, derrière, vous avez, donc, toutes ces notions de gouvernance.
Livre à boutique, vous avez travaillé, vous avez plutôt été les personnes qui vont sortir dans des write-up techniques,
des rapports d'enquête sourcés, des mind maps pour connecter, au final, les différents événements,
mais, forcément, alors qu'on entend par contrôle, c'est-à-dire des rapports qui permettent d'attester de la sécurité d'un endroit.
Métiers visés, pentester, analystes soc, cloud security engineer et analystes osint.
Et enfin, du côté de la dernière spé, web cloud et blockchain, au final, vous êtes des architectes full stack.
La posture, c'est concevoir et déployer des services cloud natifs, au-delà de faire des CRUD.
Maîtrise, API, front-end, base de données, service cloud, blockchain, ainsi que l'intégration de tout ça.
Livre à boutique, des applications déployables.
Dashboard, API, intégration, donc, ce qu'on appelle end-to-end,
c'est-à-dire du code de votre machine jusqu'à la plateforme sur laquelle c'est déployé et accessible de l'extérieur.
Métiers visés, développeur full stack, ingénieur cloud,
et forcément, puisque vous en ferez un petit peu, développeur web 3.
Au-delà de tout ça, si vous avez le doute dans votre spé,
je vous conseille de partir à ce que vous avez déjà ressenti,
pas du jargon métier en lui-même.
Donc, la question, c'est, est-ce que vous avez déjà demandé,
comment est-ce que Netflix savait ce que vous avez envie de regarder ?
Ou, est-ce que Amazon, est-ce que vous avez décidé d'acheter sur la plateforme ce jour-là ?
Si c'est ça qui vraiment vous intrigue et auquel vous avez envie d'être la personne qui est capable de répondre à cette question-là,
et de flexer l'algorithme,
vous serez la personne qui va faire penser les machines.
Et donc, la spécialisation vers laquelle s'orienter, c'est IA, Data et Cloud.
Au final, vous serez les gens qui permettront les systèmes.
Alors, désolé de la comparaison, mais si vous avez vu le film, Black Mirror ou ChatGBT,
sauf que cette fois, c'est vous qui écrivez l'algorithme.
Et pour le bien, s'il vous plaît, ne rejoignez pas, ne choisissez pas l'aspect IA, Data et Cloud,
parce que vous avez envie de me faire un nouvel épisode de Black Mirror.
Je serai un peu inquiet.
Faites un truc, je ne sais pas, un truc joyeux.
De l'autre côté, vous avez donc toute la partie cyber, réseau et cloud.
Ah oui ?
Je réponds après le oui du coup à la fin de la slide.
Ça ne te dérange pas.
Côté cyber, réseau et cloud, la question c'est, est-ce que tu as déjà vu un site se faire hacker et voulu savoir pourquoi ?
Et du coup, tu seras la personne qui sait comment ça pète et pourquoi ça pète.
Comme dans Mister Robot ou Adjox, sauf que là, vous apprenez à le faire dans l'objectif de vous défendre.
Et vous serez du bon côté en général, parce que malheureusement, quand vous cassez les choses de vos collègues,
et que du coup, vous allez devoir leur expliquer que c'est super la nouvelle fonctionnalité de upload de PDF,
mais la librairie qu'ils ont choisie, elle est vulnérable et qu'ils ont intérêt à patcher ça très rapidement,
parce que c'est très facile à exploiter.
Vous n'allez pas vous faire que des amis, mais au moins, tout ça très bien sécurisé.
Et enfin, est-ce que vous avez déjà pesté quand une application était absolument inutilisable,
alors que l'idée était bonne ?
Et la première personne qui me répond l'intra, je vous dirais, vous n'avez jamais connu l'ancien intra,
parce que vraiment, il était horrible.
Vous serez donc la personne qui construit le truc, qui d'ailleurs, pour une fois, marchera.
Donc Spotify, Discord, l'application de votre resto favori, le site de la boîte favori, tout ça, tout ça.
Ouais, ouais.
Non, Square, je ne les défends pas.
Square, je ne les défends pas.
Et d'ailleurs, n'oubliez pas, il faudra faire un émargement à la fin,
donc ne partez pas tout de suite que je vous partage le QR code.
J'allais dire Discord, mais Team, c'est pire.
Oui, j'avoue, Jean-Paul, c'est pareil.
Écoutez, si vraiment ça vous fait kiffer, vous serez en capacité de refaire un Square,
qui fonctionne pour une fois.
Si vous ne vous sentez pas capable de faire encore ces choses, c'est normal.
La base 2, c'est le moment où ça se révèle.
On va vous faire monter en compétences pour que vous soyez capable de faire ça après la base 2.
Du coup, est-ce qu'il y a des questions ?
J'avais vu Louis qui avait levé la main puis baissé.
Ah, Head Circle.
Franchement, si vous pouvez le faire, faites ça, Jean-Paul.
Oui, Louis ?
Ouais.
Ouais.
Ouais, ouais, bien sûr.
Attends, je ressors la slide.
Je l'ai perdue.
Ici ? Non.
Juste ici.
Donc, la slide TBM, ça va être évalué à travers différents projets.
Alors, attends.
Je regarde si j'ai le détail.
Il ne bouge pas parce que je ne l'ai pas dans la slide, mais peut-être que je l'ai en plus propre.
Annonce un peu là.
Il s'appelle...
Donc, j'ai la vérifier.
Donc, j'ai la vérifier.
Hop.
Plagin bachelors.
Tac, tac, tac, tac, tac.
C'est bachelors 2 ici.
Ok.
Ok.
Ok.
Ok.
Bon, je ne peux pas vous le partir.
Ah si.
Je vais peut-être faire ça.
Plagin bachelors.jpng openweave.
Ok, je l'ai là.
Ok.
Alors, excusez l'image.
Du coup, ce n'était pas prévu que je vous montre ça tout de suite.
Mais je vous montre tant que j'y suis.
Donc, vous avez ici le planning de la bachelors 2.
Donc, l'idée, c'est du TBM.
C'est qu'à chaque fois, vous allez avoir des projets.
Alors, il y a qui TBM ? Du coup, il ne se verra pas là.
Oui, donc il n'est plus à jour.
Bon.
C'est une ancienne version du planning, donc qui date d'il y a quelques mois.
Mais l'idée, c'est de base.
C'est que lorsque vous allez faire vos projets, de IA, de CQ, d'OOP,
vous allez avoir des questions supplémentaires qui vont se poser sur la question de l'option.
Donc, vous voyez ça au final comme si vous aviez une partie supplémentaire d'un projet optionnel
qui va se permettre d'être distillé là-dedans.
Est-ce que c'est plus ou moins clair du coup maintenant, Louis ?
Sur ce point-là.
Je suis à FI, si j'ai un exemple à vous donner tout de suite.
Clair, mais je crois que je n'ai pas d'exemple écrit là sous la main.
Vas-y, si tu as retrouvé la question.
Alors, au jour d'aujourd'hui, je n'ai pas de possibilité à ma connaissance, du coup,
de faire un changement de spécialisation au cours de cursus.
C'est une question qui a été remontée en haut.
Il faut considérer que sur le sondage que vous répondrez à la fin du mois,
c'est quelque chose qui, à première vue, serait définitif.
J'aimerais pouvoir vous dire qu'il y a une deuxième deadline si vous vous rendez compte que,
au jour d'aujourd'hui, je ne peux pas vous le dire.
Quand vous remplissez le form, avec la deadline de ce mois-ci,
prenez quelque chose que vous êtes sûr qu'il vous plaise.
Ce que je peux vous dire, c'est que vous avez un mois,
enfin, ce qui reste un mois,
donc 22 jours,
pour vous renseigner le plus possible dans le domaine et tout ça.
Et je vous conseille très fortement de le faire.
Du coup, sur ce sujet-là, soyez proactif sur ce point-là,
en plus de ce qu'on vous a déjà fait faire tout au long de l'année.
Ok, ok.
S'il n'y a pas plus de questions, je vais continuer sur les trois slides suivantes.
Et donc, du coup, si je dois vous résumer très rapidement chaque spé,
en IA, on fait vraiment de la donnée des modèles du cloud.
Vous allez passer du machine learning dans le domaine médical
au renforcement, au reinforcement learning,
sur l'objectif de faire atterrir un module lunaire,
deux univers très différents en une seule année.
Vous allez travailler tout ce qui est le déploiement en cloud,
et de travailler sur le concept de métriconet.
Et forcément, vous apprenez à comprendre, opérer et industrialiser l'IA,
au-delà des buzzwords et de ce qu'on se dit,
oui, oui, c'est magique et ça fait tout fonctionner.
Côté sécu, vous pensez comme un attaquant, vous sécurisez votre infrastructure cloud,
avec la découverte, l'attaque justement de machines d'infrastructure,
de l'usine, donc avec l'objectif de trouver le plus d'informations possible sur une famille et tout.
Usine qui est réutilisée si vous posez la question côté défense,
quand on se pose la question, mais qui nous a attaqué ?
Et parfois, la question, ça va être, qu'est-ce que vous trouvez comme indicateur ?
Est-ce que c'est une manière de programmer qui est connue ?
Est-ce que dans le code, vous avez trouvé des commentaires liés à une langue spécifique ?
Est-ce que ce bout de code a déjà été connu ?
Au final, vous allez commencer à chercher sur Internet.
Est-ce que la personne a un profil de GitHub ?
Est-ce que vous trouvez le bout de code sur GitHub, sur LinkedIn, tout ça ?
Donc ça, ça fait partie du coup de l'usine.
Vous le verrez donc côté investigateur privé, vous verrez, ça va bien au-delà de ça.
Et donc forcément, vous allez travailler donc pas que sur de l'offensive, bien entendu.
Gouvernance, monitoring, security, cloud.
Et enfin, la web, vous architecturez des services cloud ou non.
Et vous savez pourquoi.
L'objectif, c'est vraiment au-delà d'être capable de dire
oui, le cloud, c'est bien, c'est super, c'est génial.
Connaître ses forces et ses faiblesses et savoir pourquoi on utilise telle chose ou une autre.
C'est super important de savoir.
Je vous donne juste un exemple, par exemple.
Donc vous allez travailler donc sur une application qui va être sur un système du coup distribué.
Vous allez avoir chacune d'applications qui va avoir des nodes où les gens vont réserver des trucs.
Et au final, il va falloir avoir une synchronisation justement entre ces différentes nodes.
Est-ce que c'est une bonne architecture ?
Est-ce que ça ne l'est pas ?
Et l'objectif, c'est que vous soyez pertinents pour répondre à ces questions sur pourquoi on a choisi cette architecture-là.
Et pas uniquement de « Ah, j'ai vu une vidéo YouTube dessus, ça va l'air sympa et du coup j'ai lancé une entreprise dessus. »
Et donc ce qu'il faut retenir, c'est la slide de conclusion.
Si vous posez la question pourquoi elle s'appelle « Zzzz ».
La petite conclusion.
« Bachelors 2 en 3 points, ça va vous forger une posture. »
Vraiment.
Vous n'êtes plus en train de découvrir.
Vous devenez Data Scientist, Pentester ou Ingénieur Full Stack.
Et on vous traitera en tant que tel.
Donc le métier commence dès la bâche 2.
Et en plus de la bâche 3, ça renforcera encore votre posture.
En termes d'exigence, on va monter les exigences niveau qualité, pas la quantité.
C'est-à-dire on va vous demander vraiment sérieusement d'avoir des tests, de travailler la notion de refactoring quand c'est nécessaire.
ADR.
Et du coup, par exemple, le projet Code Legacy, ainsi que la notion d'architecture.
On va évaluer vraiment cette maintenabilité, pas le nombre de features livrées.
Bien entendu, le nombre de features va jouer.
Mais si derrière, c'est complètement inutilisable, même si vous avez 100% du projet, vous serez pénalisé là-dessus.
Et enfin, forcément, une ouverture à l'extérieur.
Vous allez être spécialiste, vous n'allez pas être uniquement en silo.
Vous allez être des gens qui sont très pertinents dans un domaine et qui sont également capables d'être intéressés et curieux dans d'autres domaines.
Parce que les domaines n'existent pas dans le monde réel en silo.
Vraiment, tout interagit avec d'autres personnes.
Et donc, du coup, les projets multispé, au final, c'est les points intéressants, super cool de l'année.
Parce qu'une fois que vous êtes monté en niveau avec les deux premiers projets où vous n'êtes pas en multispé,
vous allez être en capacité de collaborer avec d'autres expertises.
Ce qui est super utile parce qu'au final, même si vous êtes des experts en cybersécurité,
si vous n'êtes pas capable de travailler avec des gens qui font du développement web,
jamais vous n'aurez une interface web pour votre application.
Et enfin, la fin de la présentation, du coup, si vous avez des questions supplémentaires, n'hésitez pas.
Sinon, pour moi, c'est la fin de la présentation et ça aura duré déjà 50 minutes.
Est-ce que tout est clair pour tout le monde ?
Bien sûr, Louis.
Oui.
Oui, oui, tout à fait.
Si je reprends l'information, ne bouge pas.
Alors, si je peux retrouver ma souris.
La prévue est cassée.
Super.
OK.
Donc, les projets de SPACE sont prévus sur être de deux à trois semaines en eux-mêmes.
Les projets de tronc commun, ça va être du quatre semaines.
Et vous avez donc le projet de fin d'année qui est prévu sur être cinq à six semaines.
OK.
Je vois Tarek en train d'écrire.
Oui, en effet, Tarek, la question du coup du vendredi.
Le vendredi était mis à disposition dans le cadre de la Bachelors 1.
Il y aura donc du coup des activités pédagogiques qui seront planifiées le vendredi.
Je ne suis pas sûr du coup d'avoir la question, Louis.
Il y aura des activités le vendredi.
Donc, la présence du coup est aussi attendue le vendredi, si c'était ta question là-dessus.
Mais du coup, on n'a pas de cours à proprement parler.
Donc, c'est pour ça que je ne peux pas répondre, oui, à la question de Tarek.
Il n'y a pas de cours magistral.
Voilà, vous aurez des temps projet.
Les fameux temps projet de Square.
Mais du coup, au-delà des temps projet, potentiellement, c'est là où il y aura certaines activités,
comme par exemple Suzy, etc.
Ça deviendra ça.
Même horaire que cette année, oui, Charlie, pardon, à première vue.
Je n'ai pas d'informations différentes à vous communiquer sur les changements sur ce point-là.
Sur la prévention de notre stage.
Alors, du coup, Julia, je vais vous faire un message qui vous parviendra.
Donc, du coup, demain matin, avec toutes les infos vis-à-vis du stage, du rapport et tout ça.
Je suis à la présentation de votre stage.
Oui, bien entendu.
Vous avez déjà des informations qui sont disponibles dans votre intranet My.
Dans le cadre des projets et que vous allez dans Bachelors Intentionship.
Donc, vous avez le companytime.pdf qui vous résume l'entièreté des choses,
y compris le format que vous avez besoin, la taille de la police et tout ça.
Ainsi que, si tu regardes sur la page 5, les informations sur la présentation.
Aujourd'hui, la seule chose qui manque, c'est la date exacte.
Et ça, je suis en train de le voir avec Philippe et Romain.
Puisque, à première vue, ça sera potentiellement des intervenants externes.
Et du coup, ce n'est pas moi qui m'occupe de réserver ça.
Et vous avez même des détails sur la structure et qu'est-ce qu'on cherche à évaluer tout ça derrière.
Ok, super.
Bon, parfait.
Lors de la bâche, tu veux dire ?
Ou tu veux dire cet été ?
Alors, attends, je reprends le document.
Lors de la bâche, lors de 2, donc du coup, vous reprenez le 31.8.
Pareil, ça, je vais vous faire un message qui va contenir toutes les informations.
Lorsqu'on aura un peu plus avancé, historiquement, je le fais juste après,
donc du coup, les soutenances de stage.
Mais pour information, du coup, oui, vous aurez donc du coup,
à minimum 2 semaines autour de Noël, potentiellement 3.
J'attends la confirmation avant de faire le message pareil sur ce sujet-là.
Et vous aurez donc du coup, alors, c'est pas des vacances,
mais du coup, il y a 2 semaines de rattrapage qui sont donc du coup sur la fin mars,
avant qu'il fasse au final le marqueur entre le projet de fin d'année et du coup,
si vous n'avez pas de rattrapage, c'est 2 semaines libres,
et le départ à l'international ou en stage qui sera début avril.
Et ensuite, donc là-dessus, la bâche lors 3, donc elle reprend à peu près pareil,
donc du coup, début septembre.
Donc du coup, vous aurez selon la date de fin de votre stage,
soit si vous partez à l'international, du coup, juillet-août de libre,
ou alors de la date de fin de votre stage jusqu'à fin août du coup de libre.
Est-ce que ça répond à ta question, Louis ?
Et pareil, ça, je vous ferai un message une fois que j'ai les dates confirmées,
confirmées, du coup, qui comprend le tout,
puisque pour l'instant, voilà, j'attends d'avoir confirmation,
notamment sur la question des 2 ou 3 semaines de congé pour Noël.
Ben, écoutez, si vous n'avez pas plus de questions,
ben, écoutez, moi, je vais pouvoir marquer la fin de tout ceci.
Donc, comme je vous l'ai dit, demain matin, vous aurez un message,
donc du coup, résumant très rapidement les informations de cette réunion,
ainsi que, du coup, le résumé, donc, vis-à-vis des informations,
rapidement à transmettre vis-à-vis du stage.
Mais comme vous pouvez voir, là, actuellement, le sujet est extrêmement décrit.
Enfin, c'est ultra clair, quand même, tout ce qu'on attend là-dessus.
Donc, normalement, ça devrait répondre à la plupart des questions
que vous pourriez avoir sur le sujet.
Voilà.
J'ai envie de dire, ça dépend du pourquoi, du comment.
Est-ce que c'est parce que tu as beaucoup de choses à dire,
parce que tu as fait beaucoup de choses différentes,
et que c'est pertinent de tout inclure,
ou est-ce que tu nous as mis des choses qui ne sont pas pertinentes à garder ?
On ne pénalisera pas si c'est 9 pages.
Si après, ça commence à pousser sur du 10, 11, 12,
il y a peut-être un problème sur la notion d'être concis à ce sujet-là.
Encore une fois, c'est vraiment une demi-non-réponse.
Ça dépend vraiment de ce que vous mettez sur la page.
Voilà.
Ce qu'on entend comme page, d'ailleurs, sachez que la page de garde,
si vous nous faites 9 pages et qu'il y a une page de garde
où il y a littéralement le nom, le rapport de stage et tout ça,
tout est bien que vous n'allez pas être pénalisé dans ce cadre-là.
Ok, ok.
Écoutez, si je n'ai pas plus de questions, on va faire ce qu'on adore tous.
Si SQR charge, SQR est en train de charger.
Je vous laisse émarger tout ceci.
Et puis, du coup, vous aurez le message récapitulatif demain matin.
Je ne sais pas, tu vas sourire.
Bonne soirée tout le monde.
Je ne sais pas, tu vas sourire.
"""

system_prompt = """
        Tu es un moteur d'anonymisation strict. 
        Règles :

        Recréer le tableau fournir en insérant les données:

        {

    "personne": [],
    "membre_famille": [],
    "age": [],
    "pseudonyme": [],

    "animal": [],

    "telephone": [],
    "email": [],
    "adresse_postale": [],
    "ville": [],
    "code_postal": [],

    "numero_securite_sociale": [],
    "numero_passeport": [],
    "numero_carte_identite": [],

    "iban": [],
    "compte_bancaire": [],
    "montant_financier": [],

    "entreprise": [],
    "organisation": [],
    "poste_occupe": [],

    "date": [],

    "mot_de_passe": [],
    "code_secret": [],

    "url": [],
    "adresse_ip": [],
    "nom_utilisateur": [],

    "vehicule": [],
    "plaque_immatriculation": [],

    "hopital": [],
    "medecin": [],
    "patient": [],

    "carte_bancaire": [],
    "crypto_wallet": [],

    "reseau_social": [],
    "identifiant": []
    "école": []
        }
        Exemple : 
        "personne": [["Louis" , "Personne_1"] , ["Louis Gomard" , "Personne_1"] , ["Pol " , "Personne_2"]],
        """

Détection = ollama.chat(
    model="gemma4:e4b", 
    messages=[{"role": "system", "content": system_prompt}, {"role": "user", "content": text_to_analyze}],
    stream=False)

print(Détection["content"])

