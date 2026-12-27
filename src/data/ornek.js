// ⚠️ ÖRNEK VERİ — yalnızca görünümü denemek için.
// Silmek için: bu dosyadaki dizileri boşaltın ([]) veya Supabase bağlandığında bu dosyayı kaldırın.
// Sayfalar veri boşsa otomatik olarak "boş durum" görünümüne döner.


export const etkinlikTurleri = [
  { id: 'toplanti', ad: 'Toplantı', renk: 'blue' },
  { id: 'atolye', ad: 'Atölye', renk: 'teal' },
  { id: 'test', ad: 'Test / Deneme', renk: 'amber' },
  { id: 'yarisma', ad: 'Yarışma', renk: 'rose' },
  { id: 'teslim', ad: 'Teslim', renk: 'violet' }
]

export const dokumanKlasorleri = [
  { id: 'raporlar', ad: 'Raporlar', renk: 'blue' },
  { id: 'tasarim', ad: 'Tasarım', renk: 'teal' },
  { id: 'yazilim', ad: 'Yazılım', renk: 'violet' },
  { id: 'notlar', ad: 'Toplantı Notları', renk: 'amber' },
  { id: 'kaynaklar', ad: 'Kaynaklar', renk: 'slate' }
]

export const duyuruKategorileri = [
  { id: 'duyuru', ad: 'Duyuru', renk: 'blue' },
  { id: 'gunluk', ad: 'Yarışma Günlüğü', renk: 'rose' },
  { id: 'teknik', ad: 'Teknik Yazı', renk: 'teal' }
]

export const uyeler = [
  { id: 'u1', kullanici_adi: 'admin', ad_soyad: 'Bahri Ercan', rol: 'admin', aktif: true, ekip: 'Yazılım' },
  { id: 'u2', kullanici_adi: 'zeynep.k', ad_soyad: 'Zeynep Kaya', rol: 'uye', aktif: true, ekip: 'Mekanik' },
  { id: 'u3', kullanici_adi: 'emre.d', ad_soyad: 'Emre Demir', rol: 'uye', aktif: true, ekip: 'Elektronik' },
  { id: 'u4', kullanici_adi: 'elif.y', ad_soyad: 'Elif Yılmaz', rol: 'uye', aktif: true, ekip: 'Yazılım' },
  { id: 'u5', kullanici_adi: 'can.o', ad_soyad: 'Can Öztürk', rol: 'uye', aktif: true, ekip: 'Rapor' },
  { id: 'u6', kullanici_adi: 'deniz.a', ad_soyad: 'Deniz Arslan', rol: 'uye', aktif: true, ekip: 'Mekanik' },
  { id: 'u7', kullanici_adi: 'mert.s', ad_soyad: 'Mert Şahin', rol: 'uye', aktif: true, ekip: 'Yazılım' },
  { id: 'u8', kullanici_adi: 'ayse.c', ad_soyad: 'Ayşe Çelik', rol: 'uye', aktif: false, ekip: 'Tasarım' }
]

export const projeler = [
  {
    id: 'p1',
    kod: 'IHA',
    slug: 'savasan-iha',
    ad: 'Savaşan İHA',
    alan: 'Havacılık',
    sezon: 2027,
    durum: 'Aktif',
    renk: 'blue',
    ozet: 'Otonom it dalaşı yapabilen sabit kanatlı İHA. Görüntü işleme ile hedef takibi ve kilitlenme.',
    uyeler: ['u1', 'u3', 'u4', 'u7'],
    ilerleme: 35,
    public: true
  },
  {
    id: 'p2',
    kod: 'SUA',
    slug: 'insansiz-su-alti',
    ad: 'İnsansız Su Altı Sistemleri',
    alan: 'Robotik',
    sezon: 2027,
    durum: 'Aktif',
    renk: 'teal',
    ozet: 'ROS 2 tabanlı otonom su altı aracı. Görev parkuru, kapı geçişi ve hedef tespiti.',
    uyeler: ['u2', 'u6', 'u3'],
    ilerleme: 20,
    public: true
  },
  {
    id: 'p3',
    kod: 'SYZ',
    slug: 'saglikta-yz',
    ad: 'Sağlıkta Yapay Zeka',
    alan: 'Yapay Zeka',
    sezon: 2027,
    durum: 'Değerlendiriliyor',
    renk: 'rose',
    ozet: 'Tıbbi görüntülerden hastalık tespiti için derin öğrenme modeli. Proje kararı aşamasında.',
    uyeler: ['u4', 'u5'],
    ilerleme: 5,
    public: false
  }
]

