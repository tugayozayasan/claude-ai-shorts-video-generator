<div align="center">

[English](README.md) · **🌐 Türkçe**

<img src="public/assets/apple-touch-icon.png" width="84" alt="AsanTek Digital">

# Yapay Zekâ Shorts Video Üretici — Claude ile

### Hikâyeni YouTube Shorts, Instagram Reels ve TikTok için dikey videoya dönüştür; SEO açıklama, hashtag ve kapakla birlikte paylaş

Stilini seç: yumurta kafa, silüet, 3B karikatür ya da blok kafa (ya da kendi stilini ekle). Panel **tarayıcıda (localhost arayüzü)** ya da **terminalde (konsol/CLI)** çalışır; yapay zekâ işini **Claude Code** yapar.

[Özellikler](#-özellikler) · [Hızlı başlangıç](#-hızlı-başlangıç--teknik-bilgi-gerekmez) · [Stiller](#-stiller) · [Kurulum](#-kurulum-elle) · [Claude bağlantısı](#-claude-bağlantısı-zorunlu) · [Arayüz](#️-arayüzle-kullanım) · [Konsol](#️-konsoldan-kullanım) · [Modeller](#-lider-model-ve-düşük-kullanım) · [SSS](#-sık-sorulanlar)

<img src="docs/screenshots/tr/01-new-video.jpg" alt="Yeni video ekranı" width="100%">

</div>

---

## ✨ Özellikler

| | |
|---|---|
| 🎬 **Yapay zekâ ile video** | Claude Code, [yumurta-stili](https://github.com/kodlaciz/yumurta-stili) skill'iyle 30–65 sn'lik dikey bir hikâye videosu üretir. Adımlar sırasıyla araştırma, senaryo, seslendirme, sahne, kalite kontrol ve finaldir. İlerleme panelde canlı görünür. |
| 🔗 **Referans** *(opsiyonel)* | Bir GitHub reposu ya da referans video linki verirsen stili incelenir. Referans video yeniden yüklenmez. |
| #️⃣ **SEO açıklama ve hashtag** | YouTube Shorts, Instagram Reels, TikTok, Facebook, X ve LinkedIn için başlık, açıklama ve hashtag yazar. Her platformun kurallarına uyar, 17 dilde üretir ve hashtagleri açıklamanın sonuna da ekler. |
| 🖼 **Kapak** | Panelde yumurta kafa stilinde kapak çizer (9:16 / 16:9). Videodan kare alabilir ya da kapağı **ChatGPT'ye ürettirip canlı gösterebilir**. |
| 🚀 **Paylaşım ve planlama** | Platformları Chrome'da sekme sekme açar, videoyu yükler ve metni doldurur. İstersen paylaşımı ileri bir saate **planlar**. |
| 👑 **Lider model** | Opus planlar ve son kararı verir. Kullanımı düşük tutmak için mekanik işleri Sonnet ve Haiku'ya devreder. Panelde **hangi modelin yüzde kaç kullanıldığı ve hangi işi yaptığı** görünür. |
| 🎨 **Arayüz** | Koyu, açık ve **Türk** teması; 7 arayüz dili (EN, TR, AR, DE, FR, ES, ID). |
| 🎨 **Stiller** | Video için bir stil seçersin. Her stil kartında örnek bir görsel ve örnek videoyu oynatan bir ▶ düğmesi var. Kendi stillerini de ekleyebilirsin. |
| 🧰 **Kurulum sihirbazı** | Bütün gereksinimleri kontrol eder, eksikleri tek tıkla kurar ve Claude bağlantısını test eder. |
| ⌨️ **Konsol** | Arayüzdeki her şey `npm run cli` komutlarıyla da yapılabilir. |

<table>
<tr>
<td width="50%"><img src="docs/screenshots/tr/02-language-picker.jpg" alt="Dil seçici"><br><sub>Aranabilir dil ve platform seçicileri</sub></td>
<td width="50%"><img src="docs/screenshots/tr/03-captions.jpg" alt="Metinler"><br><sub>Her dil ve platform için açıklama ve hashtag</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/tr/04-cover.jpg" alt="Kapak"><br><sub>Kapak stüdyosu (açık tema) ve ChatGPT ile kapak</sub></td>
<td><img src="docs/screenshots/tr/05-publish.jpg" alt="Yayın"><br><sub>Önizleme; şimdi paylaş ya da planla</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/tr/06-models.jpg" alt="Modeller"><br><sub>Lider model, profiller, görev dağılımı ve kullanım</sub></td>
<td><img src="docs/screenshots/tr/07-turkish-theme.jpg" alt="Türk teması"><br><sub>Türk teması</sub></td>
</tr>
</table>

---

## 🚀 Hızlı başlangıç — teknik bilgi gerekmez

1. Projeyi indir: GitHub'da **Code → Download ZIP**'e bas ve ZIP'i aç. git kullanıyorsan `git clone` da olur.
2. Bilgisayarına uygun başlatma dosyasına **çift tıkla**:

   | Bilgisayar | Dosya |
   |---|---|
   | 🍎 macOS | `start-mac.command` |
   | 🪟 Windows | `start-windows.bat` |
   | 🐧 Linux | `start-linux.sh` |

   Node.js yoksa başlatıcı onu kurar (macOS'ta Homebrew, Windows'ta winget ile). Kuramazsa indirme sayfasını açar.
3. Panel tarayıcıda **Kurulum** sayfasında açılır. Bütün gereksinimler kontrol edilir; **Eksiklerin hepsini kur**'a, ardından Claude'u bağlamak için **Giriş yap**'a bas.
4. Zorunlu maddelerin hepsi yeşil olunca **Yeni video** sayfasına geç.

> 🍎 macOS'ta `start-mac.command` dosyasını ilk açtığında "tanımlanamayan geliştirici" uyarısı çıkabilir. Dosyaya sağ tıkla → **Aç** → **Aç**. Bunu yalnızca bir kez yapman gerekir.

<img src="docs/screenshots/tr/08-setup.jpg" alt="Kurulum sihirbazı" width="100%">

**Kurulum sayfasının kontrol ettikleri**

- Node.js ve panelin paketleri
- Claude Code ve giriş yapılıp yapılmadığı (tek tıkla test edilir)
- Git, ffmpeg, Python
- Stil skill'leri ve ses araçları
- Google Chrome (opsiyonel)

Her madde üç yoldan biriyle kurulur:

- **Kur** düğmesi kurulumu orada yapar; günlüğü panelde izlersin.
- Şifre isteyen kurulumlar (örneğin Linux'ta `sudo apt-get`) bir terminal penceresi açar.
- Otomatik kurulamayanlar için indirme sayfası açılır.

Aynı kontrolün konsol karşılığı:

```bash
npm run cli -- kurulum             # kontrol et
npm run cli -- kurulum --install   # eksikleri kur
```

---

## 🎨 Stiller

Her video bir **stilde** üretilir. Stili **Yeni video** sayfasında seçersin; stil kartındaki ▶ düğmesi örnek videoyu oynatır.

<table><tr>
<td width="50%"><img src="docs/screenshots/tr/09-style-picker.jpg" alt="Stil seçici"><br><sub>Örnek görselli stil kartları</sub></td>
<td width="50%"><img src="docs/screenshots/tr/10-style-preview.jpg" alt="Stil önizleme"><br><sub>▶ örnek videoyu oynatır</sub></td>
</tr></table>

**Hazır gelen stiller** (Kurulum sayfasından tek tıkla kurulur):

| | Stil | Format | Skill | Örnek |
|---|---|---|---|---|
| <img src="styles/yumurta-kafa/poster.jpg" width="90"> | 🥚 **Yumurta kafa**: doygun 3B dünyada düz beyaz yumurta kafalı karakterler, tek kelimelik altyazılar | 9:16 | [kodlaciz/yumurta-stili](https://github.com/kodlaciz/yumurta-stili) | [▶ video](styles/yumurta-kafa/preview.mp4) |
| <img src="styles/siluet/poster.jpg" width="90"> | 🌙 **Silüet**: siyah çöp adamlar, sıcak kenar ışığı ve sinema bantlarıyla sinematik "Ya … olsaydı?" filmleri | 16:9 | [kodlaciz/siluet-stili](https://github.com/kodlaciz/siluet-stili) | panelde ▶ (skill'in örneği) |
| <img src="styles/blok/poster.jpg" width="90"> | 🧊 **3B karikatür**: ışıklı 3B setlerde riglenmiş 3B karikatür insanlar, kelime kelime altyazı | 9:16 | [thuann-vn/claude-3d-animated-shorts](https://github.com/thuann-vn/claude-3d-animated-shorts) | — |
| <img src="styles/blok-kafa/poster.jpg" width="90"> | 🟫 **Blok kafa**: blok dünyada küp kafalı, 8×8 piksel yüzlü voksel insanlar, tek kelimelik altyazı | 9:16 | [thuann-vn/claude-3d-animated-shorts](https://github.com/thuann-vn/claude-3d-animated-shorts) + bu reponun `styles/blok-kafa/overlay` klasörü | [▶ video](styles/blok-kafa/preview.mp4) |

**Stil ekleme.** Stil, Claude'a o görünüşü nasıl üreteceğini öğreten bir Claude Code **skill**'idir: içinde `SKILL.md` bulunan bir klasör. Panelde **Yeni video → Stil ekle** ile eklersin. Bir ad, skill (`~/.claude/skills` altındaki klasör adı, tam yol ya da tek tıkla kurulum için bir git reposu), örnek bir görsel ve istersen örnek bir video verirsin.

Elle de ekleyebilirsin: `styles/<id>/style.json` dosyasını oluştur.

```json
{
  "name": { "en": "Paper cut", "tr": "Kâğıt kesik" },
  "description": { "en": "…", "tr": "…" },
  "skill": "paper-cut-skill",
  "repo": "https://github.com/sen/paper-cut-skill.git",
  "preview": { "image": "poster.jpg", "video": "preview.mp4" },
  "prompt": "Claude için ek talimat (opsiyonel)"
}
```

Konsoldan: `npm run cli -- stiller` stilleri listeler, `npm run cli -- yeni "konu" --stil paper-cut` o stili kullanır.

---

## 📦 Kurulum (elle)

### Gerekenler

| Araç | Neden | Kontrol |
|---|---|---|
| [Node.js 18.17+](https://nodejs.org) | Panel | `node -v` |
| [Claude Code](https://claude.com/claude-code) | Video ve metin üretimi | `claude --version` |
| [Google Chrome](https://www.google.com/chrome/) | ChatGPT kapağı ve paylaşım | — |
| [ffmpeg](https://ffmpeg.org/download.html) | Video ve ses işleme | `ffmpeg -version` |
| git + Python 3 | Skill'i indirmek ve seslendirme zamanlaması | `git --version`, `python3 --version` |

### Adımlar

```bash
git clone https://github.com/tugayozayasan/claude-ai-shorts-video-generator.git
cd claude-ai-shorts-video-generator
npm run setup
npm start
```

`npm run setup` şunları yapar:

- npm paketlerini kurar;
- yumurta-stili skill'ini `~/.claude/skills/yumurta-stili` klasörüne indirir ve motorunu kurar;
- `.env` ve `config.json` dosyalarını oluşturur;
- eksik araçları listeler.

`npm start` çalışırken tarayıcıda **http://localhost:4747** adresini aç. Arayüz İngilizce açılır; sağ üstteki 🌐 menüsünden Türkçe'yi seçebilirsin.

Ortamı istediğin zaman denetlemek için:

```bash
npm run check
```

Seslendirme araçları için şunu bir kez çalıştır:

```bash
python3 -m venv ~/.venvs/yumurta && ~/.venvs/yumurta/bin/pip install -r ~/.claude/skills/yumurta-stili/requirements.txt
```

---

## 🔑 Claude bağlantısı (zorunlu)

Panelin kendi yapay zekâsı yoktur. Bütün işi bilgisayarındaki **Claude Code CLI** (`claude` komutu) yapar; panel bu komutu çalıştırır. Repoyu indiren herkesin bu bağlantıyı **bir kez** kurması gerekir.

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

Açılan tarayıcı penceresinden giriş yap, sonra `/exit` yaz. Panel bu kayıtlı girişi kullanır.

**B) Anthropic API anahtarıyla (kullandıkça öde)**

[console.anthropic.com](https://console.anthropic.com) adresinden bir anahtar al ve `.env` dosyasına ekle:

```ini
ANTHROPIC_API_KEY=sk-ant-...
```

**C) Sunucu veya başsız (ekransız) makine için uzun ömürlü token**

```bash
claude setup-token
```

Çıkan token'ı `.env` dosyasına ekle:

```ini
CLAUDE_CODE_OAUTH_TOKEN=...
```

> ⚠️ `.env` dosyası git'e girmez (`.gitignore` içinde). Anahtarını ya da token'ını kimseyle paylaşma ve repoya ekleme.

### 3. Bağlantıyı doğrula

```bash
claude -p "merhaba"
```

Bir cevap geliyorsa bağlantı çalışıyor. Panelde de üst bardaki **Claude** noktası yeşil olur.

> 💡 **Claude'u yalnızca masaüstü uygulamasından kullanıyorsan** da CLI'ye bir kez giriş yapman gerekir. Aksi hâlde panel `Not logged in` hatası verir. Bu durumda paneldeki **🔑 Claude'a giriş yap** düğmesine bas (bir terminal açar) ya da `claude` komutunu kendin çalıştır.
>
> `claude` komutu PATH'te değilse yolunu `.env` dosyasına yaz: `CLAUDE_BIN=/tam/yol/claude`

---

## 🖥️ Arayüzle kullanım

1. **Yeni video:** hikâyeni yaz (zorunlu). İstersen *Referans videodan* veya *GitHub stilinden* sekmesiyle bir link ekle. Süreyi, dilleri ve platformları seç, sonra **Videoyu oluştur**'a bas.
2. **Metinler:** başlık, açıklama ve hashtagler her dil ve platform için yazılır. Düzenleyebilir, kaydedebilir ya da kopyalayabilirsin.
3. **Kapak:** kapağı panelde çiz ya da **ChatGPT'de üret**'e bas. Panelin Chrome penceresi açılır; sağ alt köşeden canlı izlersin.
4. **Video:** **Claude'u başlat** dediğinde lider modelle bir terminal açılır. İlerleme panelde yüzde ve aşama olarak görünür.
5. **Yayın:** platformları seç. **Şimdi paylaş** Chrome'da sekmeleri açar, videoyu yükler ve metni doldurur. **Planla** ile paylaşım seçtiğin saatte yapılır.
6. **Modeller:** lider modeli ve görev dağılımını seç; her modelin kullanım payını gör.

### Chrome erişimi (tek seferlik izin)

ChatGPT kapağı ve paylaşım için panel **kendine ait ayrı bir Chrome profili** kullanır (`~/.video-panel/chrome-profile`).

- Panel izni bir kez ister. İzin kalıcıdır; **Ayarlar**'dan geri alabilirsin.
- ChatGPT, YouTube, Instagram ve diğer hesaplarına bu pencerede **bir kez kendin** giriş yaparsın; profil girişlerini hatırlar.
- Panel şifre yazmaz.
- Varsayılan olarak son **Paylaş** tıklaması sende kalır. "Son düğmeye de bas (deneysel)" seçeneği bu tıklamayı senin yerine yapar.

---

## ⌨️ Konsoldan kullanım

Arayüzü kullanmak zorunda değilsin; her adım terminalden de yapılabilir. Panel sunucusu kapalıysa komut onu arka planda kendisi başlatır. Komutlar İngilizcedir; Türkçe karşılıkları da çalışır (`yeni`, `liste`, `durum`, `metinler`, `kapak`, `paylas`, `modeller`, `kullanim`, `arayuz`, `dur`, `--diller`, `--burada` …).

```bash
npm run cli -- help
```

```bash
# 1) yeni iş (metinler de hemen üretilmeye başlar)
npm run cli -- yeni "Hz. Yunus ve balık" --diller tr,en,ar --platformlar youtube,instagram,tiktok --sure 45

# 2) işler ve ilerleme
npm run cli -- liste
npm run cli -- durum <id> --izle

# 3) açıklama + hashtag
npm run cli -- metinler <id> --dil tr      # ya da --json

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

Kısa yol: `npm link` komutundan sonra her yerden `ai-shorts yeni "konu"` yazabilirsin.

---

## 👑 Lider model ve düşük kullanım

- **Lider:** varsayılan `opus` takma adıdır, yani her zaman en yeni Opus kullanılır. Bugün bu Opus 5.5; Opus 5.6 çıktığında senin bir şey yapmana gerek kalmadan o kullanılır.
- Lider planlar, senaryoyu yazar, son kararları verir ve son kalite kontrolünü yapar. Mekanik işleri `.claude/agents/` altındaki alt ajanlara devreder.
- Lider ve her görev için 18 modelden biri seçilebilir: Opus 5.6 / 5.5 / 5 / 4.8 / 4.7 / 4.6, Fable 5.2 / 5.1 / 5 (ek kredi), Sonnet 5.5 / 5 / 4.6, Haiku 5.5 / 4.5 ve her ailenin "en yeni" takma adı. Listede olmayan bir model kimliğini de yazabilirsin.

| Profil | Lider | Yardımcılar | Kullanım |
|---|---|---|---|
| **Ekonomik** | Sonnet | çoğu Haiku | ●○○○○ |
| **Dengeli** *(önerilen)* | Opus | Sonnet + Haiku | ●●●○○ |
| **Kalite** | Opus | ağır işlerde Opus | ●●●●● |

| Ajan | Dengeli profilde | İş |
|---|---|---|
| 👑 lider | opus | Plan, senaryo, son karar, son kalite kontrol |
| `arastirmaci` | sonnet | Olgu doğrulama, referans analizi |
| `sahne-kurucu` | sonnet | story.js'te sahne, ışık ve kamera kodu |
| `kare-kontrol` | sonnet | Kare kare kalite kontrolü |
| `seo-yazar` | sonnet | Açıklama ve hashtagler |
| `cevirmen` | haiku | Seslendirme metni çevirisi |
| `ses-iscisi` | claude-haiku-4-5 | Whisper zamanlama, miks, ffmpeg |
| `durum-yazici` | claude-haiku-4-5 | İlerleme notları |

**Kullanım takibi:** her video oturumu bilinen bir `--session-id` ile başlatılır. Panel, Claude Code'un oturum kayıtlarını (`~/.claude/projects/…`) okuyarak her modelin token payını ve yaptığı işleri gösterir.

---

## ⚙️ Ayarlar

**Panel → Ayarlar** (değerler `config.json` dosyasına kaydedilir):

- **Varsayılan çağrı/link:** her açıklamaya eklenir.
- **Sabit kurallarım:** her video isteminin içine eklenir.
- **Skill klasörü.**
- **Chrome erişimi.**

**`.env`** (hepsi isteğe bağlı):

```ini
PORT=4747
CLAUDE_BIN=           # claude bulunamazsa
CHROME_PATH=          # Chrome bulunamazsa
FFMPEG=               # ffmpeg bulunamazsa
YUMURTA_SKILL=        # skill başka bir yerdeyse
JOBS_DIR=             # işlerin klasörü (varsayılan ./jobs)
ANTHROPIC_API_KEY=    # B yolu
CLAUDE_CODE_OAUTH_TOKEN=  # C yolu
```

Skill'in kendi fork'unu kurmak için:

```bash
YUMURTA_REPO=<git-url> npm run setup
```

README görsellerini yeniden üretmek için (panel çalışırken):

```bash
npm run screenshots
```

---

## ❓ Sık sorulanlar

<details><summary><b>"Not logged in · Please run /login" hatası</b></summary>

Claude Code CLI'ye giriş yapılmamış. `claude` komutunu bir kez çalıştırıp giriş yap ya da [Claude bağlantısı](#-claude-bağlantısı-zorunlu) bölümündeki B veya C yolunu kullan. Ardından **Yeniden üret**'e bas.
</details>

<details><summary><b>Terminal açılmadı</b></summary>

Panel bir terminal uygulaması bulamazsa çalıştırman gereken komutu ekranda gösterir. Claude'u bulunduğun terminalde başlatmak için şunu da kullanabilirsin: `npm run cli -- video <id> --burada`.
</details>

<details><summary><b>Paylaşım bir platformda yarıda kaldı</b></summary>

Platform sayfaları sık değişir. Otomatik bir adım tamamlanamazsa açıklama panoya kopyalanır; o sekmede elle devam edersin.
</details>

<details><summary><b>Planlı paylaşım yapılmadı</b></summary>

Panelin planlanan saatte çalışıyor olması gerekir (`npm start` ya da `npm run cli -- arayuz`).
</details>

<details><summary><b>Hangi işletim sistemlerinde çalışır?</b></summary>

macOS, Linux ve Windows. Video oturumu macOS'ta Terminal'de, Linux'ta bulunan ilk terminal uygulamasında, Windows'ta PowerShell'de açılır.
</details>

---

<div align="center">

**[AsanTek Digital](https://asantekdigital.com) & Tugay Özay ASAN**

Kod [MIT](LICENSE) lisanslıdır. Ad ve logo için [TRADEMARK.md](TRADEMARK.md), katkı için [CONTRIBUTING.md](CONTRIBUTING.md) dosyasına bakın.

</div>
