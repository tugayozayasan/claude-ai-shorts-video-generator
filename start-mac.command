#!/usr/bin/env bash
# Double-click to start (macOS). Çift tıkla başlat (macOS).
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$PATH"
echo "🥚 AI Shorts Video Generator"
if ! command -v node >/dev/null 2>&1; then
  if command -v brew >/dev/null 2>&1; then
    echo "• Node.js not found — installing with Homebrew… / Node.js yok — Homebrew ile kuruluyor…"
    brew install node
  else
    echo "✗ Node.js is required. Opening the download page — install it, then double-click this file again."
    echo "✗ Node.js gerekli. İndirme sayfası açılıyor — kurup bu dosyaya tekrar çift tıkla."
    open "https://nodejs.org/en/download"
    read -n 1 -s -r -p "Press any key to close / Kapatmak için bir tuşa bas"; exit 1
  fi
fi
if [ ! -d node_modules ] || [ ! -f config.json ]; then node scripts/setup.mjs; fi
( sleep 2; open "http://localhost:${PORT:-4747}/#setup" ) &
echo "• Panel: http://localhost:${PORT:-4747}  (close this window to stop / durdurmak için pencereyi kapat)"
node server.mjs