export const etkinlikler = [
  {
    id: 'e1', baslik: 'Sezon açılış toplantısı', tur: 'toplanti', proje: null,
    baslangic: '2026-12-02T18:00', bitis: '2026-12-02T19:30', yer: 'Kulüp odası',
    gorunurluk: 'herkese_acik', durum: 'yapildi',
    katilanlar: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7'],
    notlar: 'Sezon hedefleri konuşuldu. Üç aday proje değerlendirildi. Ekip yapısı ve haftalık toplantı düzeni belirlendi.',
    kararlar: ['Haftalık toplantılar çarşamba 18:00', 'Savaşan İHA ve Su Altı projeleriyle devam', 'Sağlıkta YZ için ön araştırma'],
    public_ozet: 'Sezonu 7 üyeyle açtık; iki ana proje belirlendi.'
  },
  {
    id: 'e2', baslik: 'İHA kanat tasarımı toplantısı', tur: 'toplanti', proje: 'p1',
    baslangic: '2026-12-09T18:00', bitis: '2026-12-09T19:00', yer: 'Kulüp odası',
    gorunurluk: 'ekip_ici', durum: 'yapildi',
    katilanlar: ['u1', 'u3', 'u7'],
    notlar: 'XFLR5 analiz sonuçları incelendi. Kanat açıklığı için iki seçenek kaldı.',
    kararlar: ['1.6 m kanat açıklığı ile devam'],
    public_ozet: ''
  },
  {
    id: 'e3', baslik: 'Lehimleme ve elektronik atölyesi', tur: 'atolye', proje: null,
    baslangic: '2026-12-12T13:00', bitis: '2026-12-12T16:00', yer: 'Elektronik lab',
    gorunurluk: 'herkese_acik', durum: 'yapildi',
    katilanlar: ['u1', 'u2', 'u3', 'u5', 'u6'],
    notlar: 'Yeni üyelere temel lehimleme ve multimetre kullanımı anlatıldı.',
    kararlar: [],
    public_ozet: 'Yeni üyelerimizle lehimleme atölyesi yaptık.'
  },
  {
    id: 'e4', baslik: 'Su altı aracı gövde toplantısı', tur: 'toplanti', proje: 'p2',
    baslangic: '2026-12-16T18:00', bitis: '2026-12-16T19:00', yer: 'Çevrimiçi (Meet)',
    gorunurluk: 'ekip_ici', durum: 'yapildi',
    katilanlar: ['u2', 'u6'],
    notlar: 'Sızdırmazlık için O-ring tasarımı konuşuldu. Akrilik tüp tedarikçileri araştırılacak.',
    kararlar: ['Gövde için 150 mm akrilik tüp'],
    public_ozet: ''
  },
  {
    id: 'e5', baslik: 'Haftalık genel toplantı', tur: 'toplanti', proje: null,
    baslangic: '2026-12-23T18:00', bitis: '2026-12-23T19:00', yer: 'Kulüp odası',
    gorunurluk: 'herkese_acik', durum: 'yapildi',
    katilanlar: ['u1', 'u2', 'u4', 'u5', 'u7'],
    notlar: 'Projelerin ilerleme durumu paylaşıldı. Başvuru takvimi hatırlatıldı.',
    kararlar: ['Ön tasarım raporu taslağı 15 Ocak\'a kadar'],
    public_ozet: 'İki projede de tasarım aşaması sürüyor.'
  },
  {
    id: 'e6', baslik: 'Haftalık genel toplantı', tur: 'toplanti', proje: null,
    baslangic: '2026-12-30T18:00', bitis: '2026-12-30T19:00', yer: 'Kulüp odası',
    gorunurluk: 'ekip_ici', durum: 'planlandi'
  },
  {
    id: 'e7', baslik: 'Motor itki testi', tur: 'test', proje: 'p1',
    baslangic: '2027-01-04T14:00', bitis: '2027-01-04T17:00', yer: 'Okul bahçesi',
    gorunurluk: 'herkese_acik', durum: 'planlandi'
  },
  {
    id: 'e8', baslik: 'ROS 2 giriş atölyesi', tur: 'atolye', proje: null,
    baslangic: '2027-01-09T13:00', bitis: '2027-01-09T16:00', yer: 'Bilgisayar lab',
    gorunurluk: 'herkese_acik', durum: 'planlandi'
  },
  {
    id: 'e9', baslik: 'Ön tasarım raporu iç teslim', tur: 'teslim', proje: 'p1',
    baslangic: '2027-01-15T23:59', bitis: '2027-01-15T23:59', yer: '',
    gorunurluk: 'ekip_ici', durum: 'planlandi'
  },
  {
    id: 'e10', baslik: 'TEKNOFEST başvuru son günü', tur: 'yarisma', proje: null,
    baslangic: '2027-02-20T23:59', bitis: '2027-02-20T23:59', yer: '',
    gorunurluk: 'herkese_acik', durum: 'planlandi'
  }
]

