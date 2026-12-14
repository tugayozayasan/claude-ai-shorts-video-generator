<div align="center">

**🌐 English** · [Türkçe](README.tr.md)

<img src="public/assets/apple-touch-icon.png" width="84" alt="AsanTek Digital">

# AI Shorts Video Generator — powered by Claude

### Turn a story into a vertical YouTube Shorts, Instagram Reels and TikTok video, with SEO captions, hashtags and a cover image, then post it

Choose a style: egg-head, silhouette, 3D cartoon or block-head (or add your own). The tool runs **in your browser on localhost (web UI)** or **in the terminal (CLI)**, and the AI work is done by **Claude Code**.

[Features](#-features) · [Quick start](#-quick-start--no-tech-skills-needed) · [Styles](#-styles) · [Install](#-install) · [Connect Claude](#-connect-claude-required) · [Web UI](#️-web-ui) · [Terminal (CLI)](#️-terminal-cli) · [Models](#-leader-model--low-usage) · [FAQ](#-faq)

<img src="docs/screenshots/en/01-new-video.jpg" alt="New video screen" width="100%">

</div>

---

## ✨ Features

| | |
|---|---|
| 🎬 **AI video generation** | Claude Code makes a 30–65 s vertical story video with the [yumurta-stili](https://github.com/kodlaciz/yumurta-stili) skill. The steps are research → script → voice-over → scenes → quality check → final render, and progress shows live in the panel. |
| 🔗 **Reference** *(optional)* | Give a GitHub repo or a reference video link and its style is studied. The reference video is never re-uploaded. |
| #️⃣ **SEO captions & hashtags** | Titles, descriptions and hashtags for YouTube Shorts, Instagram Reels, TikTok, Facebook, X and LinkedIn. Each platform's rules are followed, captions can be made in 17 languages, and the hashtags are also added to the end of each description. |
| 🖼 **Cover images** | Draw an egg-head cover in the panel (9:16 / 16:9), grab a frame from the video, or **generate one with ChatGPT and watch it live**. |
| 🚀 **Posting & scheduling** | The panel opens each platform in Chrome, uploads the video and fills in the text. You can also **schedule** a post for later. |
| 👑 **Leader model** | Opus plans and decides; routine work goes to Sonnet and Haiku to keep usage low. The panel shows **which model used what share and did which task**. |
| 🎨 **Interface** | Dark, light and **Turkish** themes; 7 UI languages (EN, TR, AR, DE, FR, ES, ID). |
| 🎨 **Styles** | Choose a style for your video; each style card has a sample image and a ▶ button that plays a sample video. You can add your own styles. |
| 🧰 **Setup wizard** | Checks every requirement, installs what is missing with one click, and tests the Claude connection. |
| ⌨️ **Terminal mode** | Everything in the UI can also be done with `npm run cli` commands. |

<table>
<tr>
<td width="50%"><img src="docs/screenshots/en/02-language-picker.jpg" alt="Language picker"><br><sub>Searchable language and platform pickers</sub></td>
<td width="50%"><img src="docs/screenshots/en/03-captions.jpg" alt="Captions"><br><sub>Captions and hashtags for every language and platform</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/en/04-cover.jpg" alt="Cover studio"><br><sub>Cover studio (light theme) and ChatGPT covers</sub></td>
<td><img src="docs/screenshots/en/05-publish.jpg" alt="Publish"><br><sub>Preview, post now or schedule</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/en/06-models.jpg" alt="Models"><br><sub>Leader model, presets, task routing and usage</sub></td>
<td><img src="docs/screenshots/en/07-turkish-theme.jpg" alt="Turkish theme"><br><sub>Turkish theme</sub></td>
</tr>
</table>

---

## 🚀 Quick start — no tech skills needed

1. Download the project: on GitHub press **Code → Download ZIP**, then unzip it. If you use git, `git clone` works too.
2. **Double-click** the starter file for your computer:

   | Computer | File |
   |---|---|
   | 🍎 macOS | `start-mac.command` |
   | 🪟 Windows | `start-windows.bat` |
   | 🐧 Linux | `start-linux.sh` |

   If Node.js is missing, the starter installs it (with Homebrew on macOS or winget on Windows). If it can't, it opens the download page.
3. The panel opens on the **Setup** page in your browser. Every requirement is checked; press **Install everything missing**, then **Sign in** to connect Claude.
4. When all the required items are green, go to **New video**.

> 🍎 On macOS, the first time you open `start-mac.command`, macOS may say it is from an unidentified developer. Right-click the file → **Open** → **Open**. You only need to do this once.

<img src="docs/screenshots/en/08-setup.jpg" alt="Setup wizard" width="100%">

**What the Setup page checks**

- Node.js and the panel's packages
- Claude Code, and whether you are signed in (test with one click)
- Git, ffmpeg, Python
- The style skills and the voice tools
- Google Chrome (optional)

Each item is installed in one of three ways:

- **Install** runs right there, and you watch the log in the panel.
- Items that need your password (for example `sudo apt-get` on Linux) open a terminal window.
- Anything that can't be installed automatically opens its download page.

Terminal version of the same check:

```bash
npm run cli -- doctor             # check
npm run cli -- doctor --install   # install what is missing
```

---

## 🎨 Styles

Every video is made in a **style**. Pick one on the **New video** page; the ▶ button on a style card plays a sample video.

<table><tr>
<td width="50%"><img src="docs/screenshots/en/09-style-picker.jpg" alt="Style picker"><br><sub>Style cards with a sample image</sub></td>
<td width="50%"><img src="docs/screenshots/en/10-style-preview.jpg" alt="Style preview"><br><sub>▶ plays a sample video</sub></td>
</tr></table>

**Included styles** (install them on the Setup page with one click):

| | Style | Format | Skill | Sample |
|---|---|---|---|---|
| <img src="styles/yumurta-kafa/poster.jpg" width="90"> | 🥚 **Egg-head**: flat white egg-head characters in a saturated 3D world, one-word captions | 9:16 | [kodlaciz/yumurta-stili](https://github.com/kodlaciz/yumurta-stili) | [▶ video](styles/yumurta-kafa/preview.mp4) |
| <img src="styles/siluet/poster.jpg" width="90"> | 🌙 **Silhouette**: cinematic "What If" films with black stickmen, a warm rim light and a letterbox | 16:9 | [kodlaciz/siluet-stili](https://github.com/kodlaciz/siluet-stili) | ▶ in the panel (the skill's sample) |
| <img src="styles/blok/poster.jpg" width="90"> | 🧊 **3D Cartoon**: rigged 3D cartoon people in lit 3D sets, word-by-word captions | 9:16 | [thuann-vn/claude-3d-animated-shorts](https://github.com/thuann-vn/claude-3d-animated-shorts) | — |
| <img src="styles/blok-kafa/poster.jpg" width="90"> | 🟫 **Block-head**: voxel people with cube heads and 8×8 pixel faces in a block world, one-word captions | 9:16 | [thuann-vn/claude-3d-animated-shorts](https://github.com/thuann-vn/claude-3d-animated-shorts) + this repo's `styles/blok-kafa/overlay` | [▶ video](styles/blok-kafa/preview.mp4) |

**Adding a style.** A style is a Claude Code **skill**, a folder with a `SKILL.md` that teaches Claude how to make that look. Add one with **New video → Add style** in the panel: give a name, the skill (a folder name in `~/.claude/skills`, an absolute path, or a git repo for one-click install), a sample image and an optional sample video.

You can also add one by hand: create `styles/<id>/style.json`.

**Skills already on your computer.** The panel scans `~/.claude/skills`. Any video skill with an `engine/` folder but no style yet shows up as a style automatically. The leader model is also told about the other installed video skills and their ready tools (Whisper word timings, pause trimming, captions, contact sheets, notifications), so it reuses them instead of writing new code. See **Settings → Video skills on this computer**.

```json
{
  "name": { "en": "Paper cut", "tr": "Kâğıt kesik" },
  "description": { "en": "…", "tr": "…" },
  "skill": "paper-cut-skill",
  "repo": "https://github.com/you/paper-cut-skill.git",
  "preview": { "image": "poster.jpg", "video": "preview.mp4" },
  "prompt": "Extra instructions for Claude (optional)"
}
```

From the terminal: `npm run cli -- styles` lists the styles, and `npm run cli -- new "topic" --style paper-cut` uses one.

---

## 📦 Install (manual)

### Requirements

| Tool | Used for | Check |
|---|---|---|
| [Node.js 18.17+](https://nodejs.org) | The panel | `node -v` |
| [Claude Code](https://claude.com/claude-code) | Video and caption generation | `claude --version` |
| [Google Chrome](https://www.google.com/chrome/) | ChatGPT covers and posting | — |
| [ffmpeg](https://ffmpeg.org/download.html) | Video and audio processing | `ffmpeg -version` |
| git + Python 3 | Downloading the skill and timing the voice-over | `git --version`, `python3 --version` |

### Steps

```bash
git clone https://github.com/tugayozayasan/claude-ai-shorts-video-generator.git
cd claude-ai-shorts-video-generator
npm run setup
npm start
```

`npm run setup` does the following:

- installs the npm packages;
- downloads the yumurta-stili skill to `~/.claude/skills/yumurta-stili` and installs its engine;
- creates `.env` and `config.json`;
- lists any tools that are missing.

When `npm start` is running, open **http://localhost:4747** in your browser.

To check your environment at any time:

```bash
npm run check
```

For the voice-over tools, run this once:

```bash
python3 -m venv ~/.venvs/yumurta && ~/.venvs/yumurta/bin/pip install -r ~/.claude/skills/yumurta-stili/requirements.txt
```

---

## 🔑 Connect Claude (required)

The panel has no AI of its own. All AI work is done by the **Claude Code CLI** (the `claude` command) on your computer, and the panel runs that command. Everyone who downloads this repo has to connect it **once**.

### 1. Install Claude Code

**macOS / Linux:**

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

**Windows (PowerShell):**

```powershell
irm https://claude.ai/install.ps1 | iex
```

**Any system, with Node:**

```bash
npm install -g @anthropic-ai/claude-code
```

### 2. Sign in — choose one of three ways

**A) Claude subscription (Pro / Max / Team / Enterprise) — recommended**

```bash
claude
```

Sign in through the browser window that opens, then type `/exit`. The panel uses the stored sign-in.

**B) Anthropic API key (pay as you go)**

Get a key at [console.anthropic.com](https://console.anthropic.com) and add it to `.env`:

```ini
ANTHROPIC_API_KEY=sk-ant-...
```

**C) Long-lived token for servers or headless machines**

```bash
claude setup-token
```

Put the printed token in `.env`:

```ini
CLAUDE_CODE_OAUTH_TOKEN=...
```

> ⚠️ `.env` is never committed (it is in `.gitignore`). Do not share your key or token, and do not commit it.

### 3. Check the connection

```bash
claude -p "hello"
```

If you get an answer, the connection works. In the panel, the **Claude** dot in the top bar turns green.

> 💡 **If you only use the Claude desktop app**, you still have to sign in to the CLI once. Otherwise the panel shows `Not logged in`. In that case, press **🔑 Sign in to Claude** in the panel (it opens a terminal) or run `claude` yourself.
>
> If `claude` is not on your PATH, put its path in `.env`: `CLAUDE_BIN=/full/path/to/claude`

---

## 🖥️ Web UI

1. **New video:** write your story (required). Optionally add a link with the *From a reference video* or *From a GitHub style* tab. Choose the length, languages and platforms, then press **Create video**.
2. **Captions:** titles, descriptions and hashtags are written for every language and platform. You can edit, save or copy them.
3. **Cover:** draw the cover in the panel, or press **Generate in ChatGPT**. The panel's Chrome window opens, and you can watch it live in the bottom-right corner.
4. **Video:** **Start Claude** opens a terminal with the leader model. Progress shows in the panel as a percentage and stage.
5. **Publish:** choose the platforms. **Share now** opens tabs in Chrome, uploads the video and fills in the text. **Schedule** posts it at a time you choose.
6. **Models:** choose the leader model and task routing, and see each model's share of usage.

### Chrome access (one-time permission)

For ChatGPT covers and posting, the panel uses **its own separate Chrome profile** (`~/.video-panel/chrome-profile`).

- The panel asks for permission once. The permission is permanent, and you can revoke it in **Settings**.
- You sign in to ChatGPT, YouTube, Instagram and your other accounts **yourself, once**, in that window. The profile remembers the sign-ins.
- The panel never types passwords.
- By default the final **Post** click is yours. The "Also press the final Publish button (experimental)" option makes that click for you.

---

## ⌨️ Terminal (CLI)

You don't need the web UI: every step also works from the terminal. If the panel server isn't running, the CLI starts it in the background.

```bash
npm run cli -- help
```

```bash
# 1) create a job (caption generation starts right away)
npm run cli -- new "Jonah and the whale" --langs en,tr,ar --platforms youtube,instagram,tiktok --duration 45

# 2) jobs and progress
npm run cli -- list
npm run cli -- status <id> --watch

# 3) captions + hashtags
npm run cli -- texts <id> --lang en      # or --json

# 4) video: Claude runs right here in your terminal
npm run cli -- video <id> --here

# 5) cover (ChatGPT, the panel's own Chrome) and posting
npm run cli -- cover <id> --chatgpt --allow
npm run cli -- share <id> --platforms youtube,x --at 2026-12-01T20:00

# 6) models and usage
npm run cli -- models --preset economy
npm run cli -- usage

# open the web UI / stop the background server
npm run cli -- ui
npm run cli -- stop
```

Shortcut: after `npm link` you can type `ai-shorts new "topic"` from anywhere. Turkish commands also work (`yeni`, `liste`, `--diller` …).

---

## 👑 Leader model & low usage


**Videos I like (quality targets).** In **Settings → Videos I like**, add videos of yours that came out well. The panel makes a 12-frame contact sheet of each and measures brightness, saturation and the share of dark frames. Every new job gets those sheets as the visual target, plus composition rules: mostly medium and wide shots, visible sky and light source, and night or interior scenes still bright. After each render an agent runs `node scripts/kalite.mjs out/<lang>.mp4 --style <id>`. A video is not finished until it prints `GEÇTİ` (passed). Sheets live in `refs/`, which is gitignored.

**Minimum preset (default).** Opus 5.5 leads at low effort and acts only as a manager: it writes the script and shot list, briefs the agents and gives final approval. It never runs commands, opens code or views single frames itself. Haiku 4.5 agents do research, timing, audio, frame checks and status notes; Sonnet 4.5 writes scene code. Agents also run at low effort and report in at most 100 words. Independent jobs run in parallel, with at most one fix round.

**Saver preset.** Opus writes only `PLAN.md` (script, shot list, a brief for every agent, acceptance checks) in one short headless run. Then Sonnet 5 carries out the plan at medium effort, with Haiku 5.5 helpers. The prompt also enforces a usage budget: short command output, no frame-by-frame viewing by the leader, at most two fix rounds, short agent reports, and no browser screenshots. If `ELEVENLABS_API_KEY` is in `.env`, the voice-over uses the API instead of the browser. The target is about 3–5% of a weekly quota per video.

- **Leader:** the default is the `opus` alias, which always means the newest Opus. Today that is Opus 5.5; when Opus 5.6 comes out it is used with no change on your side.
- The leader plans, writes the script, makes the final decisions and does the final quality check. Routine work goes to sub-agents in `.claude/agents/`.
- You can pick any of 18 models for the leader and for each task: Opus 5.6 / 5.5 / 5 / 4.8 / 4.7 / 4.6, Fable 5.2 / 5.1 / 5 (extra credit), Sonnet 5.5 / 5 / 4.6, Haiku 5.5 / 4.5, and each family's "newest" alias. You can also type any other model id.

| Preset | Leader | Helpers | Usage |
|---|---|---|---|
| **Economy** | Sonnet | mostly Haiku | ●○○○○ |
| **Balanced** *(recommended)* | Opus | Sonnet + Haiku | ●●●○○ |
| **Quality** | Opus | Opus on heavy tasks | ●●●●● |

| Agent | Balanced preset | Task |
|---|---|---|
| 👑 leader | opus | Plan, script, final decisions, final QA |
| `arastirmaci` | claude-sonnet-5 | Fact checking, reference analysis |
| `sahne-kurucu` | claude-sonnet-5 | Scene, lighting and camera code (story.js) |
| `kare-kontrol` | claude-sonnet-5 | Frame-by-frame checks |
| `seo-yazar` | claude-sonnet-5 | Captions and hashtags |
| `cevirmen` | claude-haiku-5-5 | Voice-over translation |
| `ses-iscisi` | claude-haiku-5-5 | Whisper timing, mixing, ffmpeg |
| `durum-yazici` | claude-haiku-5-5 | Progress notes |

**Usage tracking:** every video session starts with a known `--session-id`. The panel reads Claude Code's session logs (`~/.claude/projects/…`) and shows each model's share of tokens, with the tasks it did.

---

## ⚙️ Settings

**Panel → Settings** (saved to `config.json`):

- **Default call to action:** added to every caption.
- **House rules:** added to every video prompt.
- **Default ElevenLabs voice:** the voice name used when a job picks *ElevenLabs (Chrome)*.
- **Video skills on this computer:** read-only list of what the panel found.
- **Skill folder.**
- **Chrome access.**

**Voice-over per video.** In **New video** pick where the voice comes from: *ElevenLabs* with a voice name, through the API (needs a key in Settings, lowest usage) or in your own signed-in Chrome; **Clone a voice** opens ElevenLabs Voice Lab in your Chrome so you can clone your own voice, *Upload an audio file* (Claude uses your recording and only times it), or *Let Claude pick*.

**`.env`** (all optional):

```ini
PORT=4747
CLAUDE_BIN=           # if claude is not found
CHROME_PATH=          # if Chrome is not found
FFMPEG=               # if ffmpeg is not found
YUMURTA_SKILL=        # if the skill lives elsewhere
JOBS_DIR=             # jobs folder (default ./jobs)
ANTHROPIC_API_KEY=    # option B
CLAUDE_CODE_OAUTH_TOKEN=  # option C
```

To install your own fork of the skill:

```bash
YUMURTA_REPO=<git-url> npm run setup
```

To regenerate the README screenshots (with the panel running):

```bash
npm run screenshots
```

---

## ❓ FAQ

<details><summary><b>"Not logged in · Please run /login"</b></summary>

The Claude Code CLI is not signed in. Run `claude` once and sign in, or use option B or C in [Connect Claude](#-connect-claude-required). Then press **Regenerate**.
</details>

<details><summary><b>No terminal window opened</b></summary>

If the panel can't find a terminal app, it shows the command for you to run yourself. You can also start Claude in the terminal you're already in with `npm run cli -- video <id> --here`.
</details>

<details><summary><b>Posting stopped halfway on one platform</b></summary>

Platform pages change often. If an automatic step fails, the caption is copied to your clipboard and you finish in that tab by hand.
</details>

<details><summary><b>A scheduled post didn't go out</b></summary>

The panel has to be running at the scheduled time (`npm start` or `npm run cli -- ui`).
</details>

<details><summary><b>Which operating systems are supported?</b></summary>

macOS, Linux and Windows. The video session opens in Terminal on macOS, in the first terminal app found on Linux, and in PowerShell on Windows.
</details>

---

## 🗂 Project layout

```
server.mjs               HTTP server + API (127.0.0.1 only)
start-*.command/.bat/.sh  double-click starters (macOS / Windows / Linux)
styles/<id>/style.json   video styles (name, skill, sample image / video)
lib/setup.mjs            requirement checks + one-click installs
lib/styles.mjs           style registry
scripts/cli.mjs          terminal mode
scripts/setup.mjs        setup / environment check
scripts/screenshots.mjs  README screenshots
lib/claude.mjs           finds and runs the Claude CLI (headless + terminal sessions)
lib/models.mjs           leader / sub-agent routing, presets, usage tracking
lib/texts.mjs            platform SEO rules, languages, prompts
lib/browser.mjs          Chrome (puppeteer-core): ChatGPT covers, live view, posting
lib/platform.mjs         clipboard, notifications, ffmpeg (per OS)
public/                  web UI (vanilla JS, i18n, icons, cover drawing)
.claude/agents/          sub-agent definitions (rewritten by the panel)
CLAUDE.md                rules for Claude inside a video session
jobs/<id>/               files of each job (not committed)
```

---

<div align="center">

**[AsanTek Digital](https://asantekdigital.com) & Tugay Özay ASAN**

The code is licensed under [MIT](LICENSE). See [TRADEMARK.md](TRADEMARK.md) for the name and logo, and [CONTRIBUTING.md](CONTRIBUTING.md) to help out.

</div>
