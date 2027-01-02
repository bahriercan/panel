<script setup>
import { ref, reactive, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import DuotoneIcon from '../../components/DuotoneIcon.vue'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { useJira } from '../../stores/jira.js'
import { gunAy, saat, tarih, renk } from '../../lib/format.js'
import { icsIndir } from '../../lib/ics.js'
import { whatsappAc, etkinlikWhatsappMetni } from '../../lib/whatsapp.js'

const { state: authState, isAdmin, canWrite } = useAuth()
const {
  state: clubState,
  etkinlikTurleri,
  turBul,
  projeBul,
  uyeBul,
  etkinlikOlustur,
  tutanakKaydet,
  etkinlikSil
} = useClub()
const { gorevOlustur } = useJira()

const durumFiltre = ref('hepsi')
const gorunurlukFiltre = ref('hepsi')
const projeFiltre = ref('hepsi')

// Yeni etkinlik modal
const yeniModal = ref(false)
const yeniHata = ref('')
const yeniKaydediliyor = ref(false)
const yeniForm = reactive({
  baslik: '',
  tur: 'toplanti',
  proje: '',
  baslangic: '',
  bitis: '',
  yer: '',
  gorunurluk: 'ekip_ici'
})

// Tutanak görüntüle & düzenle modal
const seciliEtkinlik = ref(null)
const tutanakKaydediliyor = ref(false)
const tutanakMesaj = ref('')
const tutanakForm = reactive({
  durum: 'yapildi',
  gorunurluk: 'ekip_ici',
  katilanlar: [],
  notlar: '',
  kararMetni: '',
  public_ozet: ''
})

const filtrelenmis = computed(() =>
  clubState.etkinlikler
    .filter((e) => {
      if (durumFiltre.value !== 'hepsi' && e.durum !== durumFiltre.value) return false
      if (gorunurlukFiltre.value !== 'hepsi' && e.gorunurluk !== gorunurlukFiltre.value) return false
      if (projeFiltre.value === 'genel' && e.proje !== null) return false
      if (projeFiltre.value !== 'hepsi' && projeFiltre.value !== 'genel' && e.proje !== projeFiltre.value) return false
      return true
    })
    .sort((a, b) => new Date(b.baslangic) - new Date(a.baslangic))
)

function etkinlikWhatsappPaylas(e) {
  const metin = etkinlikWhatsappMetni(e, {
    turAd: turBul(e.tur)?.ad || e.tur,
    projeAd: e.proje ? projeBul(e.proje)?.ad : '',
    tarihStr: tarih(e.baslangic),
    saatStr: saat(e.baslangic)
  })
  whatsappAc(metin)
}

function yeniAc() {
  const simdi = new Date(Date.now() + 3600000)
  yeniForm.baslik = ''
  yeniForm.tur = etkinlikTurleri.value[0]?.slug || 'toplanti'
  yeniForm.proje = ''
  yeniForm.baslangic = simdi.toISOString().slice(0, 16)
  yeniForm.bitis = ''
  yeniForm.yer = ''
  yeniForm.gorunurluk = 'ekip_ici'
  yeniHata.value = ''
  yeniModal.value = true
}

async function etkinlikKaydet() {
  yeniHata.value = ''
  yeniKaydediliyor.value = true
  try {
    await etkinlikOlustur({
      ...yeniForm,
      proje: yeniForm.proje || null
    })
    yeniModal.value = false
  } catch (e) {
    yeniHata.value = e.message
  } finally {
    yeniKaydediliyor.value = false
  }
}

function tutanakAc(e) {
  seciliEtkinlik.value = e
  tutanakForm.durum = e.durum || 'planlandi'
  tutanakForm.gorunurluk = e.gorunurluk || 'ekip_ici'
  tutanakForm.katilanlar = [...(e.katilanlar || [])]
  tutanakForm.notlar = e.notlar || ''
  tutanakForm.kararMetni = (e.kararlar || []).join('\n')
  tutanakForm.public_ozet = e.public_ozet || ''
  tutanakMesaj.value = ''
}

async function tutanagiGuncelle() {
  if (!seciliEtkinlik.value) return
  tutanakKaydediliyor.value = true
  tutanakMesaj.value = ''
  try {
    const kararlar = tutanakForm.kararMetni
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
    await tutanakKaydet(seciliEtkinlik.value.id, {
      durum: tutanakForm.durum,
      gorunurluk: tutanakForm.gorunurluk,
      katilanlar: tutanakForm.katilanlar,
      notlar: tutanakForm.notlar,
      kararlar,
      public_ozet: tutanakForm.public_ozet
    })
    seciliEtkinlik.value = clubState.etkinlikler.find((x) => x.id === seciliEtkinlik.value.id) || null
    tutanakMesaj.value = 'Tutanak kaydedildi.'
  } catch (e) {
    tutanakMesaj.value = 'Hata: ' + e.message
  } finally {
    tutanakKaydediliyor.value = false
  }
}

async function karardanGorevAc(karar) {
  if (!seciliEtkinlik.value) return
  const yeni = await gorevOlustur({
    proje: seciliEtkinlik.value.proje || null,
    baslik: karar,
    aciklama: `"${seciliEtkinlik.value.baslik}" toplantısında alınan karar.`
  })
  tutanakMesaj.value = `${yeni.kod} koduyla Jira panosuna eklendi.`
}
</script>

<template>
  <PageHeader eyebrow="Üye alanı" title="Takvim ve Toplantı Arşivi" description="Toplantıları planla, sonrasında tutanağını gir: yoklama, notlar, kararlar ve vitrin özeti.">
    <template #actions>
      <button
        v-if="filtrelenmis.length"
        type="button"
        class="btn-outline"
        title="Google Takvim, Apple Takvim veya Outlook'a aktar"
        @click="icsIndir(filtrelenmis, 'gau-teknoloji-takvim.ics')"
      >
        <DuotoneIcon name="download" class="w-4 h-4" />
        <span>Takvimi İndir (.ics)</span>
      </button>
      <button v-if="canWrite" type="button" class="btn-primary" @click="yeniAc">+ Etkinlik / Toplantı</button>
      <span v-else class="px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
        Salt Okunur · Kulüp Üyesi
      </span>
    </template>
  </PageHeader>

  <div class="container-page pb-12 space-y-6">
    <!-- Filtreler -->
    <div v-if="clubState.etkinlikler.length" class="card p-4 flex flex-wrap items-center gap-3 text-xs">
      <div class="flex items-center gap-1.5">
        <span class="text-slate-500 font-semibold">Durum:</span>
        <button
          v-for="opt in [
            { v: 'hepsi', l: 'Tümü' },
            { v: 'planlandi', l: 'Yaklaşan' },
            { v: 'yapildi', l: 'Yapılan' }
          ]"
          :key="opt.v"
          type="button"
          class="px-2.5 py-1 rounded-md font-semibold transition"
          :class="durumFiltre === opt.v ? 'bg-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
          @click="durumFiltre = opt.v"
        >
          {{ opt.l }}
        </button>
      </div>

      <div class="flex items-center gap-1.5">
        <span class="text-slate-500 font-semibold">Görünürlük:</span>
        <select v-model="gorunurlukFiltre" class="input !py-1 !px-2 !w-auto !text-xs">
          <option value="hepsi">Tümü</option>
          <option value="herkese_acik">Herkese açık</option>
          <option value="ekip_ici">Ekip içi</option>
        </select>
      </div>

      <div class="flex items-center gap-1.5">
        <span class="text-slate-500 font-semibold">Proje:</span>
        <select v-model="projeFiltre" class="input !py-1 !px-2 !w-auto !text-xs">
          <option value="hepsi">Tümü</option>
          <option value="genel">Genel / Kulüp</option>
          <option v-for="p in clubState.projeler" :key="p.id" :value="p.id">{{ p.ad }}</option>
        </select>
      </div>

      <span class="ml-auto text-slate-400 font-mono">{{ filtrelenmis.length }} kayıt</span>
    </div>

    <!-- Etkinlik listesi -->
    <div v-if="filtrelenmis.length" class="space-y-3">
      <article
        v-for="e in filtrelenmis"
        :key="e.id"
        class="card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-blue-300 cursor-pointer transition"
        @click="tutanakAc(e)"
      >
        <div class="w-14 shrink-0 rounded-lg bg-slate-100 border border-slate-200 py-2 text-center">
          <div class="text-[10px] font-mono font-semibold text-slate-500">{{ gunAy(e.baslangic).ay }}</div>
          <div class="text-xl font-display font-bold text-navy leading-tight">{{ gunAy(e.baslangic).gun }}</div>
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <span
              class="px-2 py-0.5 rounded-full text-[11px] font-semibold border"
              :class="[renk(turBul(e.tur)?.renk).bg, renk(turBul(e.tur)?.renk).text, renk(turBul(e.tur)?.renk).border]"
            >
              {{ turBul(e.tur)?.ad || e.tur }}
            </span>
            <span
              class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
              :class="e.gorunurluk === 'herkese_acik' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'"
            >
              {{ e.gorunurluk === 'herkese_acik' ? 'Herkese açık (Vitrin)' : 'Ekip içi' }}
            </span>
            <span
              class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
              :class="e.durum === 'yapildi' ? 'bg-teal-50 text-teal-700' : 'bg-blue-50 text-blue-700'"
            >
              {{ e.durum === 'yapildi' ? 'Yapıldı' : 'Planlandı' }}
            </span>
            <span v-if="e.proje && projeBul(e.proje)" class="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-600">
              {{ projeBul(e.proje).ad }}
            </span>
          </div>

          <h3 class="mt-1.5 font-display font-bold text-navy">{{ e.baslik }}</h3>
          <div class="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-500">
            <span>{{ gunAy(e.baslangic).haftaGunu }}, {{ saat(e.baslangic) }}</span>
            <span v-if="e.yer" class="inline-flex items-center gap-1">
              <DuotoneIcon name="pin" class="w-3.5 h-3.5 text-[#5A81DB]" />
              <span>{{ e.yer }}</span>
            </span>
            <span v-if="e.katilanlar?.length" class="inline-flex items-center gap-1">
              <DuotoneIcon name="users" class="w-3.5 h-3.5 text-[#5A81DB]" />
              <span>{{ e.katilanlar.length }} katılımcı</span>
            </span>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0 self-start sm:self-center">
          <button
            v-if="canWrite"
            type="button"
            class="px-2.5 py-2 rounded-lg text-xs font-semibold text-emerald-700 hover:bg-emerald-50 border border-emerald-200/80 bg-white inline-flex items-center gap-1.5 transition"
            title="Bu etkinliği WhatsApp grubunda paylaş"
            @click.stop="etkinlikWhatsappPaylas(e)"
          >
            <DuotoneIcon name="whatsapp" class="w-3.5 h-3.5" />
            <span class="hidden md:inline">WhatsApp</span>
          </button>
          <button
            type="button"
            class="btn-ghost !py-2 !px-2.5 !text-xs"
            title="Bu etkinliği telefon/bilgisayar takvimine ekle (.ics)"
            @click.stop="icsIndir(e, `etkinlik-${e.id}.ics`)"
          >
            <DuotoneIcon name="download" class="w-3.5 h-3.5" />
            <span class="hidden md:inline">.ics</span>
          </button>
          <button
            type="button"
            class="btn-ghost !py-2 !px-3 !text-xs"
            @click.stop="tutanakAc(e)"
          >
            {{ canWrite ? (e.durum === 'yapildi' ? 'Tutanağı aç' : 'Tutanak gir') : 'Detayları gör' }}
          </button>
        </div>
      </article>
    </div>
    <EmptyState
      v-else
      icon="calendar"
      :title="clubState.etkinlikler.length ? 'Filtreye uyan kayıt yok' : 'Takvim boş'"
      description="Toplantı veya etkinlik ekleyip herkese açık (vitrin) ya da ekip içi olarak işaretleyebilirsin."
    >
      <button v-if="canWrite && !clubState.etkinlikler.length" type="button" class="btn-primary" @click="yeniAc">+ İlk etkinliği ekle</button>
    </EmptyState>
  </div>

  <!-- Yeni Etkinlik Modalı -->
  <div
    v-if="yeniModal"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    @click.self="yeniModal = false"
  >
    <form class="card w-full max-w-lg p-6 space-y-4" @submit.prevent="etkinlikKaydet">
      <div class="flex items-start justify-between">
        <h3 class="font-display text-lg font-bold text-navy">Yeni Etkinlik / Toplantı</h3>
        <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="yeniModal = false">
          <DuotoneIcon name="close" class="w-4 h-4" />
        </button>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Başlık</label>
        <input v-model="yeniForm.baslik" class="input mt-1" placeholder="Örn. Haftalık genel toplantı" required />
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600">Tür</label>
          <select v-model="yeniForm.tur" class="input mt-1">
            <option v-for="t in etkinlikTurleri" :key="t.slug" :value="t.slug">{{ t.ad }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600">Proje</label>
          <select v-model="yeniForm.proje" class="input mt-1">
            <option value="">Genel / Kulüp</option>
            <option v-for="p in clubState.projeler" :key="p.id" :value="p.id">{{ p.ad }}</option>
          </select>
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600">Başlangıç</label>
          <input v-model="yeniForm.baslangic" type="datetime-local" class="input mt-1" required />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600">Yer / Bağlantı</label>
          <input v-model="yeniForm.yer" class="input mt-1" placeholder="Kulüp odası / Meet" />
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Görünürlük</label>
        <select v-model="yeniForm.gorunurluk" class="input mt-1">
          <option value="ekip_ici">Ekip içi (yalnızca panelde görünür)</option>
          <option value="herkese_acik">Herkese açık (tanıtım sitesinde de görünür)</option>
        </select>
      </div>

      <p v-if="yeniHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">{{ yeniHata }}</p>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="btn-ghost" @click="yeniModal = false">İptal</button>
        <button type="submit" class="btn-primary" :disabled="yeniKaydediliyor">
          {{ yeniKaydediliyor ? 'Kaydediliyor…' : 'Kaydet' }}
        </button>
      </div>
    </form>
  </div>

  <!-- Tutanak Düzenle / Görüntüle Penceresi -->
  <div
    v-if="seciliEtkinlik"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    @click.self="seciliEtkinlik = null"
  >
    <form class="card w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6 space-y-5" @submit.prevent="tutanagiGuncelle">
      <div class="flex items-start justify-between gap-4">
        <div>
          <div class="text-[11px] font-mono uppercase tracking-wider text-teal-700 font-semibold">Toplantı &amp; Tutanak</div>
          <h2 class="mt-1 font-display text-xl font-bold text-navy">{{ seciliEtkinlik.baslik }}</h2>
          <p class="text-xs text-slate-500 mt-0.5">
            {{ tarih(seciliEtkinlik.baslangic) }}, {{ saat(seciliEtkinlik.baslangic) }}
            <span v-if="seciliEtkinlik.yer"> · {{ seciliEtkinlik.yer }}</span>
          </p>
        </div>
        <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="seciliEtkinlik = null">
          <DuotoneIcon name="close" class="w-4 h-4" />
        </button>
      </div>

      <div class="grid sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label class="block font-semibold text-slate-600">Durum</label>
          <select v-model="tutanakForm.durum" :disabled="!canWrite" class="input mt-1 !py-1.5 !text-xs disabled:bg-slate-100">
            <option value="planlandi">Planlandı</option>
            <option value="yapildi">Yapıldı (Tutanak arşivlendi)</option>
          </select>
        </div>
        <div>
          <label class="block font-semibold text-slate-600">Görünürlük</label>
          <select v-model="tutanakForm.gorunurluk" :disabled="!canWrite" class="input mt-1 !py-1.5 !text-xs disabled:bg-slate-100">
            <option value="ekip_ici">Ekip içi</option>
            <option value="herkese_acik">Herkese açık (Vitrin &amp; İlerleme)</option>
          </select>
        </div>
      </div>

      <!-- Yoklama -->
      <div>
        <label class="block text-xs font-semibold text-slate-600 mb-1.5">
          Yoklama ({{ tutanakForm.katilanlar.length }} katılımcı)
        </label>
        <div class="grid sm:grid-cols-3 gap-1.5 rounded-lg border border-slate-200 p-3 max-h-36 overflow-y-auto text-xs">
          <label v-for="u in clubState.uyeler.filter((x) => x.aktif)" :key="u.id" class="flex items-center gap-2">
            <input v-model="tutanakForm.katilanlar" :disabled="!canWrite" type="checkbox" :value="u.id" class="rounded border-slate-300 text-blue-600" />
            <span class="truncate">{{ u.ad_soyad }}</span>
          </label>
        </div>
      </div>

      <!-- İç notlar -->
      <div>
        <label class="block text-xs font-semibold text-slate-600">İç toplantı notları (yalnızca üyeler görür)</label>
        <textarea v-model="tutanakForm.notlar" :disabled="!canWrite" rows="3" class="input mt-1 disabled:bg-slate-50"></textarea>
      </div>

      <!-- Kararlar -->
      <div>
        <label class="block text-xs font-semibold text-slate-600">Alınan kararlar (her satıra bir karar)</label>
        <textarea v-model="tutanakForm.kararMetni" :disabled="!canWrite" rows="3" class="input mt-1 disabled:bg-slate-50" placeholder="Örn. Ön tasarım raporu taslağı 15 Ocak'a kadar tamamlanacak"></textarea>
        <div v-if="seciliEtkinlik.kararlar?.length" class="mt-2 space-y-1.5">
          <div
            v-for="k in seciliEtkinlik.kararlar"
            :key="k"
            class="flex items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5"
          >
            <span class="text-slate-700 inline-flex items-center gap-1.5">
              <DuotoneIcon name="check-circle" class="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{{ k }}</span>
            </span>
            <button
              v-if="canWrite"
              type="button"
              class="text-blue-700 hover:underline font-semibold shrink-0"
              @click="karardanGorevAc(k)"
            >
              → Jira görevi aç
            </button>
          </div>
        </div>
      </div>

      <!-- Herkese açık özet -->
      <div v-if="tutanakForm.gorunurluk === 'herkese_acik'">
        <label class="block text-xs font-semibold text-emerald-700">Herkese açık özet (tanıtım sitesi İlerleme sayfasında görünür)</label>
        <input v-model="tutanakForm.public_ozet" :disabled="!canWrite" class="input mt-1 disabled:bg-slate-50" placeholder="Örn. Sezon açılış toplantımızı tamamladık." />
      </div>

      <p v-if="tutanakMesaj" class="text-xs font-semibold text-emerald-700">{{ tutanakMesaj }}</p>

      <div class="flex items-center justify-between pt-2 border-t border-slate-200">
        <button
          v-if="canWrite && (isAdmin || seciliEtkinlik.created_by === authState.user?.id)"
          type="button"
          class="text-xs font-semibold text-rose-700 hover:underline"
          @click="etkinlikSil(seciliEtkinlik.id).then(() => (seciliEtkinlik = null))"
        >
          Etkinliği sil
        </button>
        <div class="flex gap-2 ml-auto">
          <button type="button" class="btn-ghost" @click="seciliEtkinlik = null">Kapat</button>
          <button v-if="canWrite" type="submit" class="btn-primary" :disabled="tutanakKaydediliyor">
            {{ tutanakKaydediliyor ? 'Kaydediliyor…' : 'Tutanağı kaydet' }}
          </button>
        </div>
      </div>
    </form>
  </div>
</template>
