require('dotenv').config();

module.exports = {
  // URL de base du site ARMP
  baseUrl: 'https://armp.cm',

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

  // Filtres
  filters: {
    regions: (process.env.FILTER_REGIONS || '')
      .split(',')
      .map((r) => r.trim().toUpperCase())
      .filter(Boolean),
    types: (process.env.FILTER_TYPES || '')
      .split(',')
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean),
    keywords: (process.env.FILTER_KEYWORDS || '')
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean),
  },

  // Pagination
  maxPages: parseInt(process.env.MAX_PAGES, 10) || 3,

  // Délai entre les requêtes (ms)
  requestDelay: parseInt(process.env.REQUEST_DELAY, 10) || 2000,

  // Chemin du fichier de stockage
  dataFile: require('path').join(__dirname, '..', 'data', 'tenders.json'),
};
