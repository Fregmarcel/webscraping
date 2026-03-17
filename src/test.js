/**
 * Script de test rapide pour vérifier le scraping sans envoyer d'email.
 */
const { scrapeAll, applyFilters } = require('./scraper');

async function test() {
  console.log('=== Test du scraper ARMP ===\n');

  try {
    console.log('1. Scraping de la première page...\n');
    // Override config to only scrape 1 page for testing
    const originalMax = require('./config').maxPages;
    require('./config').maxPages = 1;

    const tenders = await scrapeAll();

    require('./config').maxPages = originalMax;

    if (tenders.length === 0) {
      console.log('⚠ Aucun appel d\'offres trouvé. Le site a peut-être changé de structure.');
      return;
    }

    console.log(`\n2. ${tenders.length} appels d'offres récupérés.\n`);
    console.log('3. Exemple du premier résultat :\n');
    console.log(JSON.stringify(tenders[0], null, 2));

    console.log('\n4. Résumé des 5 premiers résultats :\n');
    tenders.slice(0, 5).forEach((t, i) => {
      console.log(`  ${i + 1}. [${t.typePublication}] ${t.title.substring(0, 80)}...`);
      console.log(`     MO: ${t.authority} | Région: ${t.region} | Montant: ${t.amount}`);
      console.log(`     Publié: ${t.publishedOn}`);
      console.log();
    });

    // Test des filtres
    const filtered = applyFilters(tenders);
    console.log(`5. Après filtrage : ${filtered.length}/${tenders.length} résultats.\n`);

    console.log('=== Test terminé avec succès ===');
  } catch (err) {
    console.error('Erreur pendant le test :', err);
  }
}

test();
