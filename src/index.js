const cron = require('node-cron');
const config = require('./config');
const { scrapeAll, applyFilters } = require('./scraper');
const { findNewTenders, countTenders } = require('./storage');
const { sendNotification } = require('./notifier');
const { initDatabase } = require('./database');

/**
 * Exécute un cycle complet : scraping → comparaison → notification.
 */
async function runCycle() {
  const startTime = Date.now();
  console.log(`\n${'='.repeat(60)}`);
  console.log(`[ARMP Scraper] Cycle démarré le ${new Date().toLocaleString('fr-FR')}`);
  console.log('='.repeat(60));

  try {
    // 1. Scraper le site
    const allTenders = await scrapeAll();

    // 2. Appliquer les filtres
    const filtered = applyFilters(allTenders);

    // 3. Comparer avec les données existantes
    const newTenders = await findNewTenders(filtered);

    // 4. Envoyer notification si nouveaux résultats
    if (newTenders.length > 0) {
      await sendNotification(newTenders);
    }

    const total = await countTenders();
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(
      `[ARMP Scraper] Cycle terminé en ${elapsed}s. ` +
        `Total en base : ${total} appels d'offres.`
    );
  } catch (err) {
    console.error('[ARMP Scraper] Erreur pendant le cycle :', err.message);
  }
}

/**
 * Point d'entrée principal.
 */
async function main() {
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║     ARMP Cameroun – Scraper de marchés      ║');
  console.log('║        publics avec notifications            ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log();
  console.log(`  Base URL      : ${config.baseUrl}`);
  console.log(`  Sources       : ${config.sources.map((s) => s.name).join(', ')}`);
  console.log(`  Pages/source  : ${config.maxPages}`);
  console.log(`  Délai requête : ${config.requestDelay}ms`);
  console.log(`  Destinataires : ${config.notifyEmails.length > 0 ? config.notifyEmails.join(', ') : '(aucun)'}`);
  console.log(`  Filtres       : ${formatFilters()}`);
  console.log();

  // Initialiser la base de données MySQL
  try {
    await initDatabase();
    console.log(`  Base de données : ${config.db.database}@${config.db.host}`);
  } catch (err) {
    console.warn(`[WARN] MySQL non disponible : ${err.message}`);
    console.warn('[WARN] Les données seront stockées uniquement en JSON.');
  }
  console.log();

  // Mode --once : exécuter un seul cycle et quitter
  if (process.argv.includes('--once')) {
    console.log('[Mode] Exécution unique (--once)');
    await runCycle();
    return;
  }

  // Mode planifié
  if (!cron.validate(config.cronSchedule)) {
    console.error(`[Erreur] Expression cron invalide : "${config.cronSchedule}"`);
    process.exit(1);
  }

  console.log(`[Mode] Planifié avec cron : "${config.cronSchedule}"`);
  console.log('[Info] Exécution du premier cycle immédiatement...\n');

  // Premier cycle immédiat
  await runCycle();

  // Planification des cycles suivants
  cron.schedule(config.cronSchedule, () => {
    runCycle();
  });

  console.log('\n[Info] Scraper actif. Prochaine exécution selon le planning cron.');
  console.log('[Info] Appuyez sur Ctrl+C pour arrêter.\n');
}

function formatFilters() {
  const parts = [];
  if (config.filters.regions.length > 0)
    parts.push(`régions=[${config.filters.regions.join(',')}]`);
  if (config.filters.keywords.length > 0)
    parts.push(`mots-clés=[${config.filters.keywords.join(',')}]`);
  return parts.length > 0 ? parts.join(', ') : '(aucun)';
}

main().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});
