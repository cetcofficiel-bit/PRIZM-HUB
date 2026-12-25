# PRIZM-HUB

L'espace de l'équipe esport **PRIZM** (Valorant) : planning, dispos et progression. Il s'installe comme une appli sur PC, iPhone et Android sans passer par les stores.

**Site :** https://cetcofficiel-bit.github.io/PRIZM-HUB/

## Fonctionnalités

- **Planning** : praccs, matchs, tournois, calls et entraînements, avec répétition chaque semaine. Chacun répond Présent / Peut-être / Absent. L'appli prévient quand il manque des titulaires et dit quels remplaçants sont dispo.
- **Rappels** : notification push à toute l'équipe dès qu'un événement est créé, puis la veille, 2 h avant pour ceux qui n'ont pas répondu, et 1 h avant. Un message Discord de secours, en option, mentionne ceux qui n'ont pas répondu.
- **Dispos** : chaque joueur remplit sa semaine type. La vue Équipe croise les grilles et propose les créneaux où les 5 titulaires sont libres, avec un bouton « Planifier ».
- **Progrès**
  - Stats Valorant automatiques via HenrikDev : ACS, K/D, HS%, winrate, agents
  - Routine d'entraînement perso à cocher chaque jour, avec une série de jours d'affilée
  - Retours anonymes entre coéquipiers
- **Équipe** : roster, profil (Riot ID, rôle, statut), code d'invitation et réglages admin.

## Technique

- Site statique (HTML/CSS/JS, aucune compilation) hébergé sur GitHub Pages
- `styles.css` : styles communs et ordinateur. `mobile.css` : téléphone et tablette, chargé seulement sous 900 px de large ou 500 px de haut
- Base Supabase (projet `valo-team`, tables `ph_*`) avec RLS
- Connexion Discord via Supabase Auth
- Edge Functions :
  - `send-reminders` : appelée toutes les 5 min par pg_cron
  - `hub-api` : stats HenrikDev toutes les 3 h, notification de test (soi ou toute l'équipe, admin) et notification à la création d'un événement
- Web Push avec clés VAPID, chiffrement RFC 8291 fait maison en WebCrypto

Le dossier `supabase/functions/` contient une copie du code des Edge Functions déployées.