export const aksiyonlar = [
  { id: 'a1', etkinlik: 'e1', gorev: 'Kulüp sitesi için plan çıkar', sorumlu: 'u1', son_tarih: '2026-12-20', durum: 'tamam' },
  { id: 'a2', etkinlik: 'e2', gorev: 'Kanat profili CFD analizi', sorumlu: 'u7', son_tarih: '2027-01-05', durum: 'devam' },
  { id: 'a3', etkinlik: 'e2', gorev: 'Uçuş kontrolcüsü seçimi (Pixhawk / Cube)', sorumlu: 'u3', son_tarih: '2026-12-28', durum: 'devam' },
  { id: 'a4', etkinlik: 'e4', gorev: 'Akrilik tüp tedarikçi listesi', sorumlu: 'u6', son_tarih: '2026-12-27', durum: 'acik' },
  { id: 'a5', etkinlik: 'e5', gorev: 'Ön tasarım raporu iskeleti', sorumlu: 'u5', son_tarih: '2027-01-10', durum: 'acik' },
  { id: 'a6', etkinlik: 'e5', gorev: 'Hedef tespit veri seti toplama', sorumlu: 'u4', son_tarih: '2027-01-08', durum: 'devam' },
  { id: 'a7', etkinlik: 'e3', gorev: 'Atölye malzeme listesini güncelle', sorumlu: 'u2', son_tarih: '2026-12-15', durum: 'tamam' }
]

export const dokumanlar = [
  { id: 'd1', proje: 'p1', klasor: 'raporlar', baslik: 'Ön Tasarım Raporu — Taslak v0.2', yazar: 'u5', tarih: '2026-12-22', dosyalar: [{ ad: 'ODR_taslak_v0.2.docx', boyut: '1.2 MB' }], ozet: 'Bölüm başlıkları ve sistem mimarisi taslağı.' },
  { id: 'd2', proje: 'p1', klasor: 'tasarim', baslik: 'Kanat profili karşılaştırması', yazar: 'u7', tarih: '2026-12-10', dosyalar: [{ ad: 'xflr5_sonuclar.pdf', boyut: '3.4 MB' }, { ad: 'kanat_v2.step', boyut: '8.1 MB' }], ozet: 'NACA 2412 ve Clark Y karşılaştırması.' },
  { id: 'd3', proje: 'p1', klasor: 'yazilim', baslik: 'YOLOv8 hedef tespiti denemesi', yazar: 'u4', tarih: '2026-12-18', dosyalar: [], link: 'https://github.com/', ozet: 'İlk eğitim sonuçları: mAP50 0.71. Jetson üzerinde 24 FPS.' },
  { id: 'd4', proje: 'p2', klasor: 'tasarim', baslik: 'Gövde ve sızdırmazlık tasarımı', yazar: 'u2', tarih: '2026-12-17', dosyalar: [{ ad: 'govde_taslak.pdf', boyut: '2.0 MB' }], ozet: 'O-ring yuvası ölçüleri ve kapak tasarımı.' },
  { id: 'd5', proje: 'p2', klasor: 'kaynaklar', baslik: 'Fossen modeli notları', yazar: 'u6', tarih: '2026-12-14', dosyalar: [], ozet: 'Hidrodinamik model için kaynak özetleri.' },
  { id: 'd6', proje: 'p3', klasor: 'kaynaklar', baslik: 'Açık tıbbi veri setleri listesi', yazar: 'u4', tarih: '2026-12-20', dosyalar: [], ozet: 'Kaggle, PhysioNet ve TCIA kaynakları.' },
  { id: 'd7', proje: null, klasor: 'notlar', baslik: 'Kulüp iç yönergesi', yazar: 'u1', tarih: '2026-12-03', dosyalar: [{ ad: 'yonerge.pdf', boyut: '240 KB' }], ozet: 'Toplantı düzeni, görev dağılımı ve iletişim kuralları.' },
  { id: 'd8', proje: null, klasor: 'kaynaklar', baslik: 'Sponsorluk dosyası taslağı', yazar: 'u5', tarih: '2026-12-21', dosyalar: [{ ad: 'sponsorluk_2027.pdf', boyut: '4.6 MB' }], ozet: 'Sponsor paketleri ve bütçe tablosu.' },
  { id: 'd9', proje: null, klasor: 'raporlar', baslik: 'Bütçe ve malzeme listesi', yazar: 'u1', tarih: '2026-12-19', dosyalar: [{ ad: 'butce.xlsx', boyut: '85 KB' }], ozet: 'Tüm projelerin malzeme ihtiyacı ve tahmini maliyet.' }
]

