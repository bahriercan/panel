<script setup>
import { ref, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import DuotoneIcon from '../../components/DuotoneIcon.vue'
import { useAuth, rolEtiketi } from '../../stores/auth.js'

const { state: authState, isAdmin, isClubMember } = useAuth()

const arama = ref('')
const aktifBolum = ref(isClubMember.value ? 'kulup' : 'baslangic')

const sekmeler = computed(() => {
  const liste = [
    { id: 'baslangic', ad: 'Başlangıç', ikon: 'user-plus' },
    { id: 'takim', ad: 'TEKNOFEST Takımı', ikon: 'kanban' },
    { id: 'kulup', ad: 'Kulüp Üyesi', ikon: 'doc' }
  ]
  if (isAdmin.value) {
    liste.push({ id: 'admin', ad: 'Admin Rehberi', ikon: 'gear' })
  }
  liste.push({ id: 'sss', ad: 'Sık Sorulanlar', ikon: 'help' })
  return liste
})

const bolumIcerikleri = {
  baslangic: [
    {
      baslik: '1. Panele Giriş ve İlk Şifre Değiştirme',
      ikon: 'user',
      etiket: 'Herkes',
      adimlar: [
        'Tarayıcıdan panel.gauteknolojikulubu.me adresine gir.',
        'Admin tarafından sana verilen kullanıcı adı (ör. ad.soyad) ve geçici şifre ile giriş yap.',
        'İlk girişte sistem senden en az 6 karakterli yeni ve kişisel şifreni belirlemeni ister.',
        'İleride şifreni değiştirmek istersen sağ üstteki Ayarlar -> Profil & Şifre yolunu kullanabilirsin.'
      ]
    },
    {
      baslik: '2. Roller Ne Anlama Gelir?',
      ikon: 'users',
      etiket: 'Yetkiler',
      adimlar: [
        'Admin: Tüm yönetim, üye açma, rol ve izin ayarları, vitrin duyuru/galeri ve çöp kutusu yetkisine sahiptir.',
        'TEKNOFEST Takımı: Görev, alt görev, dosya/araştırma paylaşımı, toplantı tutanağı, doküman ve envanter ekleyip güncelleyebilir.',
        'Kulüp Üyesi: Tamamen salt-okunurdur. Yalnızca Admin tarafından izin verilen bölümleri ve doküman klasörlerini görüntüleyip indirebilir.'
      ]
    },
    {
      baslik: '3. Hızlı Arama (Cmd+K / Ctrl+K) ve Bildirimler',
      ikon: 'bell',
      etiket: 'Kısayollar',
      adimlar: [
        'Klavyeden Ctrl + K (Mac için Cmd + K) tuşlarına basarak görevler, projeler, dokümanlar ve toplantılar arasında anında arama yapabilirsin.',
        'Üst çubuktaki zil simgesinden sana atanan görevleri, alt görev etiketlerini ve yaklaşan TEKNOFEST teslim hatırlatmalarını takip edebilirsin.'
      ]
    }
  ],
  takim: [
    {
      baslik: '1. Ana Sayfa: Senden Beklenenler',
      ikon: 'task',
      etiket: 'Günlük Akış',
      adimlar: [
        'Panele girdiğinde en üstte etiketlendiğin alt görevler "Senden Beklenenler" kartında listelenir.',
        'Bekleyen bir görevin yanındaki "Çalışma Ekle" butonuna tıkladığında doğrudan o görevin Paylaşımlar sekmesine (ilgili alt görev seçili halde) yönlendirilirsin.',
        'Aynı ekrandan TEKNOFEST Teslim Takvimi geri sayımını ve yaklaşan toplantıları da görebilirsin.'
      ]
    },
    {
      baslik: '2. Görev Panosu, Alt Görevler ve @Etiketleme',
      ikon: 'kanban',
      etiket: 'Görevler',
      adimlar: [
        'Görevler sekmesinde Kanban Panosu (sürükle-bırak), Backlog & Sprint, Yol Haritası ve İş Yükü görünümleri arasında geçiş yapabilirsin.',
        'Bir göreve tıkladığında 3 sekme açılır: Genel & Alt Görevler, Paylaşımlar ve Dosyalar & Linkler.',
        'Alt görev eklerken kutuya @isim yazarak (veya yanındaki + Kişi etiketle menüsünden) tek bir alt göreve birden fazla ekip arkadaşını etiketleyebilirsin.',
        'Her alt görevde kişi bazlı teslim sayacı (ör. 2/5 teslim) görünür. Üyenin ismine tıklayarak sadece o kişinin paylaşımlarını filtreleyebilirsin.'
      ]
    },
    {
      baslik: '3. Araştırma, Dosya ve Link Paylaşma',
      ikon: 'doc',
      etiket: 'Teslim',
      adimlar: [
        'Görev penceresinde Paylaşımlar sekmesine geç, ilgili alt görevi seç, özet notunu yaz ve istersen PDF/Sunum/Görsel dosyaları ile Drive/GitHub linki ekle.',
        '"Paylaş & Teslim Et" dediğinde o alt görevdeki teslim durumun otomatik yeşil onaya döner.',
        'Paylaşımını silersen ve o alt görevde başka paylaşımın kalmadıysa teslim onayın otomatik geri alınır. İstersen kendi baş harf yuvarlağına tıklayarak da durumu değiştirebilirsin.',
        'Tüm ekip üyelerinin yüklediği dosyalar ve linkler Dosyalar & Linkler sekmesinde toplu olarak listelenir ve tek tıkla indirilir.'
      ]
    },
    {
      baslik: '4. Takvim, Toplantı Tutanağı ve .ics Aktarımı',
      ikon: 'calendar',
      etiket: 'Takvim',
      adimlar: [
        '+ Etkinlik / Toplantı butonuyla yeni toplantı oluştur; "Herkese açık" seçersen tanıtım sitesine (gauteknolojikulubu.me) de otomatik yansır, "Ekip içi" sadece panelde kalır.',
        'Toplantı sonrası karta tıklayıp yoklama, toplantı notları ve alınan kararları kaydet.',
        'Alınan herhangi bir kararın yanındaki "-> Jira görevi aç" butonuyla tek tıkla o karardan görev oluşturabilirsin.',
        '.ics butonuyla etkinlikleri telefon veya bilgisayar takvimine (Google / Apple / Outlook) aktarabilirsin.'
      ]
    },
    {
      baslik: '5. Dokümanlar, Projeler ve Envanter / Bütçe',
      ikon: 'box',
      etiket: 'Kaynaklar',
      adimlar: [
        'Projeler sekmesinde her TEKNOFEST projesinin kendi görev panosu, dokümanları, toplantıları ve ekip listesi ayrı tutulur.',
        'Dokümanlar sekmesinde kulüp geneli şablon, rapor ve dosyaları klasörlere göre yükleyip indirebilirsin.',
        'Envanter sekmesinde atölyedeki donanımları takip edebilir, tek tıkla "Zimmetime al" / "Atölyeye bırak" yapabilir ve Bütçe sekmesinden harcama/gelir kaydedebilirsin.'
      ]
    }
  ],
  kulup: [
    {
      baslik: '1. Salt-Okunur Erişim Nedir?',
      ikon: 'doc',
      etiket: 'Kulüp Üyesi',
      adimlar: [
        'Kulüp Üyesi hesabıyla panelde yalnızca Admin tarafından izin verilen bölümleri görüntüleyebilirsin.',
        'İzinli doküman klasörlerindeki PDF, sunum ve kaynakları güvenle indirebilir, harici bağlantıları açabilirsin.',
        'Görev, toplantı veya dosya silme/ekleme/düzenleme işlemleri kapalıdır; yanlışlıkla bir veriyi bozma riskin yoktur.'
      ]
    },
    {
      baslik: '2. Bazı Sekmeleri Göremiyorum, Neden?',
      ikon: 'sliders',
      etiket: 'İzinler',
      adimlar: [
        'Üst menüde yalnızca Kulüp Üyeleri için açılan sekmeler görünür (ör. Dokümanlar veya Takvim).',
        'Erişmen gereken bir klasör veya bölüm kapalıysa kulüp yöneticisinden (Admin) ilgili izni açmasını isteyebilirsin.',
        'TEKNOFEST takımlarına dahil olduğunda Admin rolünü "TEKNOFEST Takımı" olarak günceller ve tüm çalışma alanları anında açılır.'
      ]
    }
  ],
  admin: [
    {
      baslik: '1. Üye Oluşturma, Roller ve Kulüp Üyesi İzinleri',
      ikon: 'users',
      etiket: 'Admin',
      adimlar: [
        'Ayarlar -> Üyeler sayfasından "+ Üye oluştur" ile kullanıcı adı ve geçici şifre tanımla.',
        'Tablodan her üyenin rolünü tek tıkla Admin, TEKNOFEST Takımı veya Kulüp Üyesi olarak değiştirebilir, şifre sıfırlayabilir veya hesabı pasifleştirebilirsin.',
        '"Kulüp Üyesi Görüntüleme İzinleri" sekmesinden kulüp üyelerinin hangi bölümleri ve hangi doküman klasörlerini / etkinlik türlerini görebileceğini tek tek seçip kaydet.'
      ]
    },
    {
      baslik: '2. Vitrin Sitesi (gauteknolojikulubu.me) Yönetimi',
      ikon: 'megaphone',
      etiket: 'Vitrin',
      adimlar: [
        'Ayarlar -> Vitrin İçeriği & Ayarlar sayfasından ana tanıtım sitesindeki duyuruları, galeri fotoğraflarını ve sosyal medya linklerini yönet.',
        'Duyuru eklerken veya düzenlerken "Yönlendirme Bağlantısı" alanına Instagram veya form linki ekleyerek duyuru kartını tıklanabilir hale getirebilirsin.',
        'Ayarlar -> Kategoriler sayfasından etkinlik türlerini, doküman klasörlerini ve duyuru kategorilerini özelleştirebilirsin.'
      ]
    },
    {
      baslik: '3. Çöp Kutusu, Denetim Logları ve JSON Yedek',
      ikon: 'trash',
      etiket: 'Güvenlik',
      adimlar: [
        'Ayarlar -> Çöp Kutusu & Loglar sayfasında silinen görev, toplantı, doküman ve duyurular otomatik arşivlenir; "Geri Yükle" ile tek tıkla kurtarabilirsin.',
        'Denetim Logları sekmesinde kimin, ne zaman, hangi veriyi eklediğini/değiştirdiğini eski-yeni farklarıyla (diff) inceleyebilirsin.',
        'Ayarlar menüsündeki "JSON Yedek İndir" ile tüm kulüp verilerinin anlık yedeğini bilgisayarına indirebilirsin.'
      ]
    }
  ]
}

const sssListesi = [
  {
    soru: 'Şifremi unuttum, ne yapmalıyım?',
    cevap: 'Kulüp yöneticisine (Admin) kullanıcı adını ilet. Admin, Üyeler ekranından sana yeni bir geçici şifre tanımlar; ilk girişte kendi şifreni yeniden belirlersin.'
  },
  {
    soru: 'Yüklediğim dosyayı veya yorumu silebilir miyim?',
    cevap: 'TEKNOFEST Takımı üyeleri kendi paylaştıkları yorum, dosya ve dokümanları silebilir. Admin tüm kayıtları silebilir ve gerekirse Çöp Kutusundan geri yükleyebilir.'
  },
  {
    soru: 'Alt görevde paylaştığım dosyayı sildim, teslim onayım ne olur?',
    cevap: 'O alt görevde sana ait başka bir paylaşım kalmadıysa yeşil teslim onayın otomatik olarak geri alınır. Yeni paylaşım yaptığında tekrar onaylanır.'
  },
  {
    soru: 'Bir toplantıyı herkese açık işaretlersem ne olur?',
    cevap: 'Toplantı başlığı, tarihi, yeri ve yazdığın "Herkese açık özet" tanıtım sitesindeki (gauteknolojikulubu.me) İlerleme bölümünde görünür. İç toplantı notları ve yoklama hiçbir zaman dışarıya açılmaz.'
  },
  {
    soru: 'Telefondan dosya yükleyebilir miyim?',
    cevap: 'Evet. Panel tamamen mobil uyumludur; telefondan giriş yapıp Senden Beklenenler kartından doğrudan PDF, fotoğraf veya bağlantı yükleyebilirsin.'
  }
]

const aramaMetni = computed(() => arama.value.trim().toLocaleLowerCase('tr-TR'))

const tumAramaSonuclari = computed(() => {
  const q = aramaMetni.value
  if (!q) return []
  const izinliAnahtarlar = isAdmin.value ? ['baslangic', 'takim', 'kulup', 'admin'] : ['baslangic', 'takim', 'kulup']
  const sonuclar = []
  for (const key of izinliAnahtarlar) {
    for (const kart of bolumIcerikleri[key] || []) {
      const metin = `${kart.baslik} ${kart.etiket} ${kart.adimlar.join(' ')}`.toLocaleLowerCase('tr-TR')
      if (metin.includes(q)) sonuclar.push(kart)
    }
  }
  return sonuclar
})

const filtrelenmisSss = computed(() => {
  const q = aramaMetni.value
  if (!q) return sssListesi
  return sssListesi.filter((x) => `${x.soru} ${x.cevap}`.toLocaleLowerCase('tr-TR').includes(q))
})

function pdfYazdir() {
  window.print()
}
</script>

<template>
  <PageHeader
    eyebrow="Yardım & Rehber"
    title="Panel Kullanım Kılavuzu"
    description="GAÜ Teknoloji Kulübü panelini adım adım ve hızlıca kullanmak için rol bazlı rehber."
  >
    <template #actions>
      <button type="button" class="btn-outline print:hidden" @click="pdfYazdir">
        <DuotoneIcon name="download" class="w-4 h-4" />
        <span>PDF Kaydet / Yazdır</span>
      </button>
    </template>
  </PageHeader>

  <div class="container-page pb-14 space-y-6">
    <!-- Rol bilgisi + Arama çubuğu -->
    <div class="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 print:hidden">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-10 h-10 rounded-xl bg-[#DCE3F0] text-[#13245B] grid place-items-center shrink-0">
          <DuotoneIcon name="help" class="w-5 h-5" />
        </div>
        <div class="min-w-0">
          <div class="text-sm font-display font-bold text-[#13245B]">
            Aktif Rolün: {{ rolEtiketi(authState.user?.rol) }}
          </div>
          <p class="text-xs text-slate-500">
            {{
              isAdmin
                ? 'Tüm takım ve yönetim kılavuzlarına erişebilir, PDF olarak indirip ekiple paylaşabilirsin.'
                : isClubMember
                  ? 'Kulüp Üyesi olarak salt-okunur erişim ve izinli içerikler rehberini inceleyebilirsin.'
                  : 'Görev teslimi, dosya yükleme, takvim ve proje akışlarını aşağıda adım adım bulabilirsin.'
            }}
          </p>
        </div>
      </div>

      <div class="w-full sm:w-72">
        <input
          v-model="arama"
          type="search"
          class="input !py-2 !text-xs"
          placeholder="Kılavuzda ara (ör. dosya, şifre, takvim...)"
        />
      </div>
    </div>

    <!-- Sekme Seçici (arama yokken) -->
    <div v-if="!aramaMetni" class="flex flex-wrap gap-2 print:hidden">
      <button
        v-for="s in sekmeler"
        :key="s.id"
        type="button"
        class="px-4 py-2 rounded-[10px] text-xs font-semibold inline-flex items-center gap-2 border transition"
        :class="
          aktifBolum === s.id
            ? 'bg-[#13245B] text-white border-[#13245B] shadow-sm'
            : 'bg-white text-[#4E6188] border-[#E2E9F3] hover:text-[#13245B] hover:bg-[#F3F6FC]'
        "
        @click="aktifBolum = s.id"
      >
        <DuotoneIcon :name="s.ikon" class="w-4 h-4 shrink-0" />
        <span>{{ s.ad }}</span>
      </button>
    </div>

    <!-- Arama Sonuçları -->
    <template v-if="aramaMetni">
      <div class="space-y-4">
        <div class="text-xs font-mono text-slate-500">
          "{{ arama }}" için {{ tumAramaSonuclari.length + filtrelenmisSss.length }} sonuç bulundu
        </div>

        <div v-if="tumAramaSonuclari.length" class="grid gap-4 md:grid-cols-2">
          <article v-for="kart in tumAramaSonuclari" :key="kart.baslik" class="card p-5 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-8 h-8 rounded-lg bg-[#DCE3F0] text-[#13245B] grid place-items-center shrink-0">
                  <DuotoneIcon :name="kart.ikon" class="w-4 h-4" />
                </div>
                <h2 class="font-display font-bold text-sm text-[#13245B]">{{ kart.baslik }}</h2>
              </div>
              <span class="px-2 py-0.5 rounded-full bg-[#EEF2F7] text-[#13245B] text-[10px] font-semibold shrink-0">
                {{ kart.etiket }}
              </span>
            </div>
            <ul class="space-y-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
              <li v-for="(adim, i) in kart.adimlar" :key="i" class="flex items-start gap-2">
                <span class="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#5A81DB] shrink-0"></span>
                <span>{{ adim }}</span>
              </li>
            </ul>
          </article>
        </div>

        <div v-if="filtrelenmisSss.length" class="card divide-y divide-slate-100">
          <div v-for="s in filtrelenmisSss" :key="s.soru" class="p-4 sm:p-5 space-y-1">
            <h3 class="font-display font-bold text-sm text-[#13245B]">{{ s.soru }}</h3>
            <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">{{ s.cevap }}</p>
          </div>
        </div>

        <div v-if="!tumAramaSonuclari.length && !filtrelenmisSss.length" class="card p-10 text-center text-sm text-slate-500">
          Aradığın ifadeyle eşleşen bir kılavuz maddesi bulunamadı.
        </div>
      </div>
    </template>

    <!-- Normal Sekme Görünümü (ekranda seçili sekme, yazdırmada tüm izinli bölümler) -->
    <template v-else>
      <!-- Ekranda seçili bölüm -->
      <div class="print:hidden">
        <div v-if="aktifBolum !== 'sss'" class="grid gap-4 md:grid-cols-2">
          <article
            v-for="kart in bolumIcerikleri[aktifBolum]"
            :key="kart.baslik"
            class="card p-5 sm:p-6 space-y-3.5"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-9 h-9 rounded-lg bg-[#DCE3F0] text-[#13245B] grid place-items-center shrink-0">
                  <DuotoneIcon :name="kart.ikon" class="w-4 h-4" />
                </div>
                <h2 class="font-display font-bold text-base text-[#13245B]">{{ kart.baslik }}</h2>
              </div>
              <span class="px-2.5 py-0.5 rounded-full bg-[#EEF2F7] text-[#13245B] text-[10px] font-semibold shrink-0">
                {{ kart.etiket }}
              </span>
            </div>
            <ul class="space-y-2 text-sm text-slate-600 leading-relaxed">
              <li v-for="(adim, i) in kart.adimlar" :key="i" class="flex items-start gap-2.5">
                <span class="mt-2 w-1.5 h-1.5 rounded-full bg-[#5A81DB] shrink-0"></span>
                <span>{{ adim }}</span>
              </li>
            </ul>
          </article>
        </div>

        <div v-else class="card divide-y divide-slate-100">
          <div v-for="s in sssListesi" :key="s.soru" class="p-5 space-y-1.5">
            <h3 class="font-display font-bold text-sm sm:text-base text-[#13245B]">{{ s.soru }}</h3>
            <p class="text-sm text-slate-600 leading-relaxed">{{ s.cevap }}</p>
          </div>
        </div>
      </div>

      <!-- PDF / Yazdırma görünümü (tüm ilgili bölümleri tek temiz dokümanda çıkarır) -->
      <div class="hidden print:block space-y-6">
        <div class="border-b-2 border-[#13245B] pb-3">
          <h1 class="font-display text-2xl font-bold text-[#13245B]">GAÜ Teknoloji Kulübü — Panel Kullanım Kılavuzu</h1>
          <p class="text-xs text-slate-500 mt-1">panel.gauteknolojikulubu.me · Rol: {{ rolEtiketi(authState.user?.rol) }}</p>
        </div>

        <section
          v-for="bolum in (isAdmin ? ['baslangic', 'takim', 'kulup', 'admin'] : isClubMember ? ['baslangic', 'kulup'] : ['baslangic', 'takim'])"
          :key="bolum"
          class="space-y-3"
        >
          <h2 class="font-display text-lg font-bold text-[#13245B] border-b border-slate-200 pb-1">
            {{
              bolum === 'baslangic'
                ? 'Başlangıç'
                : bolum === 'takim'
                  ? 'TEKNOFEST Takımı Rehberi'
                  : bolum === 'kulup'
                    ? 'Kulüp Üyesi Rehberi'
                    : 'Admin Rehberi'
            }}
          </h2>
          <div v-for="kart in bolumIcerikleri[bolum]" :key="kart.baslik" class="break-inside-avoid space-y-1.5 pb-2">
            <h3 class="font-display font-bold text-sm text-[#13245B]">{{ kart.baslik }}</h3>
            <ul class="list-disc pl-5 space-y-1 text-xs text-slate-700 leading-relaxed">
              <li v-for="(adim, i) in kart.adimlar" :key="i">{{ adim }}</li>
            </ul>
          </div>
        </section>

        <section class="space-y-2 break-inside-avoid">
          <h2 class="font-display text-lg font-bold text-[#13245B] border-b border-slate-200 pb-1">Sık Sorulan Sorular</h2>
          <div v-for="s in sssListesi" :key="s.soru" class="space-y-0.5 pb-1.5">
            <h3 class="font-display font-bold text-xs text-[#13245B]">{{ s.soru }}</h3>
            <p class="text-xs text-slate-700 leading-relaxed">{{ s.cevap }}</p>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>
