# 🥚 Yumurta Kafa Video Paneli

Claude ile çalışan, yerelde (localhost) açılan bir video üretim paneli. Bir konu yazarsın; panel **Claude Code**'u başlatıp yumurta kafa stilinde 30-65 sn dikey bir hikâye videosu ürettirir. Aynı anda her platform ve dil için SEO uyumlu açıklama ve hashtag yazar, kapak çizer ya da ChatGPT'ye çizdirir. Sonunda videoyu platformlarda sekme sekme açıp paylaşır ya da paylaşımı planlar.

> **AsanTek Digital & Tugay Özay ASAN** · [asantekdigital.com](https://asantekdigital.com)

## Ne yapar?

| Adım | İş |
|---|---|
| 1 · Kaynak *(opsiyonel)* | Referans GitHub reposu ya da video linki. Yalnızca stil incelemesi için kullanılır, video yeniden yüklenmez. |
| 2 · Hikâye *(zorunlu)* | Konu veya hikâye; platformlar, açıklama dilleri, video dilleri ve süre. |
| 3 · Metinler | YouTube Shorts, Instagram Reels, TikTok, Facebook, X ve LinkedIn için başlık, açıklama ve hashtag üretir. Her platformun SEO kurallarına uyar, seçilen her dilde yazar ve hashtagleri açıklamanın sonuna ekler. |
| 4 · Kapak | Panelde yumurta kafa stilinde 9:16 / 16:9 kapak çizer. Videodan kare alabilir ya da yüklediğin görseli arka plan yapar. |
| 4b · ChatGPT | Panelin kendi Chrome penceresinde ChatGPT'yi açar, istemi yazar, görseli **canlı** gösterir ve kaydeder (ücretsiz veya ücretli hesapla çalışır). |
| 5 · Video | Claude Code'u terminalde **lider modelle** başlatır. İlerleme (`status.json`) panelde canlı görünür. |
| 6 · Yayın | Her şeyi tek ekranda gösterir. Seçilen platformları Chrome'da sekme sekme açar, videoyu yükler ve metni doldurur. İstersen paylaşımı ileri bir saate planlarsın. |
| 7 · Modeller | Lider model seçimi, görevlerin hangi modele verildiği ve **hangi modelin yüzde kaç kullanıldığı, hangi işi yaptığı**. |

Arayüz 7 dilde (TR, EN, AR, DE, FR, ES, ID), içerik 17 dilde üretilebilir; diller aranabilir açılır listeden seçilir. Üç tema var: **Koyu** (varsayılan), **Açık** ve **Türk**.

## Lider model ve düşük kullanım

- **Lider:** varsayılan `opus` takma adı, yani her zaman en yeni Opus. Bugün bu Opus 5.5; Opus 5.6 çıktığında başka bir ayar yapmadan o kullanılır. Lider ve her görev için 18 modelden biri seçilebilir: Opus 5.6/5.5/5/4.8/4.7/4.6, Fable 5.2/5.1/5 (ek kredi), Sonnet 5.5/5/4.6, Haiku 5.5/4.5 ve her ailenin "en yeni" takma adı. Listede olmayan bir model kimliği de yazılabilir.
- **Hazır profiller:**
  - **Ekonomik:** Sonnet lider, işlerin çoğu Haiku'da.
  - **Dengeli (önerilen):** Opus lider; Sonnet ve Haiku yardımcı.
  - **Kalite:** ağır işlerde de Opus.
- Lider planlar, senaryoyu yazar, son kararı ve son kalite kontrolünü verir. Mekanik işleri `.claude/agents/` altındaki alt ajanlara devreder (Dengeli profil):

| Ajan | Model | İş |
|---|---|---|
| `arastirmaci` | sonnet | Olgu doğrulama, referans analizi |
| `sahne-kurucu` | sonnet | story.js set, ışık ve kamera kodu |
| `kare-kontrol` | sonnet | Kare kare kalite kontrolü |
| `seo-yazar` | sonnet | Açıklama ve hashtagler (panel de bu modeli kullanır) |
| `cevirmen` | haiku | Seslendirme metni çevirisi |
| `ses-iscisi` | claude-haiku-4-5 | Whisper zamanlama, miks, ffmpeg |
| `durum-yazici` | claude-haiku-4-5 | İlerleme notları |

- **Kullanım takibi:** panel her video oturumunu bir `--session-id` ile başlatır. Ardından Claude Code'un oturum kayıtlarını (`~/.claude/projects/…/*.jsonl`) ve alt ajan kayıtlarını okur. Her model için giriş, çıkış ve önbellek token'larını, toplamdaki yüzdesini ve yaptığı işleri gösterir. Bu bilgiler iş başına ve tüm işler için ayrı ayrı görünür.

## Kurulum

Gerekenler:

- **Node 18.17+**
- **[Claude Code](https://claude.com/claude-code)**: bu bilgisayarda bir kez `claude` komutuyla giriş yapılmış olmalı.
- **Google Chrome**
- **ffmpeg**
- **git** ve **Python 3** (skill'in ses araçları için)

```bash
git clone <bu-repo> video-panel && cd video-panel
npm run setup      # bağımlılıklar + yumurta-stili skill'i (~/.claude/skills/yumurta-stili) + .env/config.json
npm start          # → http://localhost:4747
```

`npm run check` yalnızca ortamı denetler. Yolları `.env` içinde verebilirsin: `CLAUDE_BIN`, `CHROME_PATH`, `FFMPEG`, `YUMURTA_SKILL`, `PORT`, `JOBS_DIR`. Skill'in başka bir fork'unu kurmak için `YUMURTA_REPO=<git-url> npm run setup` kullan.

macOS, Linux ve Windows'ta çalışır. Video oturumu macOS'ta Terminal'de, Linux'ta bulunan ilk terminalde, Windows'ta PowerShell'de açılır. Terminal açılamazsa panel çalıştırılacak komutu gösterir.

### "Not logged in" hatası

Panel `claude` CLI'yi kendi başına çalıştırır. Claude'u yalnızca masaüstü uygulamasından kullanıyorsan CLI'ye bir kez giriş yapman gerekir: panelde **🔑 Claude'a giriş yap**'a bas ya da bir terminalde `claude` çalıştır. Girişten sonra **Yeniden üret**'e bas.

## Chrome erişimi (tek seferlik izin)

ChatGPT kapağı ve paylaşım için panel **kendine ait ayrı bir Chrome profili** kullanır (`~/.video-panel/chrome-profile`). İlk kullanımda izin ister ve bu izin kalıcıdır; **Ayarlar**'dan geri alabilirsin. ChatGPT, YouTube, Instagram ve diğer hesaplara bu pencerede **bir kez kendin** giriş yaparsın, profil girişleri hatırlar. Panel şifre yazmaz, CAPTCHA geçmez.

Varsayılan davranışta panel videoyu yükler ve metni doldurur; son **Paylaş/Yayınla** tıklaması sende kalır. "Son düğmeye de bas (deneysel)" seçeneği YouTube, TikTok ve X'te bu tıklamayı da yapar. Platform arayüzleri sık değiştiği için bu seçenek bazen çalışmayabilir. Çalışmadığında açıklama panoya kopyalanır ve sekmede elle devam edersin.

Planlı paylaşımın zamanında çalışması için panelin o saatte açık olması gerekir.

## Ayarlar

- **Varsayılan çağrı/link:** her açıklamaya eklenir (ör. uygulama linkleri).
- **Sabit kurallarım:** her video isteminin içine eklenir (ör. tasvir kuralları, seslendirme sesi, video sonu kartı).
- **Skill klasörü:** varsayılan `~/.claude/skills/yumurta-stili`.

`config.json` ve `jobs/` kişiseldir ve git'e girmez (`.gitignore`).

## Klasörler

```
server.mjs            HTTP sunucu + API (yalnızca 127.0.0.1)
lib/claude.mjs        Claude CLI bulma, headless çağrı, terminal oturumu
lib/models.mjs        lider/alt ajan düzeni, .claude/agents üretimi, kullanım takibi
lib/texts.mjs         platform SEO kuralları, diller, istem, şablon yedeği
lib/browser.mjs       Chrome (puppeteer-core): ChatGPT kapağı, canlı yayın, paylaşım
lib/platform.mjs      pano, bildirim, ffmpeg (işletim sistemine göre)
public/               arayüz (vanilla JS, i18n, kapak çizimi)
.claude/agents/       alt ajan tanımları (panel yeniden yazar)
CLAUDE.md             video oturumundaki Claude için kurallar
jobs/<id>/            her işin dosyaları: job.json, status.json, texts.json, out/*.mp4, kapak-*.png
```

## Lisans

Kod [MIT](LICENSE). "AsanTek Digital" adı ve logosu (`public/assets/`) AsanTek Digital'e aittir ve MIT kapsamında değildir. Fork'larda kendi logonu kullan. yumurta-stili skill'i kendi deposundaki lisansa tabidir.
