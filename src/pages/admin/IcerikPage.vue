<script setup>
import { ref, reactive, watch } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import DuotoneIcon from '../../components/DuotoneIcon.vue'
import { useClub } from '../../stores/club.js'
import { kisaTarih, renk } from '../../lib/format.js'
import { whatsappAc, duyuruWhatsappMetni } from '../../lib/whatsapp.js'

const {
  state: clubState,
  duyuruKategorileri,
  duyuruKategoriBul,
  duyuruEkle,
  duyuruGuncelle,
  duyuruSil,
  galeriFotografYukle,
  galeriSil,
  siteAyarlariKaydet
} = useClub()

const sekme = ref('duyurular')

// ---- Duyurular ----
function duyuruBaglantiCoz(icerikMd) {
  const ham = (icerikMd || '').trim()
  if (!ham) return { url: '', etiket: '' }
  if (ham.startsWith('{')) {
    try {
      const parsed = JSON.parse(ham)
      if (parsed && typeof parsed.url === 'string') {
        return { url: parsed.url.trim(), etiket: (parsed.etiket || '').trim() }
      }
    } catch {
      // düz metin olarak devam et
    }
  }
  if (/^(https?:\/\/|mailto:|\/)/i.test(ham)) {
    return { url: ham, etiket: '' }
  }
  return { url: '', etiket: '' }
}

const duzenlenenDuyuruId = ref(null)
const yeniDuyuru = reactive({
  kategori: 'duyuru',
  tarih: new Date().toISOString().slice(0, 10),
  baslik: '',
  ozet: '',
  baglanti_url: '',
  baglanti_etiket: ''
})
const duyuruYukleniyor = ref(false)
const duyuruHata = ref('')

function duyuruFormuSifirla() {
  duzenlenenDuyuruId.value = null
  yeniDuyuru.kategori = duyuruKategorileri.value[0]?.slug || 'duyuru'
  yeniDuyuru.tarih = new Date().toISOString().slice(0, 10)
  yeniDuyuru.baslik = ''
  yeniDuyuru.ozet = ''
  yeniDuyuru.baglanti_url = ''
  yeniDuyuru.baglanti_etiket = ''
  duyuruHata.value = ''
}

function duyuruDuzenleBaslat(d) {
  const baglanti = duyuruBaglantiCoz(d.icerik_md)
  duzenlenenDuyuruId.value = d.id
  yeniDuyuru.kategori = d.kategori_slug || 'duyuru'
  yeniDuyuru.tarih = (d.tarih || '').slice(0, 10) || new Date().toISOString().slice(0, 10)
  yeniDuyuru.baslik = d.baslik || ''
  yeniDuyuru.ozet = d.ozet || ''
  yeniDuyuru.baglanti_url = baglanti.url
  yeniDuyuru.baglanti_etiket = baglanti.etiket
  duyuruHata.value = ''
}

function duyuruWhatsappPaylas(d) {
  const baglanti = duyuruBaglantiCoz(d.icerik_md)
  const metin = duyuruWhatsappMetni(d, {
    kategoriAd: duyuruKategoriBul(d.kategori_slug)?.ad || 'Duyuru',
    baglantiUrl: baglanti.url
  })
  whatsappAc(metin)
}

function instagramLinkiDoldur() {
  const ig = clubState.ayarlar?.sosyal?.instagram || ''
  if (!ig) return
  yeniDuyuru.baglanti_url = ig
  if (!yeniDuyuru.baglanti_etiket.trim()) {
    yeniDuyuru.baglanti_etiket = "Instagram'da Görüntüle"
  }
}

