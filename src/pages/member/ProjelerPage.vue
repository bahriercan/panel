<script setup>
import { ref, reactive, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import DuotoneIcon from '../../components/DuotoneIcon.vue'
import JiraWorkspace from '../../components/jira/JiraWorkspace.vue'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { useJira } from '../../stores/jira.js'
import { tarih, renk, renkler, basHarfler } from '../../lib/format.js'

const { state: authState, isAdmin, canWrite } = useAuth()
const {
  state: clubState,
  dokumanKlasorleri,
  klasorBul,
  turBul,
  uyeBul,
  projeOlustur,
  projeGuncelle,
  projeSil,
  dokumanOlustur,
  dosyaIndirmeLinki,
  dokumanSil
} = useClub()
const { state: jiraState, tamamlandiMi } = useJira()

const seciliProjeId = ref(null)
const aktifSekme = ref('gorevler')

// Yeni / düzenle proje modal
const projeModal = ref(false)
const projeHata = ref('')
const projeKaydediliyor = ref(false)
const projeForm = reactive({
  id: null,
  kod: '',
  ad: '',
  alan: 'Havacılık',
  sezon: 2027,
  durum: 'Aktif',
  renk: 'blue',
  ozet: '',
  public: true,
  uyeler: []
})

// Yeni doküman modal
const dokModal = ref(false)
const dokHata = ref('')
const dokKaydediliyor = ref(false)
const dokDosyalar = ref([])
const dokForm = reactive({
  klasor: 'raporlar',
  baslik: '',
  ozet: '',
  icerik_md: '',
  link: ''
})

const seciliProje = computed(() => clubState.projeler.find((p) => p.id === seciliProjeId.value) || null)

function projeGorevleri(projeId) {
  return jiraState.gorevler.filter((g) => g.proje === projeId)
}

function projeIlerleme(proje) {
  const isler = projeGorevleri(proje.id)
  if (!isler.length) return 0
  return Math.round((isler.filter((g) => tamamlandiMi(g)).length / isler.length) * 100)
}

const projeDokumanlari = computed(() =>
  seciliProje.value ? clubState.dokumanlar.filter((d) => d.proje === seciliProje.value.id) : []
)

const projeEtkinlikleri = computed(() =>
  seciliProje.value
    ? clubState.etkinlikler
        .filter((e) => e.proje === seciliProje.value.id)
        .sort((a, b) => new Date(b.baslangic) - new Date(a.baslangic))
    : []
)

const projeUyeleri = computed(() =>
  seciliProje.value ? seciliProje.value.uyeler.map((id) => uyeBul(id)).filter(Boolean) : []
)

function projeAc(id) {
  seciliProjeId.value = id
  aktifSekme.value = 'gorevler'
}

function yeniProjeModalAc() {
  projeForm.id = null
  projeForm.kod = ''
  projeForm.ad = ''
  projeForm.alan = 'Havacılık'
  projeForm.sezon = 2027
  projeForm.durum = 'Aktif'
  projeForm.renk = 'blue'
  projeForm.ozet = ''
  projeForm.public = true
  projeForm.uyeler = authState.user?.id ? [authState.user.id] : []
  projeHata.value = ''
  projeModal.value = true
}

function projeDuzenleAc(p) {
  projeForm.id = p.id
  projeForm.kod = p.kod
  projeForm.ad = p.ad
  projeForm.alan = p.alan
  projeForm.sezon = p.sezon
  projeForm.durum = p.durum
  projeForm.renk = p.renk
  projeForm.ozet = p.ozet
  projeForm.public = p.public
  projeForm.uyeler = [...(p.uyeler || [])]
  projeHata.value = ''
  projeModal.value = true
}

async function projeKaydet() {
  projeHata.value = ''
  projeKaydediliyor.value = true
  try {
    if (projeForm.id) {
      await projeGuncelle(projeForm.id, {
        ad: projeForm.ad.trim(),
        alan: projeForm.alan,
        sezon: Number(projeForm.sezon) || 2027,
        durum: projeForm.durum,
        renk: projeForm.renk,
        ozet: projeForm.ozet.trim(),
        public: projeForm.public,
        uyeler: projeForm.uyeler
      })
    } else {
      await projeOlustur(projeForm)
    }
    projeModal.value = false
  } catch (e) {
    projeHata.value = e.message
  } finally {
    projeKaydediliyor.value = false
  }
}

async function seciliProjeyiSil() {
  if (!seciliProje.value) return
  if (!confirm(`"${seciliProje.value.ad}" projesini ve bağlı görevlerini silmek istediğine emin misin?`)) return
  await projeSil(seciliProje.value.id)
  seciliProjeId.value = null
}

function dokModalAc() {
  dokForm.klasor = dokumanKlasorleri.value[0]?.slug || 'raporlar'
  dokForm.baslik = ''
  dokForm.ozet = ''
  dokForm.icerik_md = ''
  dokForm.link = ''
  dokDosyalar.value = []
  dokHata.value = ''
  dokModal.value = true
}

async function dokKaydet() {
  if (!seciliProje.value || !dokForm.baslik.trim()) return
  dokHata.value = ''
  dokKaydediliyor.value = true
  try {
    await dokumanOlustur({ ...dokForm, proje: seciliProje.value.id }, dokDosyalar.value)
    dokModal.value = false
  } catch (e) {
    dokHata.value = e.message
  } finally {
    dokKaydediliyor.value = false
  }
}

async function dosyaIndir(f) {
  const url = await dosyaIndirmeLinki(f.storage_path)
  window.open(url, '_blank', 'noopener')
}

function boyutFormatla(bytes) {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
</script>

<template>
  <!-- Proje detay görünümü -->
  <template v-if="seciliProje">
    <div class="container-page pt-8 pb-6">
      <button
        type="button"
        class="text-xs font-semibold text-slate-500 hover:text-navy inline-flex items-center gap-1 mb-4"
        @click="seciliProjeId = null"
      >
        ← Tüm projelere dön
      </button>

      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2 py-0.5 rounded-md bg-navy text-white font-mono text-[11px] font-semibold">
              {{ seciliProje.kod }}
            </span>
            <span
              class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
              :class="[renk(seciliProje.renk).bg, renk(seciliProje.renk).text, renk(seciliProje.renk).border]"
            >
              {{ seciliProje.alan }}
            </span>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-100 text-slate-600">{{ seciliProje.sezon }}</span>
            <span
              class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
              :class="seciliProje.public ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'"
            >
              {{ seciliProje.public ? 'Vitrinde görünür' : 'Gizli (yalnızca üyelere)' }}
            </span>
          </div>
          <h1 class="mt-2 font-display text-2xl sm:text-3xl font-bold text-navy tracking-tight">{{ seciliProje.ad }}</h1>
          <p class="mt-1.5 text-sm text-slate-500 max-w-2xl">{{ seciliProje.ozet }}</p>
        </div>

        <div class="flex items-center gap-2">
          <button v-if="isAdmin" type="button" class="btn-ghost !py-2 !px-3 !text-xs" @click="projeDuzenleAc(seciliProje)">
            Düzenle
          </button>
          <button v-if="isAdmin" type="button" class="px-3 py-2 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50" @click="seciliProjeyiSil">
            Sil
          </button>
        </div>
      </div>

      <div class="mt-6 border-b border-slate-200 flex flex-wrap gap-6 text-sm">
        <button
          type="button"
          class="pb-3 font-semibold border-b-2 transition"
          :class="aktifSekme === 'gorevler' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
          @click="aktifSekme = 'gorevler'"
        >
          Görevler &amp; Pano ({{ projeGorevleri(seciliProje.id).length }})
        </button>
        <button
          type="button"
          class="pb-3 font-semibold border-b-2 transition"
          :class="aktifSekme === 'dokumanlar' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
          @click="aktifSekme = 'dokumanlar'"
        >
          Dokümanlar ({{ projeDokumanlari.length }})
        </button>
        <button
          type="button"
          class="pb-3 font-semibold border-b-2 transition"
          :class="aktifSekme === 'toplantilar' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
          @click="aktifSekme = 'toplantilar'"
        >
          Toplantılar ({{ projeEtkinlikleri.length }})
        </button>
        <button
          type="button"
          class="pb-3 font-semibold border-b-2 transition"
          :class="aktifSekme === 'uyeler' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
          @click="aktifSekme = 'uyeler'"
        >
          Üyeler ({{ projeUyeleri.length }})
        </button>
      </div>
    </div>

    <div class="container-page pb-12">
      <!-- Görevler & Jira Panosu -->
      <div v-if="aktifSekme === 'gorevler'">
        <JiraWorkspace :project-id="seciliProje.id" />
      </div>

      <!-- Dokümanlar -->
      <div v-else-if="aktifSekme === 'dokumanlar'" class="space-y-4">
        <div v-if="canWrite" class="flex justify-end">
          <button type="button" class="btn-primary !py-2 !px-3.5 !text-xs" @click="dokModalAc">+ Doküman / Dosya Ekle</button>
        </div>

        <div v-if="projeDokumanlari.length" class="space-y-3">
          <article v-for="d in projeDokumanlari" :key="d.id" class="card p-5">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                class="px-2 py-0.5 rounded-full font-semibold border"
                :class="[renk(klasorBul(d.klasor)?.renk).bg, renk(klasorBul(d.klasor)?.renk).text, renk(klasorBul(d.klasor)?.renk).border]"
              >
                {{ klasorBul(d.klasor)?.ad || d.klasor }}
              </span>
              <div class="flex items-center gap-3">
                <span class="text-slate-400">{{ tarih(d.tarih) }} · {{ uyeBul(d.yazar)?.ad_soyad || 'Üye' }}</span>
                <button
                  v-if="canWrite && (isAdmin || d.yazar === authState.user?.id)"
                  type="button"
                  class="text-rose-700 hover:underline font-semibold"
                  @click="dokumanSil(d.id)"
                >
                  Sil
                </button>
              </div>
            </div>
            <h3 class="mt-2 font-display font-bold text-navy">{{ d.baslik }}</h3>
            <p v-if="d.ozet" class="mt-1 text-sm text-slate-600">{{ d.ozet }}</p>
            <p v-if="d.icerik_md" class="mt-2 text-xs text-slate-600 whitespace-pre-line bg-slate-50 border border-slate-200 rounded-lg p-3">{{ d.icerik_md }}</p>
            <div v-if="d.dosyalar?.length || d.link" class="mt-3 flex flex-wrap gap-2">
              <button
                v-for="f in d.dosyalar"
                :key="f.id"
                type="button"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 border border-slate-200 transition"
                @click="dosyaIndir(f)"
              >
                <DuotoneIcon name="paperclip" class="w-3.5 h-3.5 shrink-0 text-[#5A81DB]" />
                <span>{{ f.dosya_adi }}</span>
                <span class="text-slate-400">({{ boyutFormatla(f.boyut_bytes) }})</span>
              </button>
              <a
                v-if="d.link"
                :href="d.link"
                target="_blank"
                rel="noopener"
                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200 hover:bg-blue-100"
              >
                ↗ Harici Bağlantı
              </a>
            </div>
          </article>
        </div>
        <EmptyState v-else icon="doc" title="Doküman yok" description="Bu proje için rapor, CAD veya not ekleyebilirsin." />
      </div>

      <!-- Toplantılar -->
      <div v-else-if="aktifSekme === 'toplantilar'">
        <div v-if="projeEtkinlikleri.length" class="space-y-3">
          <article v-for="e in projeEtkinlikleri" :key="e.id" class="card p-5">
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="font-mono text-slate-500">{{ tarih(e.baslangic) }}</span>
              <span
                class="px-2 py-0.5 rounded-full text-[11px] font-semibold border"
                :class="[renk(turBul(e.tur)?.renk).bg, renk(turBul(e.tur)?.renk).text, renk(turBul(e.tur)?.renk).border]"
              >
                {{ turBul(e.tur)?.ad || e.tur }}
              </span>
              <span
                class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                :class="e.durum === 'yapildi' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'"
              >
                {{ e.durum === 'yapildi' ? 'Yapıldı' : 'Planlandı' }}
              </span>
            </div>
            <h3 class="mt-2 font-display font-bold text-navy">{{ e.baslik }}</h3>
            <p v-if="e.notlar" class="mt-1.5 text-sm text-slate-600">{{ e.notlar }}</p>
            <div v-if="e.kararlar?.length" class="mt-3 pt-3 border-t border-slate-100">
              <div class="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">Alınan kararlar</div>
              <ul class="list-disc list-inside text-sm text-slate-700 space-y-0.5">
                <li v-for="k in e.kararlar" :key="k">{{ k }}</li>
              </ul>
            </div>
          </article>
        </div>
        <EmptyState v-else icon="calendar" title="Toplantı yok" description="Takvim sayfasından bu projeye bağlı toplantı ekleyebilirsin." />
      </div>

      <!-- Üyeler -->
      <div v-else>
        <div v-if="projeUyeleri.length" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="u in projeUyeleri" :key="u.id" class="card p-4 flex items-center gap-3">
            <span class="w-10 h-10 rounded-full bg-navy text-white text-xs font-bold grid place-items-center shrink-0">
              {{ basHarfler(u.ad_soyad) }}
            </span>
            <div class="min-w-0">
              <div class="font-semibold text-sm text-navy truncate">{{ u.ad_soyad }}</div>
              <div class="text-xs text-slate-500">{{ u.ekip }} · @{{ u.kullanici_adi }}</div>
            </div>
          </div>
        </div>
        <EmptyState v-else icon="users" title="Üye atanmamış" description="Admin proje düzenleme penceresinden üye atayabilir." />
      </div>
    </div>
  </template>

  <!-- Proje listesi görünümü -->
  <template v-else>
    <PageHeader eyebrow="Üye alanı" title="Projeler" description="Her projenin kendi bölümü: Kanban görev panosu, sprintler, dokümanlar ve toplantılar.">
      <template #actions>
        <button v-if="isAdmin" type="button" class="btn-primary" @click="yeniProjeModalAc">+ Yeni proje</button>
      </template>
    </PageHeader>
    <div class="container-page pb-12">
      <div v-if="clubState.projeler.length" class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="p in clubState.projeler"
          :key="p.id"
          type="button"
          class="card p-6 text-left flex flex-col hover:border-blue-300 hover:shadow transition"
          @click="projeAc(p.id)"
        >
          <div class="flex flex-wrap items-center gap-2 w-full">
            <span class="px-2 py-0.5 rounded bg-navy text-white font-mono text-[11px] font-semibold">
              {{ p.kod }}
            </span>
            <span
              class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
              :class="[renk(p.renk).bg, renk(p.renk).text, renk(p.renk).border]"
            >
              {{ p.alan }}
            </span>
            <span class="text-xs font-mono text-slate-400">{{ p.sezon }}</span>
            <span
              v-if="!p.public"
              class="ml-auto px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200"
            >
              Gizli
            </span>
          </div>

          <h2 class="mt-3 font-display text-lg font-bold text-navy">{{ p.ad }}</h2>
          <p class="mt-1.5 text-sm text-slate-500 flex-1">{{ p.ozet }}</p>

          <div class="mt-4 w-full">
            <div class="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Görev ilerlemesi</span>
              <span class="font-mono font-semibold text-navy">%{{ projeIlerleme(p) }}</span>
            </div>
            <div class="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div class="h-full rounded-full transition-all" :class="renk(p.renk).solid" :style="{ width: projeIlerleme(p) + '%' }"></div>
            </div>
          </div>

          <div class="mt-4 pt-3 border-t border-slate-100 w-full flex items-center justify-between text-xs text-slate-500">
            <span>{{ projeGorevleri(p.id).length }} görev · {{ clubState.dokumanlar.filter((d) => d.proje === p.id).length }} doküman</span>
            <span class="font-semibold text-blue-700">Panoyu aç →</span>
          </div>
        </button>
      </div>
      <EmptyState v-else icon="rocket" title="Henüz proje oluşturulmamış" description="İlk TEKNOFEST projesini açarak görev panosunu ve doküman arşivini başlatabilirsin.">
        <button v-if="isAdmin" type="button" class="btn-primary" @click="yeniProjeModalAc">+ İlk projeyi oluştur</button>
      </EmptyState>
    </div>
  </template>

  <!-- Proje oluştur / düzenle modal -->
  <div
    v-if="projeModal && isAdmin"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    @click.self="projeModal = false"
  >
    <form class="card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4" @submit.prevent="projeKaydet">
      <div class="flex items-start justify-between">
        <h3 class="font-display text-lg font-bold text-navy">{{ projeForm.id ? 'Projeyi Düzenle' : 'Yeni Proje Oluştur' }}</h3>
        <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="projeModal = false">
          <DuotoneIcon name="close" class="w-4 h-4" />
        </button>
      </div>

      <div class="grid grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600">Kısa Kod (IHA)</label>
          <input
            v-model="projeForm.kod"
            class="input mt-1 font-mono uppercase"
            placeholder="IHA"
            maxlength="8"
            :disabled="!!projeForm.id"
            required
          />
        </div>
        <div class="col-span-2">
          <label class="block text-xs font-semibold text-slate-600">Proje adı</label>
          <input v-model="projeForm.ad" class="input mt-1" placeholder="Örn. Savaşan İHA" required />
        </div>
      </div>

      <div class="grid grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600">Alan</label>
          <input v-model="projeForm.alan" class="input mt-1" placeholder="Havacılık" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600">Sezon</label>
          <input v-model="projeForm.sezon" type="number" class="input mt-1" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600">Renk</label>
          <select v-model="projeForm.renk" class="input mt-1">
            <option v-for="r in Object.keys(renkler)" :key="r" :value="r">{{ r }}</option>
          </select>
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Kısa özet</label>
        <textarea v-model="projeForm.ozet" rows="2" class="input mt-1" placeholder="Projenin amacı ve hedefi..."></textarea>
      </div>

      <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
        <input v-model="projeForm.public" type="checkbox" class="rounded border-slate-300 text-blue-600" />
        <span>Tanıtım sitesinde (gauteknolojikulubu.me) herkese açık göster</span>
      </label>

      <div>
        <label class="block text-xs font-semibold text-slate-600 mb-1.5">Proje üyeleri</label>
        <div class="max-h-36 overflow-y-auto rounded-lg border border-slate-200 p-2.5 grid sm:grid-cols-2 gap-1.5 text-xs">
          <label v-for="u in clubState.uyeler.filter((x) => x.aktif)" :key="u.id" class="flex items-center gap-2">
            <input v-model="projeForm.uyeler" type="checkbox" :value="u.id" class="rounded border-slate-300 text-blue-600" />
            <span>{{ u.ad_soyad }}</span>
          </label>
        </div>
      </div>

      <p v-if="projeHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">{{ projeHata }}</p>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="btn-ghost" @click="projeModal = false">İptal</button>
        <button type="submit" class="btn-primary" :disabled="projeKaydediliyor">
          {{ projeKaydediliyor ? 'Kaydediliyor…' : 'Kaydet' }}
        </button>
      </div>
    </form>
  </div>

  <!-- Proje dokümanı ekle modal -->
  <div
    v-if="dokModal"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    @click.self="dokModal = false"
  >
    <form class="card w-full max-w-lg p-6 space-y-4" @submit.prevent="dokKaydet">
      <div class="flex items-start justify-between">
        <h3 class="font-display text-lg font-bold text-navy">Proje Dokümanı Ekle</h3>
        <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="dokModal = false">
          <DuotoneIcon name="close" class="w-4 h-4" />
        </button>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600">Klasör</label>
          <select v-model="dokForm.klasor" class="input mt-1">
            <option v-for="k in dokumanKlasorleri" :key="k.slug" :value="k.slug">{{ k.ad }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600">Harici link (Drive/GitHub)</label>
          <input v-model="dokForm.link" class="input mt-1" placeholder="https://..." />
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Başlık</label>
        <input v-model="dokForm.baslik" class="input mt-1" required />
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Kısa özet</label>
        <input v-model="dokForm.ozet" class="input mt-1" />
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Notlar</label>
        <textarea v-model="dokForm.icerik_md" rows="3" class="input mt-1"></textarea>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Dosya ekleri (maks. 50 MB)</label>
        <input
          type="file"
          multiple
          class="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-navy hover:file:bg-slate-200"
          @change="dokDosyalar = Array.from($event.target.files || [])"
        />
      </div>

      <p v-if="dokHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">{{ dokHata }}</p>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="btn-ghost" @click="dokModal = false">İptal</button>
        <button type="submit" class="btn-primary" :disabled="dokKaydediliyor">
          {{ dokKaydediliyor ? 'Yükleniyor…' : 'Kaydet' }}
        </button>
      </div>
    </form>
  </div>
</template>
