<script setup>
import { ref, reactive, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import DuotoneIcon from '../../components/DuotoneIcon.vue'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { kisaTarih, basHarfler } from '../../lib/format.js'

const { state: authState, isAdmin, canWrite } = useAuth()
const {
  state: clubState,
  uyeBul,
  projeBul,
  envanterEkle,
  envanterGuncelle,
  envanterSil,
  butceKaydiEkle,
  butceKaydiSil
} = useClub()

const sekme = ref('envanter') // 'envanter' | 'butce'

// ---- Envanter Durumu ----
const envanterArama = ref('')
const durumFiltre = ref('hepsi')
const kategoriFiltre = ref('hepsi')
const envanterModal = ref(false)
const envanterKaydediliyor = ref(false)
const envanterHata = ref('')

const envanterKategorileri = ['Elektronik', 'Sensör & Haberleşme', 'Güç & Batarya', 'Mekanik & Gövde', 'El Aleti & Ekipman', 'Diğer']
const durumBilgi = {
  atolyede: { ad: 'Atölyede', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  emanette: { ad: 'Zimmetli / Emanette', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  sipariste: { ad: 'Siparişte / Alınacak', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  arizali: { ad: 'Arızalı / Bakımda', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
}

const envanterForm = reactive({
  ad: '',
  kategori: 'Elektronik',
  adet: 1,
  durum: 'atolyede',
  proje: '',
  zimmetli_uye: '',
  konum_not: '',
  birim_fiyat: 0
})

const filtrelenmisEnvanter = computed(() => {
  const q = envanterArama.value.trim().toLowerCase()
  return clubState.envanter.filter((item) => {
    if (durumFiltre.value !== 'hepsi' && item.durum !== durumFiltre.value) return false
    if (kategoriFiltre.value !== 'hepsi' && item.kategori !== kategoriFiltre.value) return false
    if (q) {
      const hedef = `${item.ad} ${item.kategori} ${item.konum_not || ''}`.toLowerCase()
      if (!hedef.includes(q)) return false
    }
    return true
  })
})

const envanterOzet = computed(() => ({
  toplamKalem: clubState.envanter.length,
  atolyede: clubState.envanter.filter((x) => x.durum === 'atolyede').length,
  emanette: clubState.envanter.filter((x) => x.durum === 'emanette').length,
  sipariste: clubState.envanter.filter((x) => x.durum === 'sipariste').length
}))

function envanterModalAc() {
  envanterForm.ad = ''
  envanterForm.kategori = 'Elektronik'
  envanterForm.adet = 1
  envanterForm.durum = 'atolyede'
  envanterForm.proje = ''
  envanterForm.zimmetli_uye = ''
  envanterForm.konum_not = ''
  envanterForm.birim_fiyat = 0
  envanterHata.value = ''
  envanterModal.value = true
}

async function envanterKaydet() {
  if (!envanterForm.ad.trim()) return
  envanterHata.value = ''
  envanterKaydediliyor.value = true
  try {
    await envanterEkle({
      ...envanterForm,
      zimmetli_uye: envanterForm.durum === 'emanette' ? (envanterForm.zimmetli_uye || authState.user?.id) : null
    })
    envanterModal.value = false
  } catch (e) {
    envanterHata.value = e.message
  } finally {
    envanterKaydediliyor.value = false
  }
}

async function hizliZimmetDegistir(item) {
  const uid = authState.user?.id
  if (!uid) return
  if (item.durum === 'emanette' && item.zimmetli_uye === uid) {
    await envanterGuncelle(item.id, { durum: 'atolyede', zimmetli_uye: null })
  } else {
    await envanterGuncelle(item.id, { durum: 'emanette', zimmetli_uye: uid })
  }
}

// ---- Bütçe Durumu ----
const butceFiltre = ref('hepsi') // 'hepsi' | 'gelir' | 'gider'
const butceModal = ref(false)
const butceKaydediliyor = ref(false)
const butceHata = ref('')

const butceKategorileri = ['Sponsorluk', 'Üniversite Desteği', 'Elektronik & Malzeme', 'Mekanik & Üretim', 'Ulaşım & Yarışma', 'Diğer']

const butceForm = reactive({
  tur: 'gider',
  baslik: '',
  kategori: 'Elektronik & Malzeme',
  tutar: '',
  tarih: new Date().toISOString().slice(0, 10),
  proje: '',
  notlar: ''
})

const filtrelenmisButce = computed(() =>
  clubState.butce.filter((b) => butceFiltre.value === 'hepsi' || b.tur === butceFiltre.value)
)

const butceOzet = computed(() => {
  const gelir = clubState.butce.filter((b) => b.tur === 'gelir').reduce((s, b) => s + (Number(b.tutar) || 0), 0)
  const gider = clubState.butce.filter((b) => b.tur === 'gider').reduce((s, b) => s + (Number(b.tutar) || 0), 0)
  return { gelir, gider, bakiye: gelir - gider }
})

function paraFormatla(tutar) {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 2 }).format(Number(tutar) || 0)
}

function butceModalAc(varsayilanTur = 'gider') {
  butceForm.tur = varsayilanTur
  butceForm.baslik = ''
  butceForm.kategori = varsayilanTur === 'gelir' ? 'Sponsorluk' : 'Elektronik & Malzeme'
  butceForm.tutar = ''
  butceForm.tarih = new Date().toISOString().slice(0, 10)
  butceForm.proje = ''
  butceForm.notlar = ''
  butceHata.value = ''
  butceModal.value = true
}

async function butceKaydet() {
  if (!butceForm.baslik.trim() || !butceForm.tutar) return
  butceHata.value = ''
  butceKaydediliyor.value = true
  try {
    await butceKaydiEkle(butceForm)
    butceModal.value = false
  } catch (e) {
    butceHata.value = e.message
  } finally {
    butceKaydediliyor.value = false
  }
}
</script>

<template>
  <PageHeader
    eyebrow="Atölye & Finans"
    title="Envanter ve Bütçe Takibi"
    description="Atölyedeki donanımları, kimde hangi malzemenin emanet olduğunu, sipariş ihtiyaçlarını ve kulüp bütçesini tek ekrandan takip et."
  >
    <template #actions>
      <template v-if="canWrite">
        <button v-if="sekme === 'envanter'" type="button" class="btn-primary" @click="envanterModalAc">
          + Malzeme Ekle
        </button>
        <template v-else>
          <button type="button" class="btn-outline" @click="butceModalAc('gelir')">+ Gelir / Sponsorluk</button>
          <button type="button" class="btn-primary" @click="butceModalAc('gider')">+ Harcama Ekle</button>
        </template>
      </template>
      <span v-else class="px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
        Salt Okunur · Kulüp Üyesi
      </span>
    </template>
  </PageHeader>

  <div class="container-page pb-14 space-y-6">
    <!-- SQL Kurulum Uyarısı (henüz 002_pro_features.sql çalıştırılmadıysa) -->
    <div
      v-if="!clubState.faz2Hazir"
      class="card border-amber-200 bg-amber-50/70 px-5 py-3.5 text-xs text-amber-900 flex items-center gap-2.5"
    >
      <DuotoneIcon name="warning" class="w-4 h-4 shrink-0 text-amber-700" />
      <span>
        Envanter ve bütçe tablolarını aktifleştirmek için
        <code class="font-mono font-semibold">panel/supabase/migrations/002_pro_features.sql</code>
        dosyasını Supabase SQL Editor içinde bir kez çalıştırman yeterli.
      </span>
    </div>

    <!-- Sekme Seçici -->
    <div class="inline-flex rounded-[10px] border border-[#E2E9F3] bg-white p-1 gap-1 shadow-[0_4px_14px_rgba(19,36,91,0.04)]">
      <button
        type="button"
        class="px-4 py-2 rounded-[7px] text-xs font-semibold inline-flex items-center gap-2 transition"
        :class="sekme === 'envanter' ? 'bg-[#13245B] text-white shadow-sm' : 'text-[#4E6188] hover:text-[#13245B] hover:bg-[#EEF2F7]'"
        @click="sekme = 'envanter'"
      >
        <DuotoneIcon name="box" class="w-4 h-4" />
        <span>Atölye Envanteri ({{ clubState.envanter.length }})</span>
      </button>
      <button
        type="button"
        class="px-4 py-2 rounded-[7px] text-xs font-semibold inline-flex items-center gap-2 transition"
        :class="sekme === 'butce' ? 'bg-[#13245B] text-white shadow-sm' : 'text-[#4E6188] hover:text-[#13245B] hover:bg-[#EEF2F7]'"
        @click="sekme = 'butce'"
      >
        <DuotoneIcon name="wallet" class="w-4 h-4" />
        <span>Bütçe &amp; Harcamalar ({{ clubState.butce.length }})</span>
      </button>
    </div>

    <!-- ==================== 1. ATÖLYE ENVANTERİ ==================== -->
    <template v-if="sekme === 'envanter'">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="card p-5">
          <div class="text-xs text-slate-500">Toplam Kayıtlı Kalem</div>
          <div class="mt-1 font-display text-2xl font-bold text-[#13245B]">{{ envanterOzet.toplamKalem }}</div>
        </div>
        <div class="card p-5">
          <div class="text-xs text-slate-500">Atölyede Hazır</div>
          <div class="mt-1 font-display text-2xl font-bold text-emerald-700">{{ envanterOzet.atolyede }}</div>
        </div>
        <div class="card p-5">
          <div class="text-xs text-slate-500">Üyede Emanet (Zimmetli)</div>
          <div class="mt-1 font-display text-2xl font-bold text-[#5A81DB]">{{ envanterOzet.emanette }}</div>
        </div>
        <div class="card p-5">
          <div class="text-xs text-slate-500">Siparişte / Alınacak</div>
          <div class="mt-1 font-display text-2xl font-bold text-amber-700">{{ envanterOzet.sipariste }}</div>
        </div>
      </div>

      <!-- Filtre çubuğu -->
      <div class="card p-3.5 flex flex-wrap items-center gap-2.5 text-xs">
        <input
          v-model="envanterArama"
          class="input !py-1.5 !px-3 !text-xs !w-56"
          placeholder="Malzeme, sensör veya raf ara..."
        />
        <select v-model="durumFiltre" class="input !py-1.5 !px-2.5 !w-auto !text-xs">
          <option value="hepsi">Tüm durumlar</option>
          <option value="atolyede">Atölyede</option>
          <option value="emanette">Zimmetli / Emanette</option>
          <option value="sipariste">Siparişte / Alınacak</option>
          <option value="arizali">Arızalı / Bakımda</option>
        </select>
        <select v-model="kategoriFiltre" class="input !py-1.5 !px-2.5 !w-auto !text-xs">
          <option value="hepsi">Tüm kategoriler</option>
          <option v-for="k in envanterKategorileri" :key="k" :value="k">{{ k }}</option>
        </select>
        <span class="ml-auto font-mono text-slate-400">{{ filtrelenmisEnvanter.length }} kayıt</span>
      </div>

      <div v-if="filtrelenmisEnvanter.length" class="card overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-[#F8FAFE] border-b border-[#E4EAF3] text-xs font-mono uppercase text-slate-500">
            <tr>
              <th class="px-4 py-3">Malzeme / Donanım</th>
              <th class="px-4 py-3">Kategori &amp; Proje</th>
              <th class="px-4 py-3">Adet</th>
              <th class="px-4 py-3">Durum &amp; Zimmet</th>
              <th class="px-4 py-3">Konum / Not</th>
              <th class="px-4 py-3 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="item in filtrelenmisEnvanter" :key="item.id" class="hover:bg-[#F8FAFE] transition">
              <td class="px-4 py-3.5 font-semibold text-[#13245B]">{{ item.ad }}</td>
              <td class="px-4 py-3.5 text-xs">
                <span class="font-medium text-slate-700">{{ item.kategori }}</span>
                <span v-if="item.project_id && projeBul(item.project_id)" class="ml-1.5 px-2 py-0.5 rounded bg-[#EEF2F7] text-[#13245B] font-semibold">
                  {{ projeBul(item.project_id).kod }}
                </span>
              </td>
              <td class="px-4 py-3.5 font-mono text-xs font-semibold text-[#13245B]">{{ item.adet }} ad.</td>
              <td class="px-4 py-3.5">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border" :class="durumBilgi[item.durum]?.cls">
                    {{ durumBilgi[item.durum]?.ad || item.durum }}
                  </span>
                  <span
                    v-if="item.zimmetli_uye && uyeBul(item.zimmetli_uye)"
                    class="inline-flex items-center gap-1 text-xs text-slate-600"
                  >
                    <span class="w-5 h-5 rounded-full bg-[#13245B] text-white text-[9px] font-bold grid place-items-center">
                      {{ basHarfler(uyeBul(item.zimmetli_uye).ad_soyad) }}
                    </span>
                    <span>{{ uyeBul(item.zimmetli_uye).ad_soyad }}</span>
                  </span>
                </div>
              </td>
              <td class="px-4 py-3.5 text-xs text-slate-500 max-w-xs truncate">{{ item.konum_not || '—' }}</td>
              <td class="px-4 py-3.5 text-right">
                <div v-if="canWrite" class="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    class="px-2.5 py-1 rounded-md text-xs font-semibold border border-[#D5DFEE] hover:bg-[#EEF2F7] text-[#13245B] transition"
                    @click="hizliZimmetDegistir(item)"
                  >
                    {{ item.durum === 'emanette' && item.zimmetli_uye === authState.user?.id ? 'Atölyeye bırak' : 'Zimmetime al' }}
                  </button>
                  <button
                    v-if="isAdmin || item.created_by === authState.user?.id"
                    type="button"
                    class="px-2 py-1 rounded-md text-xs font-semibold text-rose-700 hover:bg-rose-50 transition"
                    @click="envanterSil(item.id)"
                  >
                    Sil
                  </button>
                </div>
                <span v-else class="text-xs text-slate-400">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <EmptyState
        v-else
        icon="box"
        title="Envanter kaydı bulunmuyor"
        description="Atölyedeki kartları, pilleri, sensörleri ve sipariş edilecek malzemeleri ekleyerek zimmet takibini başlatabilirsin."
      >
        <button v-if="canWrite" type="button" class="btn-primary" @click="envanterModalAc">+ İlk malzemeyi ekle</button>
      </EmptyState>
    </template>

    <!-- ==================== 2. BÜTÇE & HARCAMALAR ==================== -->
    <template v-else>
      <div class="grid sm:grid-cols-3 gap-4">
        <div class="card p-5">
          <div class="text-xs text-slate-500">Toplam Gelir &amp; Sponsorluk</div>
          <div class="mt-1 font-display text-2xl font-bold text-emerald-700">{{ paraFormatla(butceOzet.gelir) }}</div>
        </div>
        <div class="card p-5">
          <div class="text-xs text-slate-500">Toplam Harcama</div>
          <div class="mt-1 font-display text-2xl font-bold text-rose-700">{{ paraFormatla(butceOzet.gider) }}</div>
        </div>
        <div class="card p-5">
          <div class="text-xs text-slate-500">Güncel Kasa / Bakiye</div>
          <div
            class="mt-1 font-display text-2xl font-bold"
            :class="butceOzet.bakiye >= 0 ? 'text-[#13245B]' : 'text-rose-700'"
          >
            {{ paraFormatla(butceOzet.bakiye) }}
          </div>
        </div>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          v-for="f in [{ id: 'hepsi', ad: 'Tüm hareketler' }, { id: 'gelir', ad: 'Gelirler' }, { id: 'gider', ad: 'Harcamalar' }]"
          :key="f.id"
          type="button"
          class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition"
          :class="butceFiltre === f.id ? 'bg-[#13245B] text-white border-[#13245B]' : 'bg-white text-slate-600 border-[#D5DFEE] hover:bg-[#F3F6FC]'"
          @click="butceFiltre = f.id"
        >
          {{ f.ad }}
        </button>
      </div>

      <div v-if="filtrelenmisButce.length" class="card overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-[#F8FAFE] border-b border-[#E4EAF3] text-xs font-mono uppercase text-slate-500">
            <tr>
              <th class="px-4 py-3">Tarih</th>
              <th class="px-4 py-3">Açıklama</th>
              <th class="px-4 py-3">Kategori &amp; Proje</th>
              <th class="px-4 py-3">Ekleyen</th>
              <th class="px-4 py-3 text-right">Tutar</th>
              <th class="px-4 py-3 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="b in filtrelenmisButce" :key="b.id" class="hover:bg-[#F8FAFE] transition">
              <td class="px-4 py-3.5 font-mono text-xs text-slate-500">{{ kisaTarih(b.tarih) }}</td>
              <td class="px-4 py-3.5">
                <div class="font-semibold text-[#13245B]">{{ b.baslik }}</div>
                <div v-if="b.notlar" class="text-xs text-slate-400 mt-0.5">{{ b.notlar }}</div>
              </td>
              <td class="px-4 py-3.5 text-xs">
                <span class="text-slate-700">{{ b.kategori }}</span>
                <span v-if="b.project_id && projeBul(b.project_id)" class="ml-1.5 px-2 py-0.5 rounded bg-[#EEF2F7] text-[#13245B] font-semibold">
                  {{ projeBul(b.project_id).kod }}
                </span>
              </td>
              <td class="px-4 py-3.5 text-xs text-slate-500">
                {{ uyeBul(b.created_by)?.ad_soyad || 'Üye' }}
              </td>
              <td
                class="px-4 py-3.5 text-right font-mono font-bold text-sm"
                :class="b.tur === 'gelir' ? 'text-emerald-700' : 'text-rose-700'"
              >
                {{ b.tur === 'gelir' ? '+' : '-' }}{{ paraFormatla(b.tutar) }}
              </td>
              <td class="px-4 py-3.5 text-right">
                <button
                  v-if="canWrite && (isAdmin || b.created_by === authState.user?.id)"
                  type="button"
                  class="px-2 py-1 rounded-md text-xs font-semibold text-rose-700 hover:bg-rose-50 transition"
                  @click="butceKaydiSil(b.id)"
                >
                  Sil
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <EmptyState
        v-else
        icon="wallet"
        title="Bütçe hareketi yok"
        description="Sponsorluk gelirlerini ve parça/malzeme harcamalarını kaydederek proje maliyetlerini şeffafça takip edebilirsin."
      />
    </template>
  </div>

  <!-- Malzeme Ekle Modalı -->
  <div
    v-if="envanterModal"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    @click.self="envanterModal = false"
  >
    <form class="card w-full max-w-lg p-6 space-y-4" @submit.prevent="envanterKaydet">
      <div class="flex items-start justify-between">
        <div>
          <h3 class="font-display text-lg font-bold text-[#13245B]">Envantere Malzeme Ekle</h3>
          <p class="text-xs text-slate-500 mt-0.5">Atölyedeki donanım, yedek parça veya alınacak malzeme kaydı.</p>
        </div>
        <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="envanterModal = false">
          <DuotoneIcon name="close" class="w-4 h-4" />
        </button>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Malzeme / Donanım adı</label>
        <input v-model="envanterForm.ad" class="input mt-1" placeholder="Örn. Pixhawk 6C Uçuş Kontrolcü" required />
      </div>

      <div class="grid sm:grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600">Kategori</label>
          <select v-model="envanterForm.kategori" class="input mt-1">
            <option v-for="k in envanterKategorileri" :key="k" :value="k">{{ k }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600">Adet</label>
          <input v-model="envanterForm.adet" type="number" min="0" class="input mt-1" required />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600">Durum</label>
          <select v-model="envanterForm.durum" class="input mt-1">
            <option value="atolyede">Atölyede</option>
            <option value="emanette">Üyede Emanet</option>
            <option value="sipariste">Siparişte / Alınacak</option>
            <option value="arizali">Arızalı</option>
          </select>
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600">Bağlı Proje</label>
          <select v-model="envanterForm.proje" class="input mt-1">
            <option value="">Genel Atölye</option>
            <option v-for="p in clubState.projeler" :key="p.id" :value="p.id">{{ p.ad }} ({{ p.kod }})</option>
          </select>
        </div>
        <div v-if="envanterForm.durum === 'emanette'">
          <label class="block text-xs font-semibold text-slate-600">Zimmetli Üye</label>
          <select v-model="envanterForm.zimmetli_uye" class="input mt-1">
            <option value="">Kendim ({{ authState.user?.ad_soyad }})</option>
            <option v-for="u in clubState.uyeler.filter((x) => x.aktif)" :key="u.id" :value="u.id">{{ u.ad_soyad }}</option>
          </select>
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Raf / Kutu konumu veya tedarik linki</label>
        <input v-model="envanterForm.konum_not" class="input mt-1" placeholder="Örn. Dolap-2 Elektronik Kutusu / Direnc.net linki" />
      </div>

      <p v-if="envanterHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">{{ envanterHata }}</p>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="btn-ghost" @click="envanterModal = false">İptal</button>
        <button type="submit" class="btn-primary" :disabled="envanterKaydediliyor">
          {{ envanterKaydediliyor ? 'Kaydediliyor…' : 'Kaydet' }}
        </button>
      </div>
    </form>
  </div>

  <!-- Bütçe Gelir / Harcama Modalı -->
  <div
    v-if="butceModal"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    @click.self="butceModal = false"
  >
    <form class="card w-full max-w-md p-6 space-y-4" @submit.prevent="butceKaydet">
      <div class="flex items-start justify-between">
        <h3 class="font-display text-lg font-bold text-[#13245B]">
          {{ butceForm.tur === 'gelir' ? 'Gelir / Sponsorluk Kaydı' : 'Harcama Kaydı Ekle' }}
        </h3>
        <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="butceModal = false">
          <DuotoneIcon name="close" class="w-4 h-4" />
        </button>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600">İşlem türü</label>
          <select v-model="butceForm.tur" class="input mt-1">
            <option value="gider">Harcama (Gider)</option>
            <option value="gelir">Gelir / Sponsorluk</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600">Tarih</label>
          <input v-model="butceForm.tarih" type="date" class="input mt-1" required />
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Başlık / Kalem</label>
        <input v-model="butceForm.baslik" class="input mt-1" placeholder="Örn. Karbon fiber boru ve epoksi alımı" required />
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600">Tutar (₺)</label>
          <input v-model="butceForm.tutar" type="number" step="0.01" min="0" class="input mt-1 font-mono" placeholder="0.00" required />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600">Kategori</label>
          <select v-model="butceForm.kategori" class="input mt-1">
            <option v-for="k in butceKategorileri" :key="k" :value="k">{{ k }}</option>
          </select>
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Proje (isteğe bağlı)</label>
        <select v-model="butceForm.proje" class="input mt-1">
          <option value="">Genel Kulüp Bütçesi</option>
          <option v-for="p in clubState.projeler" :key="p.id" :value="p.id">{{ p.ad }} ({{ p.kod }})</option>
        </select>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Not / Fatura bilgisi</label>
        <input v-model="butceForm.notlar" class="input mt-1" placeholder="Firma adı veya açıklama..." />
      </div>

      <p v-if="butceHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">{{ butceHata }}</p>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="btn-ghost" @click="butceModal = false">İptal</button>
        <button type="submit" class="btn-primary" :disabled="butceKaydediliyor">
          {{ butceKaydediliyor ? 'Kaydediliyor…' : 'Kaydet' }}
        </button>
      </div>
    </form>
  </div>
</template>
