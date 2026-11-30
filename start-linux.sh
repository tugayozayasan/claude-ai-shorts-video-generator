#!/usr/bin/env bash
# Start the panel (Linux). Paneli başlat (Linux).
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:$PATH"
echo "🥚 AI Shorts Video Generator"
if ! command -v node >/dev/null 2>&1; then
  echo "✗ Node.js 18+ is required / Node.js 18+ gerekli:"
  if command -v apt-get >/dev/null 2>&1; then echo "  sudo apt-get install -y nodejs npm"; fi
  echo "  https://nodejs.org/en/download"
  command -v xdg-open >/dev/null && xdg-open "https://nodejs.org/en/download" >/dev/null 2>&1
  exit 1
fi
if [ ! -d node_modules ] || [ ! -f config.json ]; then node scripts/setup.mjs; fi
( sleep 2; command -v xdg-open >/dev/null && xdg-open "http://localhost:${PORT:-4747}/#setup" >/dev/null 2>&1 ) &
echo "• Panel: http://localhost:${PORT:-4747}  (Ctrl+C to stop / durdurmak için Ctrl+C)"
node server.mjs
