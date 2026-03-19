#!/bin/bash
# ===========================================
# Script de déploiement ARMP Scraper sur VPS
# ===========================================
# Usage: bash deploy.sh
#
# Prérequis: Ubuntu/Debian avec accès root ou sudo
# Ce script :
#   1. Installe Node.js si absent
#   2. Installe les dépendances npm
#   3. Configure un cron job système pour lancer le scraper toutes les 24h
#   4. (Optionnel) Configure un service systemd

set -e

APP_DIR="$(cd "$(dirname "$0")" && pwd)"
NODE_MIN_VERSION=16

echo "╔══════════════════════════════════════════════╗"
echo "║   Déploiement ARMP Scraper sur VPS           ║"
echo "╚══════════════════════════════════════════════╝"
echo ""
echo "Répertoire : $APP_DIR"
echo ""

# --- 1. Vérifier / Installer Node.js ---
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v | sed 's/v//' | cut -d. -f1)
    echo "[OK] Node.js v$(node -v | sed 's/v//') détecté."
    if [ "$NODE_VERSION" -lt "$NODE_MIN_VERSION" ]; then
        echo "[WARN] Version minimale requise : v$NODE_MIN_VERSION"
        echo "       Installation de la dernière version LTS..."
        curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
        sudo apt-get install -y nodejs
    fi
else
    echo "[INFO] Node.js non trouvé. Installation..."
    curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
    sudo apt-get install -y nodejs
    echo "[OK] Node.js $(node -v) installé."
fi

# --- 2. Installer les dépendances ---
echo ""
echo "[INFO] Installation des dépendances npm..."
cd "$APP_DIR"
npm install --production
echo "[OK] Dépendances installées."

# --- 3. Vérifier le fichier .env ---
if [ ! -f "$APP_DIR/.env" ]; then
    echo ""
    echo "[WARN] Fichier .env absent !"
    echo "       Copiez .env.example vers .env et configurez vos paramètres :"
    echo "       cp .env.example .env && nano .env"
    echo ""
fi

# --- 4. Configurer le cron job (toutes les 24h à 7h00) ---
echo ""
echo "[INFO] Configuration du cron job..."

CRON_CMD="0 7 * * * cd $APP_DIR && /usr/bin/node src/index.js --once >> $APP_DIR/data/cron.log 2>&1"
CRON_MARKER="# armp-scraper"

# Supprimer l'ancien cron s'il existe, puis ajouter le nouveau
(crontab -l 2>/dev/null | grep -v "$CRON_MARKER" ; echo "$CRON_CMD $CRON_MARKER") | crontab -

echo "[OK] Cron job configuré : exécution quotidienne à 07h00."
echo "     Pour modifier l'heure : crontab -e"
echo ""

# --- 5. Test rapide ---
echo "[INFO] Test rapide du scraper..."
cd "$APP_DIR"
node src/index.js --once

echo ""
echo "╔══════════════════════════════════════════════╗"
echo "║   Déploiement terminé avec succès !          ║"
echo "╚══════════════════════════════════════════════╝"
echo ""
echo "Commandes utiles :"
echo "  Exécution manuelle  : cd $APP_DIR && node src/index.js --once"
echo "  Voir les logs cron  : tail -f $APP_DIR/data/cron.log"
echo "  Modifier le cron    : crontab -e"
echo "  Voir le cron actif  : crontab -l"
echo ""
