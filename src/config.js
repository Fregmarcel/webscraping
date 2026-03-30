require('dotenv').config();

// Sources ARMP à scraper (pages filtrées par type d'avis)
const defaultSources = [
  { name: 'Appels d\'offres nationaux', url: 'https://armp.cm/filtres?type=avis&val=1' },
  { name: 'Appels d\'offres internationaux', url: 'https://armp.cm/filtres?type=avis&val=4' },
  { name: 'Consultations et demandes de cotation', url: 'https://armp.cm/filtres?type=avis&val=2' },
];

// Parse ARMP_SOURCES depuis .env si défini, sinon utiliser les sources par défaut
function parseSources() {
  const raw = process.env.ARMP_SOURCES || '';
  if (!raw) return defaultSources;
  try {
    return JSON.parse(raw);
  } catch {
    return defaultSources;
  }
}

module.exports = {
  // URL de base du site ARMP
  baseUrl: 'https://armp.cm',

  // Sources filtrées à scraper
  sources: parseSources(),

  // Configuration SMTP pour l'envoi d'emails
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  },

  // Destinataires des notifications
  notifyEmails: (process.env.NOTIFY_EMAILS || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean),

  // Email expéditeur
  fromEmail: process.env.FROM_EMAIL || 'ARMP Scraper <noreply@armp-scraper.local>',

  // Expression cron (par défaut : toutes les 30 minutes)
  cronSchedule: process.env.CRON_SCHEDULE || '*/30 * * * *',

  // Configuration MySQL
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'armp_scraper',
  },

  // Filtres additionnels
  filters: {
    regions: (process.env.FILTER_REGIONS || '')
      .split(',')
      .map((r) => r.trim().toUpperCase())
      .filter(Boolean),
    keywords: (process.env.FILTER_KEYWORDS || '')
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean),
  },

  // Nombre de pages à scraper par source
  maxPages: parseInt(process.env.MAX_PAGES, 10) || 3,

  // Délai entre les requêtes (ms)
  requestDelay: parseInt(process.env.REQUEST_DELAY, 10) || 2000,

  // Chemin du fichier de stockage
  dataFile: require('path').join(__dirname, '..', 'data', 'tenders.json'),
};
