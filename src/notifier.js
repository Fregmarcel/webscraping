const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const config = require('./config');

let transporter = null;

// Fichier pour stocker les infos de threading email
const threadFile = path.join(__dirname, '..', 'data', 'thread.json');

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
 * Charge les infos du fil de discussion email.
 */
function loadThread() {
  try {
    if (fs.existsSync(threadFile)) {
      return JSON.parse(fs.readFileSync(threadFile, 'utf-8'));
    }
  } catch { /* ignore */ }
  return { firstMessageId: null, lastMessageId: null, references: [] };
}

/**
 * Sauvegarde les infos du fil de discussion email.
 */
function saveThread(thread) {
  const dir = path.dirname(threadFile);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(threadFile, JSON.stringify(thread, null, 2), 'utf-8');
}

/**
 * Génère le contenu HTML de l'email pour les nouveaux appels d'offres.
 */
function buildEmailHtml(tenders) {
  // Format carte individuelle pour chaque appel d'offres (responsive mobile)
  const cards = tenders
    .map(
      (t) => `
    <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #ddd;border-radius:6px;margin-bottom:12px;font-size:14px;">
      <tr>
        <td style="background:#2e7d32;color:#fff;padding:10px 12px;font-weight:bold;border-radius:6px 6px 0 0;">
          <a href="${escapeHtml(t.detailUrl)}" target="_blank" style="color:#fff;text-decoration:underline;">${escapeHtml(t.title.substring(0, 150))}${t.title.length > 150 ? '...' : ''}</a>
        </td>
      </tr>
      <tr>
        <td style="padding:0;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="padding:8px 12px;border-bottom:1px solid #eee;color:#666;width:110px;font-weight:bold;">MO/DO</td>
              <td style="padding:8px 12px;border-bottom:1px solid #eee;">${escapeHtml(t.authority)}</td>
            </tr>
            <tr>
              <td style="padding:8px 12px;border-bottom:1px solid #eee;color:#666;font-weight:bold;">Type</td>
              <td style="padding:8px 12px;border-bottom:1px solid #eee;">${escapeHtml(t.type)}</td>
            </tr>
            <tr>
              <td style="padding:8px 12px;border-bottom:1px solid #eee;color:#666;font-weight:bold;">Région</td>
              <td style="padding:8px 12px;border-bottom:1px solid #eee;">${escapeHtml(t.region)}</td>
            </tr>
            <tr>
              <td style="padding:8px 12px;border-bottom:1px solid #eee;color:#666;font-weight:bold;">Montant</td>
              <td style="padding:8px 12px;border-bottom:1px solid #eee;font-weight:bold;color:#2e7d32;">${escapeHtml(t.amount)}</td>
            </tr>
            <tr>
              <td style="padding:8px 12px;border-bottom:1px solid #eee;color:#666;font-weight:bold;">Publié le</td>
              <td style="padding:8px 12px;border-bottom:1px solid #eee;">${escapeHtml(t.publishedOn)}</td>
            </tr>
            <tr>
              <td style="padding:8px 12px;color:#666;font-weight:bold;">Clôture</td>
              <td style="padding:8px 12px;color:#c62828;font-weight:bold;">${escapeHtml(t.closingDate || 'N/A')}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family:Arial,sans-serif;color:#333;margin:0;padding:12px;background:#f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;">
    <tr>
      <td style="background:#2e7d32;color:#fff;padding:16px;text-align:center;">
        <h2 style="margin:0;font-size:18px;">🔔 Nouveaux appels d'offres</h2>
        <p style="margin:4px 0 0;font-size:13px;opacity:0.9;">ARMP Cameroun</p>
      </td>
    </tr>
    <tr>
      <td style="padding:16px;">
        <p style="margin:0 0 16px;font-size:14px;">
          <strong>${tenders.length}</strong> nouveau(x) appel(s) d'offres détecté(s) sur
          <a href="https://armp.cm" target="_blank">armp.cm</a>.
        </p>
        ${cards}
      </td>
    </tr>
    <tr>
      <td style="padding:12px 16px;background:#f9f9f9;border-top:1px solid #eee;font-size:11px;color:#888;text-align:center;">
        Généré automatiquement par ARMP Scraper. Pour vous désabonner, contactez l'administrateur.
      </td>
    </tr>
  </table>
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
 * Sujet constant du fil de discussion.
 */
const THREAD_SUBJECT = 'Nouveaux appels d\'offres – ARMP Cameroun';

/**
 * Envoie la notification email en fil de discussion (reply-all).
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

  // Charger le fil de discussion existant
  const thread = loadThread();
  const isReply = thread.firstMessageId !== null;

  const mailOptions = {
    from: config.fromEmail,
    to: config.notifyEmails.join(', '),
    subject: isReply ? `Re: ${THREAD_SUBJECT}` : THREAD_SUBJECT,
    text: buildEmailText(newTenders),
    html: buildEmailHtml(newTenders),
  };

  // Ajouter les headers de threading pour créer un fil de discussion
  if (isReply) {
    mailOptions.inReplyTo = thread.lastMessageId;
    mailOptions.references = thread.references.join(' ');
  }

  try {
    const info = await getTransporter().sendMail(mailOptions);
    const messageId = info.messageId;

    // Mettre à jour le fil de discussion
    if (!thread.firstMessageId) {
      thread.firstMessageId = messageId;
    }
    thread.lastMessageId = messageId;
    thread.references.push(messageId);
    saveThread(thread);

    console.log(`[Notifier] Email envoyé avec succès : ${messageId}${isReply ? ' (fil de discussion)' : ' (nouveau fil)'}`);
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
