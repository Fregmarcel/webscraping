const nodemailer = require('nodemailer');
const config = require('./config');

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: config.smtp.auth,
    });
  }
  return transporter;
}

/**
 * Génère le contenu HTML de l'email pour les nouveaux appels d'offres.
 */
function buildEmailHtml(tenders) {
  const rows = tenders
    .map(
      (t) => `
    <tr>
      <td style="padding:8px;border:1px solid #ddd;">
        <a href="${escapeHtml(t.detailUrl)}" target="_blank">${escapeHtml(t.title.substring(0, 150))}${t.title.length > 150 ? '...' : ''}</a>
      </td>
      <td style="padding:8px;border:1px solid #ddd;">${escapeHtml(t.authority)}</td>
      <td style="padding:8px;border:1px solid #ddd;">${escapeHtml(t.type)}</td>
      <td style="padding:8px;border:1px solid #ddd;">${escapeHtml(t.region)}</td>
      <td style="padding:8px;border:1px solid #ddd;white-space:nowrap;">${escapeHtml(t.amount)}</td>
      <td style="padding:8px;border:1px solid #ddd;white-space:nowrap;">${escapeHtml(t.publishedOn)}</td>
      <td style="padding:8px;border:1px solid #ddd;white-space:nowrap;">${escapeHtml(t.closingDate || 'N/A')}</td>
    </tr>`
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;color:#333;">
  <h2 style="color:#2e7d32;">🔔 Nouveaux appels d'offres – ARMP Cameroun</h2>
  <p><strong>${tenders.length}</strong> nouveau(x) appel(s) d'offres détecté(s) sur
     <a href="https://armp.cm" target="_blank">armp.cm</a>.</p>
  <table style="border-collapse:collapse;width:100%;font-size:13px;">
    <thead>
      <tr style="background:#2e7d32;color:#fff;">
        <th style="padding:8px;border:1px solid #ddd;">Titre</th>
        <th style="padding:8px;border:1px solid #ddd;">MO/DO</th>
        <th style="padding:8px;border:1px solid #ddd;">Type</th>
        <th style="padding:8px;border:1px solid #ddd;">Région</th>
        <th style="padding:8px;border:1px solid #ddd;">Montant</th>
        <th style="padding:8px;border:1px solid #ddd;">Publié le</th>
        <th style="padding:8px;border:1px solid #ddd;">Date clôture</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
  <p style="margin-top:20px;font-size:12px;color:#888;">
    Ce message a été généré automatiquement par ARMP Scraper.<br>
    Pour vous désabonner, contactez l'administrateur.
  </p>
</body>
</html>`;
}

/**
 * Génère le contenu texte brut pour les clients email sans HTML.
 */
function buildEmailText(tenders) {
  const lines = tenders.map(
    (t, i) =>
      `${i + 1}. ${t.title.substring(0, 120)}\n` +
      `   MO/DO: ${t.authority} | Type: ${t.type} | Région: ${t.region}\n` +
      `   Montant: ${t.amount} | Publié: ${t.publishedOn}\n` +
      `   Clôture: ${t.closingDate || 'N/A'}\n` +
      `   Lien: ${t.detailUrl}\n`
  );

  return (
    `Nouveaux appels d'offres – ARMP Cameroun\n` +
    `${'='.repeat(50)}\n\n` +
    `${tenders.length} nouveau(x) appel(s) d'offres détecté(s).\n\n` +
    lines.join('\n') +
    `\n\nSource : https://armp.cm`
  );
}

/**
 * Envoie la notification email.
 */
async function sendNotification(newTenders) {
  if (newTenders.length === 0) return;

  if (config.notifyEmails.length === 0) {
    console.warn('[Notifier] Aucun destinataire configuré (NOTIFY_EMAILS). Email non envoyé.');
    return;
  }

  if (!config.smtp.auth.user || !config.smtp.auth.pass) {
    console.warn('[Notifier] SMTP non configuré. Email non envoyé.');
    console.log('[Notifier] Résumé des nouveaux appels d\'offres :');
    newTenders.forEach((t) => {
      console.log(`  - ${t.title.substring(0, 100)}... (${t.region}, ${t.amount})`);
    });
    return;
  }

  const subject =
    newTenders.length === 1
      ? `Nouvel appel d'offres ARMP : ${newTenders[0].title.substring(0, 80)}`
      : `${newTenders.length} nouveaux appels d'offres – ARMP Cameroun`;

  const mailOptions = {
    from: config.fromEmail,
    to: config.notifyEmails.join(', '),
    subject,
    text: buildEmailText(newTenders),
    html: buildEmailHtml(newTenders),
  };

  try {
    const info = await getTransporter().sendMail(mailOptions);
    console.log(`[Notifier] Email envoyé avec succès : ${info.messageId}`);
  } catch (err) {
    console.error('[Notifier] Erreur lors de l\'envoi de l\'email :', err.message);
  }
}

/**
 * Échappe les caractères HTML pour éviter les injections XSS.
 */
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

module.exports = { sendNotification };
