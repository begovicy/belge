# Belge

**PDF çalışma alanı — birleştir, sırala, döndür, yeni PDF oluştur.**

Türkiye'de öğrencilerin, çalışanların ve ev kullanıcılarının PDF düzenleme işlerini ücretsiz ve kendi cihazında yapabilmesi için geliştirilmiş açık kaynaklı bir uygulama. Orijinal dosyalar değiştirilmez; sayfalar görsel olarak düzenlenir.

[![Çalışan uygulama, gerçek ekran kayıtları](docs/demo.gif)](docs/demo.mp4)

[MP4](docs/demo.mp4) · [Tam ekran](docs/workspace.png)

## Kurulum

Python 3.11+ gerekir. Kaynak ZIP dosyasını indirip çıkartın. Terminali bu klasörde açın:

~~~sh
python -m venv .venv
# Windows PowerShell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe server.py
~~~

macOS/Linux: yukarıdaki Python komutlarında `.venv/bin/python` kullanın. Kurulum sırasında bağımlılıklar indirilir. Sonrasında uygulama internet bağlantısı gerektirmez. Tarayıcı otomatik açılır; aksi halde terminaldeki 127.0.0.1 adresine gidin. Kapatmak için terminalde Ctrl+C.

## 0.3 / Odak stüdyosu

![Odak görünümü](docs/focus.png)

Belge düzenleme ile büyük sayfa incelemesi arasında tek tuşla geçiş. Odak görünümünde seçili PDF sayfası ana çalışma alanında, çıktı sayfaları yatay film şeridinde görünür. Sığdır, gerçek piksel ve büyütülmüş önizleme seçenekleri vardır; yüksek çözünürlük seçenekleri kaynak PDF sayfasını yeniden render eder (en uzun kenar en fazla 2400 piksel). Bu yine raster önizlemedir, sonsuz vektörel yakınlaştırma değildir.

[Komut merkezi](docs/commands.png): Ctrl/⌘ + K ile kullanılabilir işlemleri ara, ok tuşlarıyla gezin ve Enter ile çalıştır.

## 0.2 / Yeni çalışma alanı

Açık ve koyu görünüm, üç sayfa yoğunluğu, büyük sayfa inceleme penceresi ve kaynak sayfa aralıkları. Örneğin \`3, 1-2, 3\` seçimi üçüncü, birinci, ikinci ve üçüncü sayfayı sırayla ekler. Geri al ve yinele ile son 30 düzenleme arasında ilerleyin. Sayfa kartına odaklanınca sol/sağ oklar seçim, Shift + sol/sağ oklar sıralama yapar. Ctrl/⌘ + Z geri alır; Shift eklenince yineler.

[Koyu görünüm](docs/dark.png) · [Animasyon](docs/demo.gif) · [Video](docs/demo.mp4)

## Özellikler

- PDF dosyalarının gerçek sayfa önizlemeleri (PDFium).
- Birden fazla dosyadan seçili sayfaları birleştirme.
- Sürükle-bırak veya düğmelerle yeniden sıralama, döndürme, çoğaltma ve çıkarma.
- Son 30 düzenlemeyi geri alma, seçili sayfanın büyük önizlemesi.
- Yeni PDF çıktısını indirme; kaynak dosyalar değişmez.
- Tamamen Türkçe, mobil ekranlara uyumlu çalışma alanı.
- Oturum belleğini temizleme. Sayfa yenilemede kaynaklar yeniden listelenir, düzenleme planı korunmaz.

[Mobil görünüm](docs/mobile.png)

## Güvenlik ve sınırlar

Tek kullanıcı, tek sekme, yerel ve güvenilir PDF dosyaları için tasarlanmıştır. Kaynaklar RAM'de tutulur; bu şifreli depolama ya da adli güvenli silme değildir. Kaynak sayfa sayısı ve çıktı sayfa sayısı en fazla 200, kaynak dosya sayısı 12, dosya başına 32 MiB, toplam 64 MiB. PDF ayrıştırma ve render işlemleri kötü niyetli PDF'lere karşı sandbox içinde çalışmaz; kaynak tüketimi bu sınırların ötesine çıkabilir. Şifreli PDF ve etkileşimli formlar reddedilir. Sayfa açıklamaları (not, bağlantı vb.), belge yer imleri ve belge düzeyi metadata korunmaz. PDF sayfa içeriği gizli bilgi, metadata ve aktif içerik barındırabilir; bu araç güvenli redaksiyon veya sanitizasyon sağlamaz. İmzalar, PDF/A uygunluğu ve karmaşık belgelerin görsel eşdeğerliği garanti edilmez. Üretilen PDF'yi kontrol edin. Sunucu yalnızca 127.0.0.1'de çalışır ve isteklerde Host, Origin ve rastgele oturum belirteci kontrolü uygular. İnternet üzerinden sunmayın.

## English

Belge is a Turkish-first local PDF page organizer with independently rendered previews, page reorder, rotation, duplication, removal, undo and new PDF export. It uses pypdf and PDFium through pypdfium2. Run server.py with the dependencies installed; the application is local-only, single-user and not a secure redaction or hostile-document sandbox. Source documents are retained in RAM until clearing or stopping the process. Annotations, outlines and interactive forms are not supported.

## Verification

~~~sh
python tests/test_engine.py
python -m pip install playwright
python -m playwright install chromium
python tools/test_browser.py
~~~

[Fabricated examples](examples/) can be regenerated with `python tools/generate_examples.py`. Tests cover output ordering, rotations, duplicate pages, rendered thumbnails, invalid plans and inputs, document limits and the real browser workflow. MIT license for the project source; dependencies have their own licenses. No independent security audit.

### 0.4 / Ayrıntılı önizleme

PDFium ile orijinal sayfadan en fazla 2400 piksellik ayrıntı önizlemesi oluşturulur. Son kullanılan PNG önizlemelerinin bellekte tutulması 24 MiB ve 256 öğe ile sınırlıdır; oturum temizlenince önizlemeler de temizlenir. PDF ayrıştırma ve render işlemleri sandbox içinde çalışmaz.

### Toplu sayfa işlemleri ve çıktı kontrolü

Çıktı sırasındaki sayfa numaralarını kullanarak birden fazla sayfayı döndür, çıkar veya yalnız seçilenleri belirttiğin sırayla tut. Tut işlemindeki tekrarlar kopya oluşturur; diğer işlemler her sayfayı bir kez işler. Tek geri alma adımıyla toplu işlem geri döndürülebilir. Çıktı kontrolü, kullanılan kaynakları, tekrar eden kaynak sayfalarını ve ek döndürmeleri listeler. Bu bir PDF güvenlik denetimi değildir.

[Çıktı kontrolü ekranı](docs/output-review.png)

### Source coverage inspection

The output review shows a per-source page coverage map. Included, repeated and omitted pages are distinguished; selecting an included page jumps to its first output position. The map describes the assembly plan, not a content or security audit. [Real browser screenshot](docs/source-coverage.png).