export const duyurular = [
  { id: 'n1', kategori: 'duyuru', baslik: 'Yeni üye alımı başladı', tarih: '2026-12-20', ozet: 'Yazılım, mekanik ve elektronik ekiplerimize yeni arkadaşlar arıyoruz. İletişim kanallarımızdan bize ulaşabilirsin.' },
  { id: 'n2', kategori: 'gunluk', baslik: 'Savaşan İHA: ilk kanat analizleri', tarih: '2026-12-11', ozet: 'XFLR5 ile yaptığımız analizlerde iki kanat profilini karşılaştırdık. Sonuçları paylaşıyoruz.' },
  { id: 'n3', kategori: 'teknik', baslik: 'Jetson üzerinde YOLOv8 nasıl hızlanır?', tarih: '2026-12-19', ozet: 'TensorRT ile FP16 dönüşümü yaparak 9 FPS\'ten 24 FPS\'e çıktık.' },
  { id: 'n4', kategori: 'duyuru', baslik: 'Lehimleme atölyesi tamamlandı', tarih: '2026-12-13', ozet: '12 katılımcıyla temel elektronik atölyemizi gerçekleştirdik.' }
]

export const galeri = [
  { id: 'g1', baslik: 'Sezon açılış toplantısı', tarih: '2026-12-02', gorsel: "" },
  { id: 'g2', baslik: 'Lehimleme atölyesi', tarih: '2026-12-12', gorsel: "" },
  { id: 'g3', baslik: 'Kanat prototipi çalışması', tarih: '2026-12-09', gorsel: "" },
  { id: 'g4', baslik: '3D yazıcı ve şasi üretimi', tarih: '2026-12-18', gorsel: "" }
]

export const sayfaBloklari = [
  { id: 'pb1', sayfa: 'Ana Sayfa', tip: 'Hero', baslik: 'Kulüp Adı', gorunur: true },
  { id: 'pb2', sayfa: 'Ana Sayfa', tip: 'Yaklaşan etkinlikler', baslik: 'Yaklaşan Etkinlikler', gorunur: true },
  { id: 'pb3', sayfa: 'Ana Sayfa', tip: 'Kartlar', baslik: 'Projelerimiz', gorunur: true },
  { id: 'pb4', sayfa: 'Ana Sayfa', tip: 'Son duyurular', baslik: 'Son Duyurular', gorunur: true },
  { id: 'pb5', sayfa: 'Ana Sayfa', tip: 'Galeri', baslik: 'Kareler', gorunur: false },
  { id: 'pb6', sayfa: 'Takımlar', tip: 'Metin', baslik: 'Takımlarımız ve Projelerimiz', gorunur: true },
  { id: 'pb7', sayfa: 'Takımlar', tip: 'Kartlar', baslik: 'Proje kartları', gorunur: true }
]

