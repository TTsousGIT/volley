# Mes tournois de volley

Carnet de tournois de volley pour téléphone : 4×4 mixte, 4×4 non mixte, 3×3 M, équipe, joueurs, lieu, date, prix, place, lot, ambiance, statut fait ou à venir.

Ouvrir : https://ttsousgit.github.io/volley/

Les tournois sont enregistrés sur le téléphone et sauvegardés automatiquement dans le dépôt privé `volley-sauvegardes` (fichier `tournois.json`), une fois l'appli reliée avec un jeton GitHub (section « Sauvegarde sur GitHub » en bas de la page). Sur un autre appareil, relier l'appli avec un jeton suffit à tout récupérer.

## Stats Volley

Statistiques de match de volley en direct (saisie rapide, rotations, championnat, export PDF et Excel).

Ouvrir : https://ttsousgit.github.io/volley/stats-volley/

Les données sont enregistrées sur le téléphone et, une fois GitHub connecté (panneau en bas de page), dans le dépôt de données choisi : `etat.json` pour l'état courant, `matchs/` pour un fichier par match. Utilisez de préférence un dépôt privé.

Pour connecter : créez un dépôt de données, puis une clé « Fine-grained token » limitée à ce dépôt avec le droit « Contents : Read and write ».

Le code source est dans `stats-volley/source/` (`python3 build.py` reconstruit la page).
