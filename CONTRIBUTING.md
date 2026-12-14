# Contributing

Bug reports, ideas and pull requests are welcome, in English or Turkish.

## Run it locally

```bash
git clone https://github.com/tugayozayasan/claude-ai-shorts-video-generator.git
cd claude-ai-shorts-video-generator
npm run setup
npm start
```

The panel opens at http://localhost:4747. You need Node.js 18.17 or newer. Generating videos also needs Claude Code and a Claude account; most UI and server work does not.

## Layout

- `server.mjs`: the local HTTP server and the prompts sent to Claude
- `lib/`: models, styles, skills, quality gate, platform helpers
- `public/`: the web UI (plain JavaScript, no build step); strings live in `i18n.js`
- `scripts/`: CLI, setup, screenshots, quality check
- `styles/`: one folder per video style

## Pull requests

- Keep one change per pull request and describe how you tested it.
- Run `node --check` on the files you changed.
- Put new UI text in `public/i18n.js`, at least in English and Turkish.
- Do not commit `.env`, `config.json`, `jobs/`, API keys or personal videos.

Look for issues labelled **good first issue** to get started.
