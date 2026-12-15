# Müzik: çerezler, hız ölçümü ve canlı kontrol

Normal oynatma çerezsizdir. Opera GX açık veya kapalı olsa da canlı tarayıcı
veritabanına başvurulmaz. yt-dlp yapılandırma dosyaları da yüklenmez; bu sayede
eski bir `--cookies-from-browser` ayarı yeniden etkinleşmez. FFmpeg, yt-dlp ve
Discord ses altyapısı korunmuştur.

## İsteğe bağlı oturum dosyası

Bu seçenek varsayılan olarak kapalıdır. Yalnızca oturum gereksinimi açıkça
tespit edildiğinde, ses başlamadan önce bir kez denenir. Ağ/403/429/format
hataları bu seçeneği tetiklemez. Çerezlerin sorunu çözeceği garanti edilmez.

Gerekiyorsa kendiniz hazırladığınız Netscape biçimli YouTube çerez dosyasını
proje ve yedek klasörlerinin dışında, yalnızca botu çalıştıran hesabın
erişebildiği özel bir klasörde tutun. Bot tarayıcıdan dışa aktarma yapmaz.
İçerikleri terminale, sohbete veya depoya kopyalamayın.

`.env` değişikliği gerekmez. Botu başlatacağınız PowerShell oturumunda yalnızca
dosya yolunu ayarlayın; aşağıdaki örnek dosya oluşturmaz:

```powershell
$env:HUMAYUNBOT_YOUTUBE_COOKIE_FILE = 'C:\BotSecrets\youtube.cookies.txt'
node index.js
```

Yol mutlak olmalı, gerçek hedef proje dışında bulunmalı ve `.txt` dosyası
okunabilir/yazılabilir olmalıdır. Kod dosya içeriğini doğrulamak için okumaz;
biçimi yt-dlp doğrular. yt-dlp `--cookies` seçeneği bu belirlenmiş dosyayı okur
ve güncelleyebilir. Uygulama başka bir çerez kopyası oluşturmaz. Bu seçeneği
yalnızca ilgili dosyanın okunması/güncellenmesi isteniyorsa etkinleştirin.

Kapatmak için bu değişkeni botu başlatacağınız oturumdan kaldırıp botu yeniden
başlatın. Genel videolar, dosya yolu ayarlı olsa bile ilk olarak çerezsiz denenir.

## Hızın kaynağını ayırma

Ham yt-dlp çıktısı terminale aktarılmaz. İsteğe bağlı sayısal ölçümleri aynı
PowerShell oturumunda etkinleştirebilirsiniz; ikinci bir bot örneği açmayın:

```powershell
$env:HUMAYUNBOT_MUSIC_DIAGNOSTICS = '1'
node index.js
```

Yaklaşık 10 saniyede bir `[Müzik ölçüm]` satırı; indirilmiş bayt, yt-dlp'nin
bildirdiği hız, kaynak tamponu, duraklama ve oynatıcı durumunu gösterir.
`sourceExited` indirme sürecinin bitip bitmediğini, `progressAgeMs` son hız
bildiriminin kaç milisaniye önce geldiğini belirtir. Süreç bittikten sonra eski
hız değeri güncel bir ağ ölçümü sayılmamalıdır. `null` alanlar ölçüm yok demektir.
Çerez, oturum, token, URL, dosya yolu ve ham hata metni yazdırılmaz. Ölçüm için
ses akışına ek bir tüketici bağlanmaz veya tam şarkı belleğe alınmaz.

Aynı herkese açık video için, bot testinden ayrı çalıştırılabilecek karşılaştırma:

```powershell
node music/downloadProbe.js 'https://www.youtube.com/watch?v=VIDEO_ID'
```

Bu araç her zaman çerezsizdir, `.env` okumaz, tarayıcıya erişmez ve sesi dosyaya
kaydetmez. stdout'u sınırsız tüketir; video bitince veya yaklaşık 30 saniyelik
örnekleme dolunca yalnızca sayısal bir rapor verir. `sample-ended` bütün videonun
başarıyla indirildiği anlamına gelmez. `averageBytesPerSecond` başlangıç/bilgi
alma süresini de içerir. Kimlik doğrulama isteyen videolar bu karşılaştırmaya
uygun değildir.

- Botta kaynak tamponu dolu/duraklamışken sınırsız tüketimde yüksek hız görülmesi,
  geri basınç açıklamasını destekler. Sesin gerçek zamanda tüketilmesi indirmeyi
  yavaşlatabilir; düşük terminal hızı tek başına ağ sorunu kanıtı değildir.
- Her iki örnek de yavaşsa ağ, YouTube/CDN, yt-dlp çıkarıcı davranışı veya
  başlangıç gecikmesi araştırılmalıdır; tek ölçüm bunları birbirinden ayırmaz.
- HTTP 403/429 gibi hata kategorileri erişim/istek sınırı açısından kanıttır;
  bunlar otomatik çerez denemesi veya daha fazla eşzamanlı indirme başlatmaz.
- Yerel geri basınç testi yalnızca mekanizmayı doğrular. Canlı YouTube hızının
  nedeni veya çözüldüğü konusunda sonuç vermez.

## Canlı kontrol

1. Opera açıkken ve kapalıyken aynı herkese açık bağlantıyı ve isim aramasını deneyin.
2. Kuyruğa birkaç parça ekleyip duraklat/devam, geç, döngü ve durdur işlemlerini kontrol edin.
3. Tek başarısız parça ve tümü başarısız kuyruk durumlarını deneyin: takılı kalan
   şarkı olmamalı; tümü başarısızsa bot ses kanalından ayrılmalıdır.
4. Başarısızlıktan sonra sağlam bir parçayla yeni bağlantının kurulduğunu doğrulayın.
5. Gerekiyorsa harici oturum dosyasını ayrıca test edin. Süresi dolmuş veya yetkisi
   olmayan çerezler otomatik olarak yenilenmez ve sonsuz yeniden deneme yapılmaz.
6. Hız şüphesinde yukarıdaki iki ölçümü karşılaştırın. Canlı Discord/YouTube
   doğrulaması bu ortamda yapılmamıştır.

Otomatik testler: `node --test tests/music.test.js`.
