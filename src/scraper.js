const axios = require('axios');
const cheerio = require('cheerio');
const config = require('./config');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Scrape une page donnée du site ARMP et retourne les appels d'offres.
 */
async function scrapePage(pageNumber = 1) {
  const url =
    pageNumber === 1 ? config.baseUrl : `${config.baseUrl}/?page=${pageNumber}`;

  console.log(`[Scraper] Récupération de la page ${pageNumber} : ${url}`);

  const { data: html } = await axios.get(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'fr-FR,fr;q=0.9',
    },
    timeout: 30000,
  });

  const $ = cheerio.load(html);
  const tenders = [];

  $('#tout_les_avis > li').each((_i, li) => {
    try {
      const $li = $(li);

      // Titre
      const title = $li.find('strong').first().text().replace(/\s+/g, ' ').trim();

      // Métadonnées dans les d-table-row
      const rows = $li.find('.d-table-row');
      const meta = {};
      rows.each((_j, row) => {
        const cells = $(row).find('.d-table-cell');
        if (cells.length >= 2) {
          // Normaliser la clé : supprimer espaces, deux-points, mettre en minuscule
          const rawKey = $(cells[0]).text().replace(/\s+/g, ' ').trim();
          const key = rawKey.replace(/\s*:\s*$/, '').trim().toLowerCase();
          const val = $(cells[1]).text().replace(/\s+/g, ' ').trim();
          if (key && val) meta[key] = val;
        }
      });

      // Lien de détails → /details?type_publication=...&id_publication=...
      // On prend le lien qui commence par /details (pas le lien Facebook)
      let detailLink = '';
      $li.find('a').each((_j, a) => {
        const href = $(a).attr('href') || '';
        if (href.startsWith('/details?')) {
          detailLink = href;
        }
      });
      const detailUrl = detailLink
        ? `${config.baseUrl}${detailLink}`
        : '';

      const params = new URLSearchParams(detailLink.split('?')[1] || '');
      const typePublication = params.get('type_publication') || '';
      const idPublication = params.get('id_publication') || '';

      // Lien de téléchargement
      const downloadLink =
        $li.find('a[href*="0903_publications_dl"]').attr('href') || '';

      // Date de publication (FR: "publié le", EN: "published on the")
      const publishedOn = meta['publié le'] || meta['published on the'] || '';

      // Date de clôture
      let closingDate = meta['date de clôture'] || meta['closing date'] || '';
      if (closingDate.includes('1970')) closingDate = '';

      // Heure de clôture
      let closingTime = meta['heure de clôture'] || meta['closing time'] || '';
      if (closingTime.includes('1970')) closingTime = '';

      const tender = {
        id: `${typePublication}_${idPublication}`,
        typePublication,
        idPublication,
        title,
        authority: meta['mo/ac'] || meta['po/ca'] || meta['mo/do'] || '',
        type: meta['type'] || '',
        region: meta['région'] || meta['region'] || '',
        amount: meta['montant'] || meta['amount'] || '',
        publishedOn,
        closingDate,
        closingTime,
        detailUrl,
        downloadLink,
      };

      tenders.push(tender);
    } catch (err) {
      console.error('[Scraper] Erreur lors du parsing d\'un élément :', err.message);
    }
  });

  return tenders;
}

/**
 * Scrape plusieurs pages et retourne tous les résultats.
 */
async function scrapeAll() {
  const allTenders = [];

  for (let page = 1; page <= config.maxPages; page++) {
    const tenders = await scrapePage(page);
    allTenders.push(...tenders);

    if (page < config.maxPages) {
      await sleep(config.requestDelay);
    }
  }

  console.log(`[Scraper] ${allTenders.length} appels d'offres récupérés sur ${config.maxPages} page(s).`);
  return allTenders;
}

/**
 * Applique les filtres configurés sur la liste des appels d'offres.
 */
function applyFilters(tenders) {
  let filtered = tenders;

  const { regions, types, keywords } = config.filters;

  if (regions.length > 0) {
    filtered = filtered.filter((t) =>
      regions.some((r) => t.region.toUpperCase().includes(r))
    );
  }

  if (types.length > 0) {
    filtered = filtered.filter((t) =>
      types.some(
        (tp) =>
          t.typePublication.toUpperCase() === tp ||
          t.type.toUpperCase().includes(tp)
      )
    );
  }

  if (keywords.length > 0) {
    filtered = filtered.filter((t) =>
      keywords.some((kw) => t.title.toLowerCase().includes(kw))
    );
  }

  if (filtered.length !== tenders.length) {
    console.log(
      `[Scraper] Filtrage : ${filtered.length}/${tenders.length} appels d'offres correspondent aux filtres.`
    );
  }

  return filtered;
}

module.exports = { scrapeAll, applyFilters };
