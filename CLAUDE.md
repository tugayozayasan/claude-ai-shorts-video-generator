# Yumurta Kafa Video Paneli — Claude için notlar

Bu klasör yerel bir panel (`npm start` → http://localhost:4747). Panel her video için `jobs/<iş-id>/` klasörü açar ve Claude Code'u bu klasörde, lider modelle (`--model`, varsayılan `opus`) başlatır.

## Bir işi yürütürken

- İş tanımı: `jobs/<id>/job.json` (konu, referans kaynak, diller, platformlar, süre, notlar).
- Videoyu `yumurta-stili` skill'iyle üret (yolu istemde yazılıdır; `--add-dir` ile erişimin var).
- İlerlemeyi `jobs/<id>/status.json` dosyasına yaz; panel bunu canlı gösterir:
  `{"stage":"arastirma|senaryo|ses|sahne|kareler|kontrol|ses-miksi|final|bitti|hata","percent":0-100,"message":"…","log":[…],"tasks":[{"task","agent","model","at"}]}`
- Çıktılar: `jobs/<id>/out/<dil>.mp4`, `jobs/<id>/out/qa.jpg`, `jobs/<id>/out/kapak-kare-*.png`, `jobs/<id>/SCRIPT.md`.
- Sosyal medya metinlerini panel üretir; dokunma (`texts.json`).

## Lider model ve alt ajanlar

Sen liderin: plan, senaryo, son kararlar ve son kalite kontrolü sende. Mekanik işleri `.claude/agents/` altındaki ajanlara devret (`arastirmaci`, `sahne-kurucu`, `kare-kontrol`, `seo-yazar`, `cevirmen`, `ses-iscisi`, `durum-yazici`). Bu dosyaları panel, Ayarlar → Modeller'deki seçime göre yeniden yazar; elle düzenleme kalıcı olmaz. Her devri `status.json` → `tasks` dizisine yaz. Ajan raporlarını kareye bakmadan "tamam" sayma.

## Kurallar

- Referans videolar yalnızca çalışma malzemesidir: yeniden yükleme, adını anma.
- Olgular kaynakla doğrulanır; kaynaklar çelişirse rakam verme.
- Kullanıcının sabit kuralları (panel Ayarlar → "Sabit kurallarım") istemin içinde gelir; onlara uy.
