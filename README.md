<div align="center">

<img src="public/assets/apple-touch-icon.png" width="84" alt="AsanTek Digital">

# 🥚 Yumurta Kafa Video Paneli

**Bir konu yaz; Claude yumurta kafa stilinde 30–65 sn dikey video, kapak ve her platform için SEO uyumlu açıklama hazırlasın, sonra paylaşsın.**

İstersen **arayüzle** (localhost), istersen **konsoldan** kullan.

[Özellikler](#-özellikler) · [Kurulum](#-kurulum) · [Claude bağlantısı](#-claude-bağlantısı-zorunlu) · [Arayüzle kullanım](#️-arayüzle-kullanım) · [Konsoldan kullanım](#-konsoldan-kullanım) · [Modeller](#-lider-model-ve-düşük-kullanım) · [SSS](#-sık-sorulanlar)

<img src="docs/screenshots/01-yeni-video-koyu.jpg" alt="Yeni video ekranı" width="100%">

</div>

---

## ✨ Özellikler

| | |
|---|---|
| 🎬 **Video** | Claude Code'u [yumurta-stili](https://github.com/kodlaciz/yumurta-stili) skill'iyle başlatır: araştırma → senaryo → ses → sahne → kalite kontrol → final. İlerleme panelde canlı görünür. |
| 🔗 **Referans** *(opsiyonel)* | Bir GitHub reposu ya da referans video linki verirsen stili incelenir. Video yeniden yüklenmez. |
| #️⃣ **Açıklama + hashtag** | YouTube Shorts, Instagram Reels, TikTok, Facebook, X ve LinkedIn için her platformun kurallarına göre yazar. 17 dilde üretir; hashtagleri açıklamanın sonuna da ekler. |
| 🖼 **Kapak** | Panelde yumurta kafa stilinde çizer (9:16 / 16:9). Videodan kare alabilir ya da **ChatGPT'ye ürettirip canlı gösterebilir**. |
| 🚀 **Paylaşım** | Platformları Chrome'da sekme sekme açar, videoyu yükler, metni doldurur. İstersen paylaşımı ileri bir saate **planlar**. |
| 👑 **Lider model** | Opus planlar ve son kararı verir; mekanik işleri Sonnet'e ve Haiku'ya devreder. **Hangi model yüzde kaç kullanıldı, hangi işi yaptı** görünür. |
| 🎨 **Arayüz** | Koyu, açık ve **Türk** teması; 7 arayüz dili (TR, EN, AR, DE, FR, ES, ID). |
| ⌨️ **Konsol** | Arayüzdeki her şey `npm run cli` komutlarıyla da yapılabilir. |

<table>
<tr>
<td width="50%"><img src="docs/screenshots/02-dil-secici.jpg" alt="Dil seçici"><br><sub>Aranabilir dil ve platform seçicileri</sub></td>
<td width="50%"><img src="docs/screenshots/03-metinler.jpg" alt="Metinler"><br><sub>Her dil ve platform için açıklama + hashtag</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/04-kapak.jpg" alt="Kapak"><br><sub>Kapak stüdyosu (açık tema) + ChatGPT ile kapak</sub></td>
<td><img src="docs/screenshots/05-yayin.jpg" alt="Yayın"><br><sub>Önizleme, şimdi paylaş ya da planla</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/06-modeller.jpg" alt="Modeller"><br><sub>Lider model, profiller, görev dağılımı ve kullanım</sub></td>
<td><img src="docs/screenshots/07-turk-tema.jpg" alt="Türk teması"><br><sub>Türk teması</sub></td>
</tr>
</table>

---

## 📦 Kurulum

### Gerekenler

| Araç | Neden | Kontrol |
|---|---|---|
| [Node.js 18.17+](https://nodejs.org) | Panel | `node -v` |
| [Claude Code](https://claude.com/claude-code) | Video ve metin üretimi | `claude --version` |
| [Google Chrome](https://www.google.com/chrome/) | ChatGPT kapağı, paylaşım, video karesi yakalama | — |
| [ffmpeg](https://ffmpeg.org/download.html) | Video ve ses işleme | `ffmpeg -version` |
| git + Python 3 | Skill'i indirmek ve seslendirme zamanlaması | `git --version`, `python3 --version` |

### Adımlar

```bash
git clone https://github.com/tugayozayasan/yumurta-kafa-video-panel.git
cd yumurta-kafa-video-panel
npm run setup
npm start
```

`npm run setup` şunları yapar:

- npm paketlerini kurar.
- yumurta-stili skill'ini `~/.claude/skills/yumurta-stili` klasörüne indirir ve motorunu kurar.
- `.env` ve `config.json` dosyalarını oluşturur.
- Eksik araçları listeler.

Kurulumdan sonra tarayıcıda **http://localhost:4747** adresini aç.

Ortamı istediğin zaman denetlemek için:

```bash
npm run check
```

> Seslendirme zamanlaması için (bir kez):
>
> ```bash
> python3 -m venv ~/.venvs/yumurta && ~/.venvs/yumurta/bin/pip install -r ~/.claude/skills/yumurta-stili/requirements.txt
> ```

---

## 🔑 Claude bağlantısı (zorunlu)

Panel kendi yapay zekâsını içermez. Bütün işi bilgisayarındaki **Claude Code CLI** (`claude` komutu) yapar, panel bu komutu çalıştırır. Repoyu indiren herkesin bu bağlantıyı **bir kez** kurması gerekir.

### 1. Claude Code'u kur

**macOS / Linux:**

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

**Windows (PowerShell):**

```powershell
irm https://claude.ai/install.ps1 | iex
```

**Node ile (her sistemde):**

```bash
npm install -g @anthropic-ai/claude-code
```

### 2. Giriş yap — üç yoldan birini seç

**A) Claude aboneliğiyle (Pro / Max / Team / Enterprise) — önerilen**

```bash
claude
```

Açılan ekranda tarayıcıdan giriş yap, sonra `/exit` ile çık. Giriş bilgisi bilgisayarda saklanır; panel onu kullanır.

**B) Anthropic API anahtarıyla (kullandıkça öde)**

[console.anthropic.com](https://console.anthropic.com) adresinden bir anahtar al ve `.env` dosyasına ekle:

```ini
ANTHROPIC_API_KEY=sk-ant-...
```

**C) Sunucu veya başsız makine için uzun ömürlü token**

```bash
claude setup-token
```

Çıkan token'ı `.env` dosyasına ekle:

```ini
CLAUDE_CODE_OAUTH_TOKEN=...
```

> ⚠️ `.env` dosyası git'e girmez (`.gitignore`). Anahtarını ya da token'ını kimseyle paylaşma ve repoya ekleme.

### 3. Bağlantıyı doğrula

```bash
claude -p "merhaba"
```

Bir cevap geliyorsa bağlantı tamam. Panelde de üst bardaki **Claude** noktası yeşil olur.

> 💡 **Claude'u yalnızca masaüstü uygulamasından kullanıyorsan** CLI'ye ayrıca giriş yapman gerekir. Aksi hâlde panel `Not logged in` hatası verir. Hata çıktığında panelde **🔑 Claude'a giriş yap** düğmesine bas (bir terminal açar) ya da yukarıdaki `claude` komutunu çalıştır.
>
> `claude` komutu PATH'te değilse yolunu `.env` dosyasına yaz: `CLAUDE_BIN=/tam/yol/claude`

---

## 🖥️ Arayüzle kullanım

1. **Yeni video:** hikâyeni yaz (zorunlu). İstersen *Referans videodan* veya *GitHub stilinden* sekmesiyle bir link ekle. Süreyi, dilleri ve platformları seç, **Videoyu oluştur**'a bas.
2. **Metinler:** başlık, açıklama ve hashtagler her dil ve platform için üretilir. Düzenleyip kaydedebilir ya da kopyalayabilirsin.
3. **Kapak:** kapağı panelde çiz ya da **ChatGPT'de üret**'e bas. Panelin Chrome penceresi açılır ve sağ altta canlı izlersin.
4. **Video:** **Claude'u başlat** dediğinde lider modelle bir terminal açılır. İlerleme yüzde ve aşama olarak panelde görünür.
5. **Yayın:** platformları seç. **Şimdi paylaş** Chrome'da sekmeleri açar, videoyu yükler ve metni doldurur. **Planla** ile ileri bir saat seçebilirsin.
6. **Modeller:** lider modeli ve görev dağılımını seç; kullanım yüzdelerini gör.

### Chrome erişimi (tek seferlik izin)

ChatGPT kapağı ve paylaşım için panel **kendine ait ayrı bir Chrome profili** kullanır (`~/.video-panel/chrome-profile`).

- İlk kullanımda senden izin ister. Bu izin kalıcıdır; **Ayarlar**'dan geri alınabilir.
- ChatGPT, YouTube, Instagram ve diğer hesaplarına bu pencerede **bir kez kendin** giriş yaparsın; profil girişlerini hatırlar.
- Panel şifre yazmaz.
- Varsayılan olarak son **Paylaş** tıklaması sende kalır. "Son düğmeye de bas (deneysel)" seçeneği bu tıklamayı da yapar.

---

## ⌨️ Konsoldan kullanım

Arayüz istemeyenler her şeyi terminalden yapabilir. Panel sunucusu kapalıysa komut onu arka planda kendisi başlatır.

```bash
npm run cli -- yardim
```

```bash
# 1) yeni iş (metinler de üretilmeye başlar)
npm run cli -- yeni "Hz. Yunus ve balık" --diller tr,en,ar --platformlar youtube,instagram,tiktok --sure 45

# 2) işler ve durum
npm run cli -- liste
npm run cli -- durum <id> --izle

# 3) açıklama + hashtag
npm run cli -- metinler <id> --dil tr        # ya da --json

# 4) video: Claude bu terminalde çalışır
npm run cli -- video <id> --burada

# 5) kapak (ChatGPT, panelin Chrome'u) ve paylaşım
npm run cli -- kapak <id> --chatgpt --izin
npm run cli -- paylas <id> --platformlar youtube,x --zaman 2026-12-01T20:00

# 6) modeller ve kullanım
npm run cli -- modeller --profil ekonomik
npm run cli -- kullanim

# arayüzü aç / arka plandaki sunucuyu durdur
npm run cli -- arayuz
npm run cli -- dur
```

Kısa yol: `npm link` komutundan sonra her yerden `yumurta-panel yeni "konu"` yazabilirsin.

---

## 👑 Lider model ve düşük kullanım

- **Lider:** varsayılan `opus` takma adıdır, yani her zaman en yeni Opus. Bugün bu Opus 5.5; Opus 5.6 çıktığında başka bir ayar yapmadan o kullanılır.
- Lider planlar, senaryoyu yazar, son kararı ve son kalite kontrolünü verir. Mekanik işleri `.claude/agents/` altındaki alt ajanlara devreder.
- Lider ve her görev için 18 modelden biri seçilebilir: Opus 5.6 / 5.5 / 5 / 4.8 / 4.7 / 4.6, Fable 5.2 / 5.1 / 5 (ek kredi), Sonnet 5.5 / 5 / 4.6, Haiku 5.5 / 4.5 ve her ailenin "en yeni" takma adı. Listede olmayan bir model kimliği de yazılabilir.

| Profil | Lider | Yardımcılar | Kullanım |
|---|---|---|---|
| **Ekonomik** | Sonnet | çoğu Haiku | ●○○○○ |
| **Dengeli** *(önerilen)* | Opus | Sonnet + Haiku | ●●●○○ |
| **Kalite** | Opus | ağır işlerde Opus | ●●●●● |

| Ajan | Dengeli profilde | İş |
|---|---|---|
| 👑 lider | opus | Plan, senaryo, son karar, son kalite kontrol |
| `arastirmaci` | sonnet | Olgu doğrulama, referans analizi |
| `sahne-kurucu` | sonnet | story.js set, ışık ve kamera kodu |
| `kare-kontrol` | sonnet | Kare kare kalite kontrolü |
| `seo-yazar` | sonnet | Açıklama ve hashtagler |
| `cevirmen` | haiku | Seslendirme metni çevirisi |
| `ses-iscisi` | claude-haiku-4-5 | Whisper zamanlama, miks, ffmpeg |
| `durum-yazici` | claude-haiku-4-5 | İlerleme notları |

**Kullanım takibi:** panel her video oturumunu bir `--session-id` ile başlatır. Ardından Claude Code'un oturum kayıtlarını (`~/.claude/projects/…`) okur ve her modelin token payını yüzde olarak, yaptığı işlerle birlikte gösterir.

---

## ⚙️ Ayarlar

**Panel → Ayarlar** (değerler `config.json` dosyasına yazılır):

- **Varsayılan çağrı/link:** her açıklamaya eklenir.
- **Sabit kurallarım:** her video isteminin içine eklenir (tasvir kuralları, seslendirme sesi, video sonu kartı vb.).
- **Skill klasörü.**
- **Chrome erişimi.**

**`.env` dosyası** (hepsi isteğe bağlı):

```ini
PORT=4747
CLAUDE_BIN=           # claude bulunamazsa
CHROME_PATH=          # Chrome bulunamazsa
FFMPEG=               # ffmpeg bulunamazsa
YUMURTA_SKILL=        # skill başka bir yerdeyse
JOBS_DIR=             # işlerin klasörü (varsayılan ./jobs)
ANTHROPIC_API_KEY=    # yol B
```

Skill'in başka bir fork'unu kurmak için:

```bash
YUMURTA_REPO=<git-url> npm run setup
```

README görsellerini yeniden üretmek için (panel açıkken):

```bash
npm run screenshots
```

---

## ❓ Sık sorulanlar

<details><summary><b>“Not logged in · Please run /login” hatası</b></summary>

Claude Code CLI'ye giriş yapılmamış. Bir terminalde `claude` çalıştırıp giriş yap ya da [Claude bağlantısı](#-claude-bağlantısı-zorunlu) bölümündeki B veya C yolunu kullan. Sonra panelde **Yeniden üret**'e bas.
</details>

<details><summary><b>Terminal açılmadı</b></summary>

Panel bir terminal bulamazsa çalıştırılacak komutu ekranda gösterir; onu kendin çalıştır. Alternatif olarak `npm run cli -- video <id> --burada` komutu Claude'u bulunduğun terminalde başlatır.
</details>

<details><summary><b>Paylaşım bir platformda yarıda kaldı</b></summary>

Platform arayüzleri sık değişir. Otomatik adım tamamlanamazsa açıklama panoya kopyalanır ve sekmede elle devam edersin.
</details>

<details><summary><b>Planlı paylaşım çalışmadı</b></summary>

Panelin o saatte açık olması gerekir (`npm start` ya da `npm run cli -- arayuz`).
</details>

<details><summary><b>Hangi işletim sistemlerinde çalışır?</b></summary>

macOS, Linux ve Windows. Video oturumu macOS'ta Terminal'de, Linux'ta bulunan ilk terminal uygulamasında, Windows'ta PowerShell'de açılır.
</details>

---

## 🗂 Klasörler

```
server.mjs            HTTP sunucu + API (yalnızca 127.0.0.1)
scripts/cli.mjs       konsol modu
scripts/setup.mjs     kurulum / ortam kontrolü
scripts/screenshots.mjs  README görselleri
lib/claude.mjs        Claude CLI bulma, headless çağrı, terminal oturumu
lib/models.mjs        lider/alt ajan düzeni, profiller, kullanım takibi
lib/texts.mjs         platform SEO kuralları, diller, istem
lib/browser.mjs       Chrome (puppeteer-core): ChatGPT kapağı, canlı yayın, paylaşım
lib/platform.mjs      pano, bildirim, ffmpeg (işletim sistemine göre)
public/               arayüz (vanilla JS, i18n, ikonlar, kapak çizimi)
.claude/agents/       alt ajan tanımları (panel yeniden yazar)
CLAUDE.md             video oturumundaki Claude için kurallar
jobs/<id>/            her işin dosyaları (git'e girmez)
```

---

<div align="center">

**[AsanTek Digital](https://asantekdigital.com) & Tugay Özay ASAN**

Kod [MIT](LICENSE) lisanslıdır. "AsanTek Digital" adı ve logosu (`public/assets/`) MIT kapsamında değildir.

</div>
