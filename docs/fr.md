# Loewe

Pilotez votre téléviseur Loewe depuis Gladys, via votre réseau local (sans cloud ni compte).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Loewe** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** de l'intégration :

- **Adresse du téléviseur** : l'adresse IP (ou le nom d'hôte) du téléviseur. Donnez-lui une adresse fixe dans votre box.
- **Adresse MAC du téléviseur** (facultative) : nécessaire pour allumer le téléviseur depuis la veille (Wake-on-LAN).
- **Intervalle de rafraîchissement** : fréquence de lecture de l'état (une minute minimum).

Utilisez ensuite **Tester la connexion** (le téléviseur doit être allumé). Dans l'onglet Découverte, ajoutez l'appareil **Loewe TV**.

## Utilisation

L'appareil propose marche/veille, volume +/-, muet et chaîne +/-. L'état est lu par interrogation : un téléviseur en veille ne répond pas sur le réseau, il apparaît donc éteint. Le protocole est celui de l'application télécommande Loewe ; il n'est pas vérifié sur tous les modèles Loewe.

## Scènes et tableaux de bord

- **Déclencheur** _Téléviseur allumé ou éteint_ : se déclenche quand le téléviseur passe de allumé à veille (filtre sur le nouvel état ; la variable `state` vaut `on` ou `off`).
- **Action** _Allumer ou éteindre le téléviseur_, et _Appuyer sur une touche de la télécommande_ (volume, muet, chaîne).
- **Widget** _Téléviseur Loewe_ : état du téléviseur avec boutons marche/veille, volume et muet.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-loewe/issues).