// ---- Jira / Görev Yönetimi Örnek Verileri ----
export const panoSutunlari = [
  { id: 'todo', ad: 'Yapılacak', renk: 'slate' },
  { id: 'in_progress', ad: 'Devam Ediyor', renk: 'blue' },
  { id: 'review', ad: 'İnceleme / Test', renk: 'amber' },
  { id: 'done', ad: 'Tamamlandı', renk: 'teal' }
]

export const gorevTurleri = [
  { id: 'gorev', ad: 'Görev', ikon: '☑', renk: 'blue' },
  { id: 'donanim', ad: 'Donanım / Üretim', ikon: '⚙', renk: 'teal' },
  { id: 'arastirma', ad: 'Araştırma', ikon: '🔬', renk: 'violet' },
  { id: 'rapor', ad: 'Rapor', ikon: '📄', renk: 'amber' },
  { id: 'hata', ad: 'Hata / Bug', ikon: '🐞', renk: 'rose' }
]

export const gorevOncelikleri = [
  { id: 'acil', ad: 'Acil', sembol: '⬆⬆', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  { id: 'yuksek', ad: 'Yüksek', sembol: '⬆', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'orta', ad: 'Orta', sembol: '═', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'dusuk', ad: 'Düşük', sembol: '⬇', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
]

export const sprintler = [
  {
    id: 'sp1',
    proje: 'p1',
    ad: 'Sprint 1 — Konsept & Aerodinamik Analiz',
    hedef: 'Kanat açıklığı kararını netleştirmek ve XFLR5 analizlerini tamamlamak.',
    baslangic: '2026-12-01',
    bitis: '2026-12-15',
    durum: 'tamamlandi'
  },
  {
    id: 'sp2',
    proje: 'p1',
    ad: 'Sprint 2 — Aviyonik Seçimi & ÖTR Hazırlığı',
    hedef: 'Uçuş kontrolcüsü, TensorRT hedef takibi prototipi ve ÖTR şablonunu çıkarmak.',
    baslangic: '2026-12-16',
    bitis: '2027-01-06',
    durum: 'aktif'
  },
  {
    id: 'sp3',
    proje: 'p1',
    ad: 'Sprint 3 — ÖTR İç Teslim & İtki Testleri',
    hedef: 'Motor itki tezgahı ölçümlerini rapora eklemek ve ÖTR son okumalarını yapmak.',
    baslangic: '2027-01-07',
    bitis: '2027-01-22',
    durum: 'planlandi'
  },
  {
    id: 'sp4',
    proje: 'p2',
    ad: 'Su Altı Sprint 1 — Sızdırmaz Gövde & ROS 2 İskeleti',
    hedef: '150 mm akrilik tüp tedariki, O-ring CAD doğrulaması ve Gazebo ortam kurulumu.',
    baslangic: '2026-12-15',
    bitis: '2027-01-05',
    durum: 'aktif'
  }
]

export const epicler = [
  {
    id: 'ep1',
    kod: 'IHA-E1',
    proje: 'p1',
    baslik: 'Aerodinamik ve Kompozit Gövde Tasarımı',
    renk: 'blue',
    baslangic: '2026-12-01',
    bitis: '2027-01-25'
  },
  {
    id: 'ep2',
    kod: 'IHA-E2',
    proje: 'p1',
    baslik: 'Otonom Hedef Takip ve TensorRT Görüntü İşleme',
    renk: 'violet',
    baslangic: '2026-12-15',
    bitis: '2027-02-28'
  },
  {
    id: 'ep3',
    kod: 'IHA-E3',
    proje: 'p1',
    baslik: 'Ön Tasarım Raporu (ÖTR) Teslim Süreci',
    renk: 'amber',
    baslangic: '2026-12-20',
    bitis: '2027-01-20'
  },
  {
    id: 'ep4',
    kod: 'SUA-E1',
    proje: 'p2',
    baslik: 'Sızdırmaz Gövde, Flanş ve İtki Mekanik Üretimi',
    renk: 'teal',
    baslangic: '2026-12-10',
    bitis: '2027-02-10'
  },
  {
    id: 'ep5',
    kod: 'SUA-E2',
    proje: 'p2',
    baslik: 'ROS 2 Fossen Modeli ve Gazebo Simülasyonu',
    renk: 'rose',
    baslangic: '2027-01-02',
    bitis: '2027-03-15'
  }
]

export const gorevler = [
  {
    id: 'g-1',
    kod: 'IHA-1',
    proje: 'p1',
    epic: 'ep1',
    sprint: 'sp1',
    baslik: 'NACA 2412 ve Clark Y kanat profillerinin XFLR5 karşılaştırması',
    aciklama: 'Farklı hücum açılarında Cl/Cd eğrilerini çıkarıp 1.6 m kanat açıklığı için stall hızını doğrula.',
    tur: 'arastirma',
    durum: 'done',
    oncelik: 'yuksek',
    sorumlu: 'u7',
    olusturan: 'u1',
    son_tarih: '2026-12-12',
    puan: 5,
    etiketler: ['XFLR5', 'Aerodinamik'],
    alt_gorevler: [
      { id: 'sg-1', baslik: 'Re = 200k ve 350k poler analizlerini çalıştır', tamam: true },
      { id: 'sg-2', baslik: 'Karşılaştırma tablosunu PDF olarak dışa aktar', tamam: true }
    ],
    yorumlar: [
      { id: 'c-1', yazar: 'u7', tarih: '2026-12-10T19:20', metin: 'Clark Y düşük hızda daha kararlı çıktı, raporu dokümanlara ekledim.' }
    ]
  },
  {
    id: 'g-2',
    kod: 'IHA-2',
    proje: 'p1',
    epic: 'ep1',
    sprint: 'sp2',
    baslik: 'Kanat-gövde bağlantı sparlarının CFD ve yapısal yük analizi',
    aciklama: '5G manevra yükü altında karbon tüp spar çapını ve yapıştırma yüzeyini doğrula.',
    tur: 'donanim',
    durum: 'in_progress',
    oncelik: 'yuksek',
    sorumlu: 'u7',
    olusturan: 'u1',
    son_tarih: '2027-01-05',
    puan: 8,
    etiketler: ['CFD', 'CAD'],
    alt_gorevler: [
      { id: 'sg-3', baslik: 'CAD montajını STEP olarak sadeleştir', tamam: true },
      { id: 'sg-4', baslik: '5G yükleme sınır koşullarını tanımla', tamam: true },
      { id: 'sg-5', baslik: 'Güvenlik katsayısı sonuçlarını ÖTR tablosuna yaz', tamam: false }
    ],
    yorumlar: [
      { id: 'c-2', yazar: 'u1', tarih: '2026-12-22T14:10', metin: '12 mm karbon boru ağırlık açısından daha avantajlı görünüyor.' }
    ]
  },
  {
    id: 'g-3',
    kod: 'IHA-3',
    proje: 'p1',
    epic: 'ep1',
    sprint: 'sp2',
    baslik: 'Uçuş kontrolcüsü ve telemetri modülü seçimi (Cube Orange vs Pixhawk 6C)',
    aciklama: 'Titreşim izolasyonu, çift IMU yedekliliği ve MAVLink bant genişliği kriterlerine göre BOM tablosunu kesinleştir.',
    tur: 'donanim',
    durum: 'review',
    oncelik: 'acil',
    sorumlu: 'u3',
    olusturan: 'u1',
    son_tarih: '2026-12-25',
    puan: 3,
    etiketler: ['Aviyonik', 'BOM'],
    alt_gorevler: [
      { id: 'sg-6', baslik: 'Stok ve tedarik sürelerini kontrol et', tamam: true },
      { id: 'sg-7', baslik: 'Güç modülü akım kapasitesini hesapla', tamam: false }
    ],
    yorumlar: []
  },
  {
    id: 'g-4',
    kod: 'IHA-4',
    proje: 'p1',
    epic: 'ep2',
    sprint: 'sp2',
    baslik: 'Jetson Orin Nano üzerinde YOLOv8s TensorRT FP16 hız testi',
    aciklama: '640x640 girişte minimum 25 FPS hedefini doğrula ve kilitlenme dörtgeni gecikmesini ölç.',
    tur: 'gorev',
    durum: 'in_progress',
    oncelik: 'acil',
    sorumlu: 'u4',
    olusturan: 'u1',
    son_tarih: '2027-01-03',
    puan: 8,
    etiketler: ['TensorRT', 'YOLOv8'],
    alt_gorevler: [
      { id: 'sg-8', baslik: 'ONNX export betiğini hazırla', tamam: true },
      { id: 'sg-9', baslik: 'trtexec FP16 engine derle', tamam: true },
      { id: 'sg-10', baslik: 'Kamera yakalama + çıkarım uçtan uca gecikme ölçümü', tamam: false }
    ],
    yorumlar: [
      { id: 'c-3', yazar: 'u4', tarih: '2026-12-24T21:05', metin: 'FP16 ile saf çıkarım 28.4 FPS verdi, GStreamer pipeline ekliyorum.' }
    ]
  },
  {
    id: 'g-5',
    kod: 'IHA-5',
    proje: 'p1',
    epic: 'ep2',
    sprint: 'sp2',
    baslik: 'Güneş parlamasında yanlış pozitif hedef kilidi hatası',
    aciklama: 'Bulut kenarı yüksek kontrastlı karelerde takipçi hedef kutusunu kaybediyor; ByteTrack eşik değerleri ayarlanmalı.',
    tur: 'hata',
    durum: 'todo',
    oncelik: 'yuksek',
    sorumlu: 'u1',
    olusturan: 'u4',
    son_tarih: '2027-01-04',
    puan: 5,
    etiketler: ['ByteTrack', 'Görüntü İşleme'],
    alt_gorevler: [],
    yorumlar: []
  },
  {
    id: 'g-6',
    kod: 'IHA-6',
    proje: 'p1',
    epic: 'ep3',
    sprint: 'sp2',
    baslik: 'Ön Tasarım Raporu (ÖTR) sistem mimarisi ve görev akış şemaları',
    aciklama: '2026-2027 şartname sayfa sınırına uygun Arial 12pt şablonunu ve blok diyagramlarını oluştur.',
    tur: 'rapor',
    durum: 'todo',
    oncelik: 'orta',
    sorumlu: 'u5',
    olusturan: 'u1',
    son_tarih: '2027-01-10',
    puan: 5,
    etiketler: ['ÖTR', 'Şartname'],
    alt_gorevler: [
      { id: 'sg-11', baslik: 'Bölüm başlıklarını rubrik sırasına göre aç', tamam: true },
      { id: 'sg-12', baslik: 'Yazılım & donanım haberleşme diyagramını çiz', tamam: false }
    ],
    yorumlar: []
  },
  {
    id: 'g-7',
    kod: 'IHA-7',
    proje: 'p1',
    epic: 'ep1',
    sprint: 'sp3',
    baslik: 'Statik motor itki tezgahı yük hücresi kalibrasyonu',
    aciklama: 'Farklı pervane hatvelerinde akım, gerilim ve net itki eğrisini kaydet.',
    tur: 'donanim',
    durum: 'todo',
    oncelik: 'orta',
    sorumlu: 'u3',
    olusturan: 'u1',
    son_tarih: '2027-01-14',
    puan: 5,
    etiketler: ['Test', 'İtki'],
    alt_gorevler: [],
    yorumlar: []
  },
  {
    id: 'g-8',
    kod: 'IHA-8',
    proje: 'p1',
    epic: 'ep2',
    sprint: null,
    baslik: 'MAVLink üzerinden yer kontrol istasyonu kilitlenme paketi simülasyonu',
    aciklama: 'Hakem sunucusu JSON paket formatına uygun sahte telemetri ve kilitlenme doğrulama testi.',
    tur: 'gorev',
    durum: 'todo',
    oncelik: 'dusuk',
    sorumlu: 'u1',
    olusturan: 'u1',
    son_tarih: '2027-01-28',
    puan: 5,
    etiketler: ['MAVLink', 'YKİ'],
    alt_gorevler: [],
    yorumlar: []
  },
  {
    id: 'g-9',
    kod: 'SUA-1',
    proje: 'p2',
    epic: 'ep4',
    sprint: 'sp4',
    baslik: '150 mm akrilik tüp ve alüminyum flanş tedarikçi teklifleri',
    aciklama: 'En az 3 yerli tedarikçiden et kalınlığı toleransı ve fiyat teklifi topla.',
    tur: 'donanim',
    durum: 'in_progress',
    oncelik: 'acil',
    sorumlu: 'u6',
    olusturan: 'u2',
    son_tarih: '2026-12-24',
    puan: 3,
    etiketler: ['Tedarik', 'Mekanik'],
    alt_gorevler: [
      { id: 'sg-13', baslik: 'Pleksi kesim firmalarından fiyat al', tamam: true },
      { id: 'sg-14', baslik: 'CNC flanş işleme teklifini karşılaştır', tamam: false }
    ],
    yorumlar: []
  },
  {
    id: 'g-10',
    kod: 'SUA-2',
    proje: 'p2',
    epic: 'ep4',
    sprint: 'sp4',
    baslik: 'Çift O-ring sızdırmaz kapak kanalı tolerans çizimi',
    aciklama: 'Parker O-ring el kitabına göre sıkıştırma oranını %18-22 aralığında doğrula.',
    tur: 'donanim',
    durum: 'review',
    oncelik: 'yuksek',
    sorumlu: 'u2',
    olusturan: 'u2',
    son_tarih: '2026-12-30',
    puan: 5,
    etiketler: ['CAD', 'Sızdırmazlık'],
    alt_gorevler: [],
    yorumlar: []
  },
  {
    id: 'g-11',
    kod: 'SUA-3',
    proje: 'p2',
    epic: 'ep5',
    sprint: null,
    baslik: 'ROS 2 Humble üzerinde 6-DoF Fossen hidrodinamik düğüm iskeleti',
    aciklama: 'İtki dağılım matrisi (TAM) ve PID derinlik kontrolcüsü paket yapısını kur.',
    tur: 'gorev',
    durum: 'todo',
    oncelik: 'orta',
    sorumlu: 'u3',
    olusturan: 'u1',
    son_tarih: '2027-01-18',
    puan: 8,
    etiketler: ['ROS2', 'Kontrol'],
    alt_gorevler: [],
    yorumlar: []
  },
  {
    id: 'g-12',
    kod: 'SYZ-1',
    proje: 'p3',
    epic: null,
    sprint: null,
    baslik: 'Açık erişimli toraks BT veri setlerinin lisans ve boyut incelemesi',
    aciklama: 'Yarışma şartnamesine uygun anonimleştirilmiş veri setlerini değerlendir.',
    tur: 'arastirma',
    durum: 'done',
    oncelik: 'orta',
    sorumlu: 'u4',
    olusturan: 'u5',
    son_tarih: '2026-12-21',
    puan: 3,
    etiketler: ['Veri Seti'],
    alt_gorevler: [],
    yorumlar: []
  },
  {
    id: 'g-13',
    kod: 'KLP-1',
    proje: null,
    epic: null,
    sprint: null,
    baslik: '2027 sponsorluk sunum dosyasının bütçe tablosunu güncelle',
    aciklama: 'Altın, gümüş ve malzeme sponsorluğu kalemlerini yeni döviz kuruyla revize et.',
    tur: 'rapor',
    durum: 'in_progress',
    oncelik: 'orta',
    sorumlu: 'u5',
    olusturan: 'u1',
    son_tarih: '2027-01-08',
    puan: 3,
    etiketler: ['Sponsorluk'],
    alt_gorevler: [],
    yorumlar: []
  }
]

// ---- Yardımcılar ----
export const uyeBul = (id) => uyeler.find((u) => u.id === id)
export const projeBul = (id) => projeler.find((p) => p.id === id)
export const turBul = (id) => etkinlikTurleri.find((t) => t.id === id)
export const klasorBul = (id) => dokumanKlasorleri.find((k) => k.id === id)
export const duyuruKategoriBul = (id) => duyuruKategorileri.find((k) => k.id === id)

// "Bugün" örnek veriyle tutarlı olsun diye sabit
export const BUGUN = new Date('2026-12-26T17:00')
