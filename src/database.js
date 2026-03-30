const mysql = require('mysql2/promise');
const config = require('./config');

let pool = null;

/**
 * Retourne le pool de connexions MySQL (créé une seule fois).
 */
function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      waitForConnections: true,
      connectionLimit: 5,
      charset: 'utf8mb4',
    });
  }
  return pool;
}

/**
 * Initialise la table `tenders` si elle n'existe pas.
 */
async function initDatabase() {
  const db = getPool();
  await db.execute(`
    CREATE TABLE IF NOT EXISTS tenders (
      id VARCHAR(100) PRIMARY KEY,
      type_publication VARCHAR(50),
      id_publication VARCHAR(50),
      title TEXT,
      authority VARCHAR(255),
      type VARCHAR(100),
      region VARCHAR(100),
      amount VARCHAR(100),
      published_on VARCHAR(50),
      closing_date VARCHAR(50),
      closing_time VARCHAR(50),
      detail_url VARCHAR(500),
      download_link VARCHAR(500),
      source VARCHAR(255),
      first_seen DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  console.log('[Database] Table "tenders" prête.');
}

/**
 * Insère un appel d'offres s'il n'existe pas déjà.
 * Retourne true si c'est un nouveau tender.
 */
async function insertTender(tender) {
  const db = getPool();
  try {
    await db.execute(
      `INSERT INTO tenders (id, type_publication, id_publication, title, authority, type, region, amount, published_on, closing_date, closing_time, detail_url, download_link, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tender.id,
        tender.typePublication || '',
        tender.idPublication || '',
        tender.title || '',
        tender.authority || '',
        tender.type || '',
        tender.region || '',
        tender.amount || '',
        tender.publishedOn || '',
        tender.closingDate || '',
        tender.closingTime || '',
        tender.detailUrl || '',
        tender.downloadLink || '',
        tender.source || '',
      ]
    );
    return true; // Nouveau
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return false; // Déjà en base
    }
    throw err;
  }
}

/**
 * Compte le nombre total de tenders en base.
 */
async function countTendersDb() {
  const db = getPool();
  const [rows] = await db.execute('SELECT COUNT(*) AS total FROM tenders');
  return rows[0].total;
}

/**
 * Ferme le pool de connexions.
 */
async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

module.exports = { initDatabase, insertTender, countTendersDb, closeDatabase, getPool };
