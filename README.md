# Lumiduo

Jeu de plateforme coopératif pour deux personnes, en français. Dakiii et Stella traversent quatre mondes, avec 20 parcours, un refuge et une étoile facultative par niveau. Décors et personnages originaux, mélodie et effets synthétisés avec Web Audio, polices locales Nunito et Jersey 10 (OFL), icônes Lucide.

## Lancement

Utiliser Node.js 22.12+ ou 24 avec npm. Depuis la racine du dépôt, exécuter

```sh
npm install
npm run dev
```

Ouvrir l’adresse affichée par Vite. Sans variables Supabase, le badge « Coop locale » indique un mode de test avec BroadcastChannel. Créer un salon dans un onglet puis coller le lien dans un nouvel onglet du même navigateur et de la même origine. Garder les deux fenêtres visibles pour éviter la mise en veille. Pour deux appareils distincts, configurer Supabase.

```sh
npm test
npm run build
npm run preview
```

Le build exécute TypeScript puis produit le site statique dans `dist/`. Phaser est chargé à la demande à l'entrée dans le salon. Sa taille peut déclencher l’avertissement de Vite sur les gros modules. Les tests simulent les deux joueurs sur les 20 parcours, pour les deux choix de personnage, et vérifient les contraintes de coopération.

## Supabase Free

1. Dans un projet Supabase, ouvrir **SQL Editor**, créer une requête et exécuter une seule fois [supabase/lumiduo.sql](supabase/lumiduo.sql). Si les tables Lumiduo existent déjà, sauter cette étape.
2. Conserver Broadcast et Presence actifs et autoriser les canaux publics dans les paramètres Realtime. Aucun abonnement Postgres Changes, fournisseur de connexion ou compte joueur n’est requis.
3. Dans **Connect** ou **Project Settings → API Keys**, récupérer l'URL du projet et la clé publique `sb_publishable_…` ou l'ancienne clé `anon`.
4. Copier `.env.example` dans `.env.local` et compléter les deux variables, puis redémarrer Vite.

```ini
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Vite intègre ces deux valeurs publiques au site compilé. Ne jamais utiliser de clé `service_role` ou `sb_secret_…`. Les fichiers d'environnement locaux sont ignorés par Git.

### Salons et sauvegarde

Cliquer sur Dakiii (renard orange) ou Stella (lapin violet) crée directement un salon. Utiliser **Copier le lien** et l’envoyer à son partenaire. Le lien attribue automatiquement le personnage libre. L’option **J’ai un code** reste disponible en secours. Le premier appareil à ouvrir l’invitation réserve la seconde place. Chaque navigateur conserve son secret de 256 bits dans son stockage local. Partager le lien uniquement avec le partenaire souhaité. Pour reprendre, suivre à nouveau le lien depuis le même profil de navigateur ou utiliser **Reprendre la dernière partie**. Effacer les données du site ou quitter la navigation privée fait perdre la place. En cas de changement d’appareil, créer un autre salon. La progression appartient au salon.

Les tables `lumiduo_rooms` et `lumiduo_scores` ont RLS activée et aucun droit de lecture ou écriture directe pour les clients. Deux fonctions SQL à chemin de recherche fixe contrôlent les accès. La réservation de la seconde place verrouille la ligne du salon. Seul l’hôte peut enregistrer un niveau débloqué, une victoire, le meilleur temps et l’étoile. Les secrets sont hachés côté base. Les messages Broadcast et Presence utilisent un canal public à identifiant UUID imprévisible communiqué aux membres par la fonction d’entrée. Ce modèle est adapté à deux joueurs de confiance. Il ne garantit ni chiffrement de bout en bout, ni protection contre la triche ou les abus à grande échelle.

L’hôte simule les collisions à 60 pas par seconde. Le partenaire envoie ses commandes et reçoit des instantanés interpolés. En cas de coupure, la simulation se met en pause et le canal se réabonne. L’hôte conserve aussi une copie locale du parcours en cours. Laisser le jeu au premier plan sur les deux appareils. Surveiller les quotas gratuits de messages Realtime et de stockage, surtout si plusieurs duos jouent en parallèle.

## Déploiement sur Vercel Hobby

1. Dans **Add New → Project**, importer `ticketcan1-dot/mario` depuis GitHub et choisir `main` comme branche de production.
2. Utiliser le répertoire racine, le framework **Vite**, la commande `npm run build` et la sortie `dist`. Le fichier `vercel.json` fournit ces réglages.
3. Ajouter `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans **Environment Variables**, au minimum pour Production, puis choisir **Deploy**. Relancer le déploiement après toute modification des variables.
4. Vérifier le badge « Coop en ligne ». Créer une partie et ouvrir le lien HTTPS sur l’autre appareil. Les deux joueurs doivent utiliser la même adresse de production.

## Comment jouer

| Action | Clavier | Mobile |
| --- | --- | --- |
| Marcher | ← → ou Q D | Joystick |
| Sauter | Espace, ↑ ou Z | Flèche haute |
| Interagir | F | Main |
| Émotes | E puis clic | Visage |
| Carte et refuge | Bouton carte, ou F au refuge | Bouton carte |

- Tenir la plaque jusqu’au passage du partenaire. Une fois la porte franchie, elle reste ouverte.
- Sauter près de son partenaire pour se propulser. Pour une étoile, sauter ensemble juste dessous à moins de 0,32 seconde d’écart.
- Activer les deux leviers avec F dans un intervalle d’une seconde. Sur les ponts, Dakiii utilise les marches orange et Stella les violettes. Dans les passages sombres, rester près de la lanterne de Dakiii.
- Pour porter un coffre, se placer de part et d’autre, appuyer chacun sur F puis marcher à droite ensemble.
- Monter à deux dans la nacelle. Pour la balance, monter d’abord à droite puis à gauche. Pour le lien élastique, tenir les deux repères ensemble.
- Le portail ne valide le niveau que lorsque les deux personnages sont arrivés. La carte permet de rejouer pour améliorer le temps ou compléter les étoiles.
- Les sept émotes incluent trois gestes partagés de proximité, le câlin, le bisou et le high five.

## Organisation

- `src/main.ts` coordonne les écrans, la simulation et les sauvegardes.
- `src/scenes/physics.ts` contient les règles déterministes et `Valley.ts` le rendu Phaser.
- `src/network/room.ts` gère les RPC Supabase et les transports Realtime ou local.
- `src/ui/` contient l’accueil, les sprites, les contrôles, les styles et le son.
- `src/levels/` contient les parcours JSON numérotés et leurs types.
- `tests/game.test.ts` vérifie les parcours par simulation de commandes.

Pour modifier un niveau, composer sa liste `route` avec `plate`, `boost`, `lever`, `color`, `light`, `carry`, `scale`, `lift` et `bond`. Chaque segment mesure 740 unités. Placer l'étoile à une abscisse comprise entre 740 × le nombre de segments et cette valeur + 120. Le champ `world` indexe les décors à partir de zéro. Les fichiers sont chargés par ordre alphabétique. Pour dépasser 20 niveaux, étendre aussi les groupes de cinq de la carte, le plafond de la fonction SQL de sauvegarde et la boucle des tests.
