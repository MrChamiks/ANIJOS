# ANIJOS

La boîte à jeux de la famille : quinze jeux dans une seule application pour Windows et Linux, en français, sans publicité et sans compte.

La Belote, Mahjong, Mot Compte Triple, Rami des Nombres, Dominos, Atelier Puzzle, La France à la Carte, Black Jack, Pluie de Blocs, Casse-Briques, Sudoku, Mots Mêlés, Mots Croisés et fléchés, Berlingots, Salade de Fruits.

## Installer

1. Ouvrir la [dernière version](https://github.com/MrChamiks/ANIJOS/releases/latest) et télécharger `ANIJOS-Installation-….exe`.
2. Lancer le fichier. Windows peut afficher « Windows a protégé votre ordinateur », car l'application n'est pas signée : cliquer sur **Informations complémentaires**, puis **Exécuter quand même**.
3. ANIJOS s'ouvre tout seul et une icône apparaît sur le bureau.

**Sous Ubuntu, Debian ou Linux Mint**, télécharger `ANIJOS-….deb`, double-cliquer dessus, cliquer sur **Installer** et confirmer (Ubuntu prévient que le paquet ne vient pas de son propre catalogue). ANIJOS apparaît dans le menu des applications. L'installation et chaque mise à jour demandent le mot de passe de l'ordinateur.

**Sur un autre Linux**, télécharger `ANIJOS-….AppImage`, autoriser son exécution (clic droit, Propriétés, Permissions) et double-cliquer dessus.

Ensuite, quand une nouvelle version existe, ANIJOS le signale et l'installe en un clic.

## Sans internet

Tout fonctionne hors ligne, sauf les vues de rue et les photos de lieux de « La France à la Carte », la photo au hasard de l'Atelier Puzzle et les mises à jour. Sans connexion, ces choix sont grisés.

Le profil, les parties et les photos restent sur l'ordinateur. Rien n'est envoyé.

## Publier une mise à jour

1. Modifier les jeux.
2. Ajouter un paragraphe dans `NOUVEAUTES.md`, par exemple `## 1.0.1`. C'est le texte affiché dans ANIJOS.
3. Lancer `node outils/publier.cjs 1.0.1`.

GitHub fabrique l'installateur et le met en ligne. Les ordinateurs de la famille le proposent à l'ouverture suivante.

## Travailler sur les jeux

| Commande | Effet |
| --- | --- |
| `npm install` | récupère les outils dans le dossier du projet |
| `npm run dev` | ouvre la boîte sur http://localhost:5250 |
| `npm start` | ouvre l'application |
| `npm test` | vérifie les règles et les générateurs de grilles |
| `npm run parties` | joue chaque jeu à la souris dans l'application |
| `bash tests/deb.sh dist/*.deb` | sous Linux, installe le paquet, l'ouvre et le désinstalle |
| `npm run installateur` | fabrique l'installateur Windows dans `dist/` |

Chaque jeu est un dossier de `app/jeux/`. La boîte est dans `app/boite.js`, et la fenêtre et les mises à jour sont dans `electron/main.cjs`.

Les images, polices et dictionnaires ont leurs propres licences : voir [LICENCES.md](LICENCES.md).
