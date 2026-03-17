# ARMP Cameroun – Scraper de Marchés Publics

Système automatisé de surveillance des appels d'offres publiés sur le site de l'**Agence de Régulation des Marchés Publics du Cameroun** ([armp.cm](https://armp.cm)).

## Fonctionnalités

- **Scraping automatique** des appels d'offres (titre, MO/DO, type, région, montant, dates, liens)
- **Détection des nouveaux avis** par comparaison avec une base locale (JSON)
- **Notification par email** avec récapitulatif HTML des nouveaux marchés
- **Filtrage** par région, type de publication et mots-clés
- **Planification** via cron (par défaut toutes les 30 minutes)
- **Respectueux du serveur** : délai configurable entre les requêtes

## Prérequis

- [Node.js](https://nodejs.org/) v16 ou supérieur
- Un compte SMTP pour l'envoi d'emails (Gmail, Outlook, SendGrid, etc.)

## Installation

```bash
# Cloner ou copier le projet
cd armp-scraper

# Installer les dépendances
npm install

# Copier et configurer l'environnement
cp .env.example .env
# Éditez .env avec vos paramètres SMTP et destinataires
```

## Configuration

Éditez le fichier `.env` :

| Variable | Description | Exemple |
| --- | --- | --- |
| `SMTP_HOST` | Serveur SMTP | `smtp.gmail.com` |
| `SMTP_PORT` | Port SMTP | `587` |
| `SMTP_USER` | Identifiant SMTP | `votre-email@gmail.com` |
| `SMTP_PASS` | Mot de passe application | `xxxx xxxx xxxx xxxx` |
| `NOTIFY_EMAILS` | Destinataires (virgule) | `a@mail.com,b@mail.com` |
| `CRON_SCHEDULE` | Fréquence d'exécution | `*/30 * * * *` |
| `FILTER_REGIONS` | Régions à surveiller | `CENTER,LITTORAL` |
| `FILTER_TYPES` | Types de publication | `AO,AMI` |
| `FILTER_KEYWORDS` | Mots-clés dans le titre | `informatique,équipement` |
| `MAX_PAGES` | Pages à scraper par cycle | `3` |
| `REQUEST_DELAY` | Délai entre requêtes (ms) | `2000` |

### Configuration Gmail

Pour Gmail, vous devez créer un **mot de passe d'application** :
1. Allez sur [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
2. Sélectionnez « Mail » puis « Autre (Nom personnalisé) » → « ARMP Scraper »
3. Copiez le mot de passe généré dans `SMTP_PASS`

## Utilisation

```bash
# Test rapide (scrape 1 page, affiche les résultats)
npm test

# Exécution unique (scrape + compare + notifie puis quitte)
npm run scrape

# Mode planifié (tourne en continu selon le cron)
npm start
```

## Architecture

```
armp-scraper/
├── src/
│   ├── config.js      # Configuration centralisée
│   ├── scraper.js      # Scraping et parsing HTML
│   ├── storage.js      # Stockage JSON et détection des nouveautés
│   ├── notifier.js     # Envoi d'emails (nodemailer)
│   ├── index.js        # Point d'entrée + scheduler cron
│   └── test.js         # Script de test rapide
├── data/
│   └── tenders.json    # Base de données locale (auto-générée)
├── .env.example        # Template de configuration
├── .gitignore
├── package.json
└── README.md
```

## Flux d'exécution

```
Site ARMP (armp.cm)
       │
       ▼
  Scraper (axios + cheerio)
       │
       ▼
  Filtrage (région, type, mots-clés)
       │
       ▼
  Comparaison avec tenders.json
       │
       ▼
  Nouveaux appels d'offres ?
       │
      Oui → Email automatique (nodemailer)
       │
      Non → Attente du prochain cycle
```

## Améliorations possibles

- Notifications Telegram / WhatsApp
- Dashboard web (Express + interface HTML)
- Export CSV / Excel quotidien
- Stockage en base de données (SQLite, MongoDB)
- Déploiement sur un VPS avec PM2
- Conteneurisation Docker

## Notes

- Le scraper respecte un délai entre les requêtes pour ne pas surcharger le serveur.
- Vérifiez les conditions d'utilisation du site avant usage en production.
- En cas de changement de structure du site, le parsing HTML devra être ajusté dans `src/scraper.js`.

## Licence

MIT
