const fs = require('fs');
const path = require('path');
const config = require('./config');
const { insertTender, countTendersDb } = require('./database');

const dataDir = path.dirname(config.dataFile);

/**
 * Charge les appels d'offres déjà enregistrés depuis le fichier JSON.
 */
function loadTenders() {
  if (!fs.existsSync(config.dataFile)) {
    return {};
  }
  try {
    const raw = fs.readFileSync(config.dataFile, 'utf-8');
    return JSON.parse(raw);
  } catch {
    console.warn('[Storage] Fichier de données corrompu, réinitialisation.');
    return {};
  }
}

/**
 * Sauvegarde les appels d'offres dans le fichier JSON.
 */
function saveTenders(tendersMap) {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(config.dataFile, JSON.stringify(tendersMap, null, 2), 'utf-8');
}

/**
 * Compare les nouveaux appels d'offres avec les anciens
 * et retourne uniquement les nouveaux.
 * Stocke dans le fichier JSON ET dans MySQL.
 */
async function findNewTenders(scrapedTenders) {
  const existing = loadTenders();
  const newTenders = [];

  for (const tender of scrapedTenders) {
    if (!tender.id || tender.id === '_') continue;

    // Vérifier via le fichier JSON local
    if (!existing[tender.id]) {
      newTenders.push(tender);
      existing[tender.id] = {
        ...tender,
        firstSeen: new Date().toISOString(),
      };

      // Insérer dans MySQL
      try {
        await insertTender(tender);
      } catch (err) {
        console.error(`[Storage] Erreur MySQL pour ${tender.id} :`, err.message);
      }
    }
  }

  if (newTenders.length > 0) {
    saveTenders(existing);
    console.log(`[Storage] ${newTenders.length} nouveau(x) appel(s) d'offres enregistré(s) (JSON + MySQL).`);
  } else {
    console.log('[Storage] Aucun nouvel appel d\'offres détecté.');
  }

  return newTenders;
}

/**
 * Retourne le nombre total d'appels d'offres en base.
 */
async function countTenders() {
  try {
    return await countTendersDb();
  } catch {
    // Fallback sur le fichier JSON
    const existing = loadTenders();
    return Object.keys(existing).length;
  }
}

module.exports = { loadTenders, saveTenders, findNewTenders, countTenders };