async function duyuruKaydet() {
  duyuruHata.value = ''
  if (!yeniDuyuru.baslik.trim()) return
  duyuruYukleniyor.value = true
  try {
    const payload = {
      kategori: yeniDuyuru.kategori || duyuruKategorileri.value[0]?.slug || 'duyuru',
      tarih: yeniDuyuru.tarih,
      baslik: yeniDuyuru.baslik,
      ozet: yeniDuyuru.ozet,
      baglanti_url: yeniDuyuru.baglanti_url,
      baglanti_etiket: yeniDuyuru.baglanti_etiket
    }
    if (duzenlenenDuyuruId.value) {
      await duyuruGuncelle(duzenlenenDuyuruId.value, payload)
    } else {
      await duyuruEkle(payload)
    }
    duyuruFormuSifirla()
  } catch (e) {
    duyuruHata.value = e.message
  } finally {
    duyuruYukleniyor.value = false
  }
}

async function duyuruKaldir(id) {
  duyuruHata.value = ''
  try {
    await duyuruSil(id)
    if (duzenlenenDuyuruId.value === id) duyuruFormuSifirla()
  } catch (e) {
    duyuruHata.value = e.message
  }
}

// ---- Galeri ----
const yeniFoto = reactive({
  baslik: '',
  tarih: new Date().toISOString().slice(0, 10)
})
const secilenFoto = ref(null)
const fotoInput = ref(null)
const galeriYukleniyor = ref(false)
const galeriHata = ref('')

function fotoSecildi(e) {
  secilenFoto.value = e.target.files?.[0] || null
}

async function galeriKaydet() {
  galeriHata.value = ''
  if (!yeniFoto.baslik.trim() || !secilenFoto.value) {
    galeriHata.value = 'Başlık ve fotoğraf dosyası seçmelisin.'
    return
  }
  galeriYukleniyor.value = true
  try {
    await galeriFotografYukle(yeniFoto.baslik, yeniFoto.tarih, secilenFoto.value)
    yeniFoto.baslik = ''
    secilenFoto.value = null
    if (fotoInput.value) fotoInput.value.value = ''
  } catch (e) {
    galeriHata.value = e.message
  } finally {
    galeriYukleniyor.value = false
  }
}

async function galeriKaldir(item) {
  galeriHata.value = ''
  try {
    await galeriSil(item)
  } catch (e) {
    galeriHata.value = e.message
  }
}

// ---- Site Ayarları ----
const ayarForm = reactive({
  kulupAdi: '',
  kisaAd: 'GAÜ',
  slogan: '',
  aciklama: '',
  hedefSezon: '2027',
  sosyal: {
    github: '',
    instagram: '',
    eposta: ''
  }
})

watch(
  () => clubState.ayarlar,
  (val) => {
    if (!val) return
    ayarForm.kulupAdi = val.kulupAdi || ''
    ayarForm.kisaAd = val.kisaAd || 'GAÜ'
    ayarForm.slogan = val.slogan || ''
    ayarForm.aciklama = val.aciklama || ''
    ayarForm.hedefSezon = val.hedefSezon || '2027'
    ayarForm.sosyal.github = val.sosyal?.github || ''
    ayarForm.sosyal.instagram = val.sosyal?.instagram || ''
    ayarForm.sosyal.eposta = val.sosyal?.eposta || ''
  },
  { immediate: true, deep: true }
)

const ayarYukleniyor = ref(false)
const ayarHata = ref('')
const ayarKaydedildi = ref(false)

async function ayarlariKaydet() {
  ayarHata.value = ''
  ayarYukleniyor.value = true
  try {
    await siteAyarlariKaydet({
      kulupAdi: ayarForm.kulupAdi.trim(),
      kisaAd: ayarForm.kisaAd.trim() || 'GAÜ',
      slogan: ayarForm.slogan.trim(),
      aciklama: ayarForm.aciklama.trim(),
      hedefSezon: String(ayarForm.hedefSezon || '2027').trim(),
      sosyal: {
        github: ayarForm.sosyal.github.trim(),
        instagram: ayarForm.sosyal.instagram.trim(),
        eposta: ayarForm.sosyal.eposta.trim()
      }
    })
    ayarKaydedildi.value = true
    setTimeout(() => {
      ayarKaydedildi.value = false
    }, 3000)
  } catch (e) {
    ayarHata.value = e.message
  } finally {
    ayarYukleniyor.value = false
  }
}
</script>

<template>
  <PageHeader
    eyebrow="Yönetim"
    title="Vitrin İçeriği & Site Ayarları"
    description="gauteknolojikulubu.me tanıtım sitesinde görünen duyuruları, galeri fotoğraflarını ve kulüp bilgilerini buradan yönet."
  />

  <div class="container-page pb-12 space-y-6">
    <div class="border-b border-slate-200 flex flex-wrap gap-6 text-sm">
      <button
        type="button"
        class="pb-3 font-semibold border-b-2 transition"
        :class="sekme === 'duyurular' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
        @click="sekme = 'duyurular'"
      >
        Duyurular & Yazılar ({{ clubState.duyurular.length }})
      </button>
      <button
        type="button"
        class="pb-3 font-semibold border-b-2 transition"
        :class="sekme === 'galeri' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
        @click="sekme = 'galeri'"
      >
        Galeri Fotoğrafları ({{ clubState.galeri.length }})
      </button>
      <button
        type="button"
        class="pb-3 font-semibold border-b-2 transition"
        :class="sekme === 'ayarlar' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
        @click="sekme = 'ayarlar'"
      >
        Site Ayarları
      </button>
    </div>

    <!-- 1) Duyurular & Yazılar -->
    <div v-if="sekme === 'duyurular'" class="grid gap-6 lg:grid-cols-3">
      <form class="card p-5 space-y-3.5 h-fit" @submit.prevent="duyuruKaydet">
        <div class="flex items-center justify-between gap-2">
          <h2 class="font-display font-bold text-navy">
            {{ duzenlenenDuyuruId ? 'Duyuruyu Düzenle' : 'Yeni Duyuru / Yazı Yayınla' }}
          </h2>
          <button
            v-if="duzenlenenDuyuruId"
            type="button"
            class="text-xs font-semibold text-slate-500 hover:text-navy"
            @click="duyuruFormuSifirla"
          >
            Vazgeç
          </button>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-xs font-semibold text-slate-600">Kategori</label>
            <select v-model="yeniDuyuru.kategori" class="input mt-1">
              <option v-for="k in duyuruKategorileri" :key="k.slug" :value="k.slug">{{ k.ad }}</option>
              <option v-if="!duyuruKategorileri.length" value="duyuru">Duyuru</option>
            </select>
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600">Tarih</label>
            <input v-model="yeniDuyuru.tarih" type="date" class="input mt-1" required />
          </div>
        </div>

        <div>
          <label class="text-xs font-semibold text-slate-600">Başlık</label>
          <input v-model="yeniDuyuru.baslik" class="input mt-1" placeholder="Örn. 2027 TEKNOFEST Takım Başvuruları" required />
        </div>

        <div>
          <label class="text-xs font-semibold text-slate-600">Özet / İçerik</label>
          <textarea v-model="yeniDuyuru.ozet" rows="4" class="input mt-1" placeholder="Vitrin sitesinde görünecek açıklama..." required></textarea>
        </div>

        <div class="pt-1 border-t border-slate-100 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <label class="text-xs font-semibold text-slate-600">Yönlendirme Bağlantısı (Opsiyonel)</label>
            <button
              v-if="clubState.ayarlar?.sosyal?.instagram"
              type="button"
              class="text-[11px] font-semibold text-blue-700 hover:underline"
              @click="instagramLinkiDoldur"
            >
              Kulüp Instagram'ı
            </button>
          </div>
          <input
            v-model="yeniDuyuru.baglanti_url"
            type="text"
            class="input"
            placeholder="https://instagram.com/..."
          />
          <input
            v-if="yeniDuyuru.baglanti_url.trim()"
            v-model="yeniDuyuru.baglanti_etiket"
            type="text"
            class="input !text-xs"
            placeholder="Buton yazısı (opsiyonel, örn. Instagram'da Görüntüle)"
          />
        </div>

        <p v-if="duyuruHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
          {{ duyuruHata }}
        </p>

        <button type="submit" class="btn-primary w-full justify-center" :disabled="duyuruYukleniyor">
          {{
            duyuruYukleniyor
              ? 'Kaydediliyor…'
              : duzenlenenDuyuruId
                ? 'Değişiklikleri Kaydet'
                : '+ Vitrinde Yayınla'
          }}
        </button>
      </form>

      <div class="lg:col-span-2 space-y-3">
        <template v-if="clubState.duyurular.length">
          <article
            v-for="d in clubState.duyurular"
            :key="d.id"
            class="card p-5 flex items-start justify-between gap-4"
            :class="duzenlenenDuyuruId === d.id ? 'ring-2 ring-blue-500/30' : ''"
          >
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="px-2 py-0.5 rounded-full text-[11px] font-semibold border"
                  :class="[
                    renk(duyuruKategoriBul(d.kategori_slug).renk).bg,
                    renk(duyuruKategoriBul(d.kategori_slug).renk).text,
                    renk(duyuruKategoriBul(d.kategori_slug).renk).border
                  ]"
                >
                  {{ duyuruKategoriBul(d.kategori_slug).ad }}
                </span>
                <span class="text-xs font-mono text-slate-400">{{ kisaTarih(d.tarih) }}</span>
              </div>
              <h3 class="mt-2 font-display font-bold text-navy">{{ d.baslik }}</h3>
              <p class="mt-1 text-sm text-slate-600 whitespace-pre-line">{{ d.ozet }}</p>
              <a
                v-if="duyuruBaglantiCoz(d.icerik_md).url"
                :href="duyuruBaglantiCoz(d.icerik_md).url"
                target="_blank"
                rel="noopener noreferrer"
                class="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline break-all"
              >
                <DuotoneIcon name="link" class="w-3.5 h-3.5 shrink-0" />
                <span>{{ duyuruBaglantiCoz(d.icerik_md).etiket || duyuruBaglantiCoz(d.icerik_md).url }}</span>
              </a>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button
                type="button"
                class="px-2.5 py-1 rounded-md text-xs font-semibold text-emerald-700 hover:bg-emerald-50 inline-flex items-center gap-1"
                title="Bu duyuruyu WhatsApp grubunda paylaş"
                @click="duyuruWhatsappPaylas(d)"
              >
                <DuotoneIcon name="whatsapp" class="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                class="px-2.5 py-1 rounded-md text-xs font-semibold text-blue-700 hover:bg-blue-50"
                @click="duyuruDuzenleBaslat(d)"
              >
                Düzenle
              </button>
              <button
                type="button"
                class="px-2.5 py-1 rounded-md text-xs font-semibold text-rose-700 hover:bg-rose-50"
                @click="duyuruKaldir(d.id)"
              >
                Sil
              </button>
            </div>
          </article>
        </template>
        <EmptyState
          v-else
          icon="megaphone"
          title="Henüz yayınlanmış duyuru yok"
          description="Soldaki formdan eklediğin duyurular gauteknolojikulubu.me üzerinde anında görünür."
        />
      </div>
    </div>

    <!-- 2) Galeri Fotoğrafları -->
    <div v-else-if="sekme === 'galeri'" class="grid gap-6 lg:grid-cols-3">
      <form class="card p-5 space-y-3.5 h-fit" @submit.prevent="galeriKaydet">
        <h2 class="font-display font-bold text-navy">Galeriye Fotoğraf Yükle</h2>

        <div>
          <label class="text-xs font-semibold text-slate-600">Fotoğraf dosyası</label>
          <input
            ref="fotoInput"
            type="file"
            accept="image/*"
            class="input mt-1 !py-1.5 text-xs"
            required
            @change="fotoSecildi"
          />
        </div>

        <div>
          <label class="text-xs font-semibold text-slate-600">Açıklama (fotoğrafın üzerine gelince görünür)</label>
          <input v-model="yeniFoto.baslik" class="input mt-1" placeholder="Örn. İHA kanat prototip testi" required />
        </div>

        <div>
          <label class="text-xs font-semibold text-slate-600">Tarih</label>
          <input v-model="yeniFoto.tarih" type="date" class="input mt-1" required />
        </div>

        <p v-if="galeriHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
          {{ galeriHata }}
        </p>

        <button type="submit" class="btn-primary w-full justify-center" :disabled="galeriYukleniyor">
          {{ galeriYukleniyor ? 'Yükleniyor…' : '+ Fotoğrafı Yükle' }}
        </button>
      </form>

      <div class="lg:col-span-2">
        <div v-if="clubState.galeri.length" class="grid gap-4 sm:grid-cols-2">
          <figure
            v-for="g in clubState.galeri"
            :key="g.id"
            class="card overflow-hidden flex flex-col"
          >
            <div class="aspect-[16/10] bg-slate-100 overflow-hidden">
              <img :src="g.gorsel_url" :alt="g.baslik" class="w-full h-full object-cover" loading="lazy" />
            </div>
            <figcaption class="p-3.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="text-sm font-semibold text-navy truncate">{{ g.baslik }}</div>
                <div class="text-xs font-mono text-slate-400">{{ kisaTarih(g.tarih) }}</div>
              </div>
              <button
                type="button"
                class="px-2.5 py-1 rounded-md text-xs font-semibold text-rose-700 hover:bg-rose-50 shrink-0"
                @click="galeriKaldir(g)"
              >
                Sil
              </button>
            </figcaption>
          </figure>
        </div>
        <EmptyState
          v-else
          icon="image"
          title="Galeride henüz fotoğraf yok"
          description="Yüklediğin fotoğraflar Supabase Storage (public-media) üzerinden vitrin galerisinde sergilenir."
        />
      </div>
    </div>

    <!-- 3) Site Ayarları -->
    <form v-else class="card p-6 max-w-2xl space-y-4" @submit.prevent="ayarlariKaydet">
      <div class="grid gap-4 sm:grid-cols-3">
        <div class="sm:col-span-2">
          <label class="text-xs font-semibold text-slate-600">Kulüp adı</label>
          <input v-model="ayarForm.kulupAdi" class="input mt-1" required />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Hedef TEKNOFEST sezonu</label>
          <input v-model="ayarForm.hedefSezon" class="input mt-1" placeholder="2027" required />
        </div>
      </div>

      <div>
        <label class="text-xs font-semibold text-slate-600">Üst başlık / Slogan</label>
        <input v-model="ayarForm.slogan" class="input mt-1" required />
      </div>

      <div>
        <label class="text-xs font-semibold text-slate-600">Ana sayfa tanıtım açıklaması</label>
        <textarea v-model="ayarForm.aciklama" rows="3" class="input mt-1" required></textarea>
      </div>

      <div class="pt-2 border-t border-slate-100 grid gap-3 sm:grid-cols-3">
        <div>
          <label class="text-xs font-semibold text-slate-600">Instagram bağlantısı</label>
          <input v-model="ayarForm.sosyal.instagram" class="input mt-1" placeholder="https://instagram.com/..." />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">GitHub bağlantısı</label>
          <input v-model="ayarForm.sosyal.github" class="input mt-1" placeholder="https://github.com/..." />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">İletişim e-postası</label>
          <input v-model="ayarForm.sosyal.eposta" type="email" class="input mt-1" placeholder="kulup@gmail.com" />
        </div>
      </div>

      <p v-if="ayarHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
        {{ ayarHata }}
      </p>

      <div class="flex items-center gap-3 pt-2">
        <button type="submit" class="btn-primary" :disabled="ayarYukleniyor">
          {{ ayarYukleniyor ? 'Kaydediliyor…' : 'Ayarları Kaydet' }}
        </button>
        <span v-if="ayarKaydedildi" class="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
          <DuotoneIcon name="check-circle" class="w-4 h-4 shrink-0" />
          <span>Kaydedildi — Vitrin sitesinde anında yayında</span>
        </span>
      </div>
    </form>
  </div>
</template>
