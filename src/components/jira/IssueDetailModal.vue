<script setup>
import { ref, computed, watch } from 'vue'
import DuotoneIcon from '../DuotoneIcon.vue'
import { useJira } from '../../stores/jira.js'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { kisaTarih, saat, renk, basHarfler } from '../../lib/format.js'
import { whatsappAc, gorevWhatsappMetni } from '../../lib/whatsapp.js'

const { state: clubState, uyeBul, projeBul } = useClub()
const projeler = computed(() => clubState.projeler)
const uyeler = computed(() => clubState.uyeler)

const props = defineProps({
  gorevId: { type: String, default: null },
  initialTab: { type: String, default: 'genel' },
  initialSubtaskId: { type: String, default: null }
})
const emit = defineEmits(['close'])

const {
  state,
  gorevTurleri,
  gorevOncelikleri,
  gorevBul,
  epicBul,
  geciktiMi,
  gorevGuncelle,
  gorevSil,
  altGorevEkle,
  altGorevSorumlularGuncelle,
  altGorevKisiTamamDegistir,
  altGorevDegistir,
  altGorevSil,
  yorumEkle,
  yorumSil,
  gorevDosyaIndirmeLinki
} = useJira()

const { state: authState, isAdmin, canWrite } = useAuth()

const gorev = computed(() => (props.gorevId ? gorevBul(props.gorevId) : null))
const aktifUyeler = computed(() => uyeler.value.filter((u) => u.aktif))

// ---- Sekmeler: 'genel' | 'paylasimlar' | 'dosyalar' ----
const aktifSekme = ref('genel')

// ---- Alt görevler ----
const yeniAltGorev = ref('')
const yeniAltSorumlular = ref([])
const altGorevHata = ref('')
const altGorevEkleniyor = ref(false)
const altGorevInputRef = ref(null)
const mentionSeciliIndeks = ref(0)

// ---- Paylaşımlar (Yorum + Dosya + Link + Filtre) ----
const yeniYorum = ref('')
const yeniYorumAltGorevId = ref('')
const yeniYorumLink = ref('')
const yeniYorumDosyalar = ref([])
const yorumDosyaInputRef = ref(null)
const yorumGonderiliyor = ref(false)
const yorumHata = ref('')

const filtreAltGorev = ref('hepsi') // 'hepsi' | 'genel' | <subtaskId>
const filtreKisi = ref('hepsi') // 'hepsi' | <userId>

const yeniEtiket = ref('')
const silOnay = ref(false)

function benimAltGorevimBul() {
  const uid = authState.user?.id
  if (!uid || !gorev.value) return ''
  const bulunan = (gorev.value.alt_gorevler || []).find((sg) => (sg.sorumlular || []).includes(uid))
  return bulunan?.id || ''
}

watch(
  () => [props.gorevId, props.initialTab, props.initialSubtaskId],
  ([gid, tab, stId]) => {
    if (!gid) return
    aktifSekme.value = ['genel', 'paylasimlar', 'dosyalar'].includes(tab) ? tab : 'genel'
    filtreAltGorev.value = stId || 'hepsi'
    filtreKisi.value = 'hepsi'
    yeniYorumAltGorevId.value = stId || benimAltGorevimBul()
    altGorevHata.value = ''
    yorumHata.value = ''
    silOnay.value = false
  },
  { immediate: true }
)

function altGorevBul(id) {
  if (!id || !gorev.value) return null
  return (gorev.value.alt_gorevler || []).find((x) => x.id === id) || null
}

function boyutFormatla(bytes) {
  const n = Number(bytes) || 0
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

const filtrelenmisYorumlar = computed(() => {
  const liste = [...(gorev.value?.yorumlar || [])].reverse()
  return liste.filter((y) => {
    if (filtreAltGorev.value === 'genel' && y.subtask_id) return false
    if (filtreAltGorev.value !== 'hepsi' && filtreAltGorev.value !== 'genel' && y.subtask_id !== filtreAltGorev.value) {
      return false
    }
    if (filtreKisi.value !== 'hepsi' && y.yazar !== filtreKisi.value) return false
    return true
  })
})

const tumEkler = computed(() => {
  const liste = []
  for (const y of gorev.value?.yorumlar || []) {
    const sg = altGorevBul(y.subtask_id)
    for (const f of y.dosyalar || []) {
      liste.push({
        id: `${y.id}:${f.storage_path}`,
        tur: 'dosya',
        ad: f.dosya_adi,
        boyut: f.boyut_bytes,
        storage_path: f.storage_path,
        yazar: y.yazar,
        yazar_ad: y.yazar_ad,
        tarih: y.tarih,
        altGorevBaslik: sg?.baslik || ''
      })
    }
    if (y.harici_link) {
      liste.push({
        id: `${y.id}:link`,
        tur: 'link',
        ad: y.harici_link,
        url: y.harici_link,
        yazar: y.yazar,
        yazar_ad: y.yazar_ad,
        tarih: y.tarih,
        altGorevBaslik: sg?.baslik || ''
      })
    }
  }
  return liste.reverse()
})

const seciliAltGorevdeTeslimBekliyorMu = computed(() => {
  const uid = authState.user?.id
  if (!uid || !yeniYorumAltGorevId.value) return false
  const sg = altGorevBul(yeniYorumAltGorevId.value)
  if (!sg) return false
  return (sg.sorumlular || []).includes(uid) && !(sg.tamamlayanlar || []).includes(uid)
})

function paylasimSekmesineGit({ subtaskId = null, kisiId = null } = {}) {
  aktifSekme.value = 'paylasimlar'
  filtreAltGorev.value = subtaskId || 'hepsi'
  filtreKisi.value = kisiId || 'hepsi'
  if (subtaskId) yeniYorumAltGorevId.value = subtaskId
}

function yorumDosyaSecildi(e) {
  const secilen = Array.from(e.target.files || [])
  if (secilen.length) {
    yeniYorumDosyalar.value = [...yeniYorumDosyalar.value, ...secilen]
  }
  if (yorumDosyaInputRef.value) yorumDosyaInputRef.value.value = ''
}

function yorumDosyaKaldir(idx) {
  yeniYorumDosyalar.value = yeniYorumDosyalar.value.filter((_, i) => i !== idx)
}

async function dosyaIndir(storagePath) {
  try {
    const url = await gorevDosyaIndirmeLinki(storagePath)
    window.open(url, '_blank', 'noopener,noreferrer')
  } catch (err) {
    yorumHata.value = err instanceof Error ? err.message : 'Dosya açılamadı.'
  }
}

function kisiTamamToggle(sg, uid) {
  if (!gorev.value || !canWrite.value) return
  if (uid !== authState.user?.id && !isAdmin.value) return
  altGorevHata.value = ''
  altGorevKisiTamamDegistir(gorev.value.id, sg.id, uid).catch((err) => {
    altGorevHata.value = err instanceof Error ? err.message : 'Teslim durumu güncellenemedi.'
  })
}

async function altGorevTamamToggle(altId) {
  if (!gorev.value) return
  altGorevHata.value = ''
  try {
    await altGorevDegistir(gorev.value.id, altId)
  } catch (err) {
    altGorevHata.value = err instanceof Error ? err.message : 'Alt görev güncellenemedi.'
  }
}

async function altGorevKaldirGuvenli(altId) {
  if (!gorev.value) return
  altGorevHata.value = ''
  try {
    await altGorevSil(gorev.value.id, altId)
  } catch (err) {
    altGorevHata.value = err instanceof Error ? err.message : 'Alt görev silinemedi.'
  }
}

const kalanYeniAltUyeler = computed(() =>
  aktifUyeler.value.filter((u) => !yeniAltSorumlular.value.includes(u.id))
)

const mentionEslesme = computed(() => {
  const metin = yeniAltGorev.value || ''
  const eslesme = metin.match(/(?:^|\s)@([^\s@]*)$/)
  if (!eslesme) return null
  return {
    sorgu: (eslesme[1] || '').toLocaleLowerCase('tr-TR'),
    ham: eslesme[0]
  }
})

const mentionOnerileri = computed(() => {
  if (!mentionEslesme.value) return []
  const q = mentionEslesme.value.sorgu
  return kalanYeniAltUyeler.value
    .filter((u) => {
      if (!q) return true
      const ad = (u.ad_soyad || '').toLocaleLowerCase('tr-TR')
      const kad = (u.kullanici_adi || '').toLocaleLowerCase('tr-TR')
      return ad.includes(q) || kad.includes(q)
    })
    .slice(0, 6)
})

function yeniAltSorumluEkle(uyeId) {
  if (!uyeId || yeniAltSorumlular.value.includes(uyeId)) return
  yeniAltSorumlular.value = [...yeniAltSorumlular.value, uyeId]
}

function yeniAltSorumluKaldir(uyeId) {
  yeniAltSorumlular.value = yeniAltSorumlular.value.filter((id) => id !== uyeId)
}

function mentionSec(uye) {
  yeniAltSorumluEkle(uye.id)
  yeniAltGorev.value = yeniAltGorev.value.replace(/(?:^|\s)@[^\s@]*$/, (m) => (m.startsWith(' ') ? ' ' : ''))
  mentionSeciliIndeks.value = 0
  altGorevInputRef.value?.focus()
}

function altGorevTus(e) {
  const liste = mentionOnerileri.value
  if (!liste.length) return
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    mentionSeciliIndeks.value = (mentionSeciliIndeks.value + 1) % liste.length
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    mentionSeciliIndeks.value = (mentionSeciliIndeks.value - 1 + liste.length) % liste.length
  } else if (e.key === 'Tab' || e.key === 'Enter') {
    e.preventDefault()
    const secilen = liste[mentionSeciliIndeks.value] || liste[0]
    if (secilen) mentionSec(secilen)
  } else if (e.key === 'Escape') {
    e.stopPropagation()
    yeniAltGorev.value = yeniAltGorev.value.replace(/(?:^|\s)@[^\s@]*$/, '')
    mentionSeciliIndeks.value = 0
  }
}

const uygunSprintler = computed(() => {
  if (!gorev.value) return []
  return state.sprintler.filter((s) => !gorev.value.proje || s.proje === gorev.value.proje)
})

const uygunEpicler = computed(() => {
  if (!gorev.value) return []
  return state.epicler.filter((e) => !gorev.value.proje || e.proje === gorev.value.proje)
})

const altGorevIlerleme = computed(() => {
  const liste = gorev.value?.alt_gorevler || []
  if (!liste.length) return 0
  const tamam = liste.filter((x) => x.tamam).length
  return Math.round((tamam / liste.length) * 100)
})

function altGorevKalanUyeler(sg) {
  const mevcut = Array.isArray(sg.sorumlular) ? sg.sorumlular : []
  return aktifUyeler.value.filter((u) => !mevcut.includes(u.id))
}

async function altEkle() {
  if (!gorev.value || !yeniAltGorev.value.trim() || altGorevEkleniyor.value) return
  altGorevHata.value = ''
  altGorevEkleniyor.value = true
  try {
    await altGorevEkle(gorev.value.id, yeniAltGorev.value, yeniAltSorumlular.value)
    yeniAltGorev.value = ''
    yeniAltSorumlular.value = []
    mentionSeciliIndeks.value = 0
  } catch (err) {
    altGorevHata.value = err instanceof Error ? err.message : 'Alt görev eklenemedi.'
  } finally {
    altGorevEkleniyor.value = false
  }
}

async function altSorumluEkle(sg, uyeId) {
  if (!gorev.value || !uyeId) return
  altGorevHata.value = ''
  const mevcut = Array.isArray(sg.sorumlular) ? sg.sorumlular : []
  if (mevcut.includes(uyeId)) return
  try {
    await altGorevSorumlularGuncelle(gorev.value.id, sg.id, [...mevcut, uyeId])
  } catch (err) {
    altGorevHata.value = err instanceof Error ? err.message : 'Alt görev sorumlusu güncellenemedi.'
  }
}

async function altSorumluKaldir(sg, uyeId) {
  if (!gorev.value) return
  altGorevHata.value = ''
  const mevcut = Array.isArray(sg.sorumlular) ? sg.sorumlular : []
  try {
    await altGorevSorumlularGuncelle(
      gorev.value.id,
      sg.id,
      mevcut.filter((id) => id !== uyeId)
    )
  } catch (err) {
    altGorevHata.value = err instanceof Error ? err.message : 'Alt görev sorumlusu güncellenemedi.'
  }
}

async function yorumGonder() {
  if (!gorev.value || yorumGonderiliyor.value) return
  if (!yeniYorum.value.trim() && !yeniYorumLink.value.trim() && !yeniYorumDosyalar.value.length) return
  yorumHata.value = ''
  yorumGonderiliyor.value = true
  try {
    await yorumEkle(gorev.value.id, {
      metin: yeniYorum.value,
      subtask_id: yeniYorumAltGorevId.value || null,
      harici_link: yeniYorumLink.value,
      dosyalar: yeniYorumDosyalar.value
    })
    yeniYorum.value = ''
    yeniYorumLink.value = ''
    yeniYorumDosyalar.value = []
  } catch (err) {
    yorumHata.value = err instanceof Error ? err.message : 'Paylaşım gönderilemedi.'
  } finally {
    yorumGonderiliyor.value = false
  }
}

async function yorumKaldir(yorumId) {
  if (!gorev.value) return
  yorumHata.value = ''
  try {
    await yorumSil(gorev.value.id, yorumId)
  } catch (err) {
    yorumHata.value = err instanceof Error ? err.message : 'Paylaşım silinemedi.'
  }
}

function etiketEkle() {
  const et = yeniEtiket.value.trim()
  if (!gorev.value || !et) return
  if (!gorev.value.etiketler.includes(et)) {
    gorevGuncelle(gorev.value.id, { etiketler: [...gorev.value.etiketler, et] })
  }
  yeniEtiket.value = ''
}

function etiketSil(et) {
  if (!gorev.value) return
  gorevGuncelle(gorev.value.id, {
    etiketler: gorev.value.etiketler.filter((x) => x !== et)
  })
}

function banaAta() {
  if (!gorev.value || !authState.user?.id) return
  gorevGuncelle(gorev.value.id, { sorumlu: authState.user.id })
}

function silVeKapat() {
  if (!gorev.value) return
  gorevSil(gorev.value.id)
  silOnay.value = false
  emit('close')
}

function whatsappPaylas() {
  if (!gorev.value) return
  const metin = gorevWhatsappMetni(gorev.value, {
    projeAd: gorev.value.proje ? projeBul(gorev.value.proje)?.ad : 'Genel / Kulüp',
    sorumluAd: gorev.value.sorumlu ? uyeBul(gorev.value.sorumlu)?.ad_soyad : '',
    uyeBul,
    tarihStr: gorev.value.son_tarih ? kisaTarih(gorev.value.son_tarih) : ''
  })
  whatsappAc(metin)
}
</script>

<template>
  <div
    v-if="gorev"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-3 sm:p-6"
    role="dialog"
    aria-modal="true"
    @click.self="emit('close')"
    @keydown.esc="emit('close')"
  >
    <div class="card w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
      <!-- Üst çubuk -->
      <div class="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2.5 py-1 rounded-md bg-navy text-white font-mono text-xs font-semibold">
            {{ gorev.kod }}
          </span>
          <span class="text-xs text-slate-500">
            {{ gorev.proje ? projeBul(gorev.proje)?.ad : 'Genel / Kulüp' }}
          </span>
          <span
            v-if="gorev.epic && epicBul(gorev.epic)"
            class="px-2 py-0.5 rounded-full text-[11px] font-semibold border"
            :class="[renk(epicBul(gorev.epic).renk).bg, renk(epicBul(gorev.epic).renk).text, renk(epicBul(gorev.epic).renk).border]"
          >
            {{ epicBul(gorev.epic).kod }} · {{ epicBul(gorev.epic).baslik }}
          </span>
          <span
            v-if="geciktiMi(gorev)"
            class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-700 inline-flex items-center gap-1"
          >
            <DuotoneIcon name="warning" class="w-3.5 h-3.5" />
            <span>Gecikti</span>
          </span>
        </div>

        <div class="flex items-center gap-2">
          <button
            v-if="canWrite"
            type="button"
            class="px-2.5 py-1 rounded-md text-xs font-semibold text-emerald-700 hover:bg-emerald-50 border border-emerald-200/80 bg-white inline-flex items-center gap-1.5 transition"
            title="Bu görevi WhatsApp grubunda paylaş"
            @click="whatsappPaylas"
          >
            <DuotoneIcon name="whatsapp" class="w-3.5 h-3.5" />
            <span class="hidden sm:inline">WhatsApp</span>
          </button>
          <template v-if="isAdmin">
            <button
              v-if="!silOnay"
              type="button"
              class="px-2.5 py-1 rounded-md text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition"
              @click="silOnay = true"
            >
              Görevi sil
            </button>
            <div v-else class="flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-md px-2 py-1">
              <span class="text-[11px] font-semibold text-rose-800">Silinsin mi?</span>
              <button type="button" class="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-semibold" @click="silVeKapat">Evet</button>
              <button type="button" class="px-1.5 py-0.5 text-[11px] text-slate-600" @click="silOnay = false">Vazgeç</button>
            </div>
          </template>
          <button
            type="button"
            class="w-8 h-8 rounded-md hover:bg-slate-200/70 text-slate-500 grid place-items-center"
            aria-label="Kapat"
            @click="emit('close')"
          >
            <DuotoneIcon name="close" class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Gövde: 2 sütun -->
      <div class="flex-1 overflow-y-auto grid lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <!-- Sol ana içerik -->
        <div class="lg:col-span-8 p-5 sm:p-6 space-y-5">
          <div>
            <label class="text-[11px] font-mono uppercase tracking-wider text-slate-400">Başlık</label>
              <textarea
                :value="gorev.baslik"
                rows="3"
                :disabled="!canWrite"
                class="mt-1 w-full font-display text-lg sm:text-xl font-bold text-navy bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-500 focus:bg-white rounded-lg px-2.5 py-1.5 -mx-2.5 focus:outline-none transition resize-none leading-snug disabled:hover:border-transparent"
                @change="canWrite && gorevGuncelle(gorev.id, { baslik: $event.target.value })"
              ></textarea>
          </div>

          <!-- 3 Sekme Çubuğu -->
          <div class="border-b border-slate-200 flex items-center gap-1 -mx-1 px-1 overflow-x-auto">
            <button
              type="button"
              class="px-3 py-2 text-xs font-semibold border-b-2 transition whitespace-nowrap inline-flex items-center gap-1.5"
              :class="
                aktifSekme === 'genel'
                  ? 'border-[#13245B] text-[#13245B]'
                  : 'border-transparent text-slate-500 hover:text-navy'
              "
              @click="aktifSekme = 'genel'"
            >
              <DuotoneIcon name="task" class="w-3.5 h-3.5" />
              <span>Genel & Alt Görevler</span>
              <span class="px-1.5 py-0.2 rounded-full bg-slate-100 text-[10px] font-mono text-slate-600">
                {{ gorev.alt_gorevler.length }}
              </span>
            </button>

            <button
              type="button"
              class="px-3 py-2 text-xs font-semibold border-b-2 transition whitespace-nowrap inline-flex items-center gap-1.5"
              :class="
                aktifSekme === 'paylasimlar'
                  ? 'border-[#13245B] text-[#13245B]'
                  : 'border-transparent text-slate-500 hover:text-navy'
              "
              @click="aktifSekme = 'paylasimlar'"
            >
              <DuotoneIcon name="activity" class="w-3.5 h-3.5" />
              <span>Paylaşımlar</span>
              <span class="px-1.5 py-0.2 rounded-full bg-slate-100 text-[10px] font-mono text-slate-600">
                {{ gorev.yorumlar.length }}
              </span>
            </button>

            <button
              type="button"
              class="px-3 py-2 text-xs font-semibold border-b-2 transition whitespace-nowrap inline-flex items-center gap-1.5"
              :class="
                aktifSekme === 'dosyalar'
                  ? 'border-[#13245B] text-[#13245B]'
                  : 'border-transparent text-slate-500 hover:text-navy'
              "
              @click="aktifSekme = 'dosyalar'"
            >
              <DuotoneIcon name="doc" class="w-3.5 h-3.5" />
              <span>Dosyalar & Linkler</span>
              <span class="px-1.5 py-0.2 rounded-full bg-slate-100 text-[10px] font-mono text-slate-600">
                {{ tumEkler.length }}
              </span>
            </button>
          </div>

          <!-- SEKME 1: GENEL & ALT GÖREVLER -->
          <div v-if="aktifSekme === 'genel'" class="space-y-6">
            <div>
              <label class="text-xs font-semibold text-slate-600">Açıklama</label>
              <textarea
                :value="gorev.aciklama"
                rows="3"
                :disabled="!canWrite"
                placeholder="Teknik detaylar, kabul kriterleri veya bağlantılar..."
                class="input mt-1.5 disabled:bg-slate-50"
                @change="canWrite && gorevGuncelle(gorev.id, { aciklama: $event.target.value })"
              ></textarea>
            </div>

            <!-- Alt görevler -->
            <div>
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-semibold text-slate-600">
                  Alt Görevler ({{ gorev.alt_gorevler.filter((x) => x.tamam).length }}/{{ gorev.alt_gorevler.length }})
                </span>
                <span v-if="gorev.alt_gorevler.length" class="text-xs font-mono text-slate-500">%{{ altGorevIlerleme }}</span>
              </div>

              <div v-if="gorev.alt_gorevler.length" class="h-1.5 rounded-full bg-slate-100 overflow-hidden mb-3">
                <div class="h-full bg-emerald-500 transition-all" :style="{ width: altGorevIlerleme + '%' }"></div>
              </div>

              <div class="space-y-2">
                <div
                  v-for="sg in gorev.alt_gorevler"
                  :key="sg.id"
                  class="px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                >
                  <div class="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      :checked="sg.tamam"
                      :disabled="!canWrite"
                      class="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
                      @change="altGorevTamamToggle(sg.id)"
                    />
                    <div class="flex-1 min-w-0">
                      <span class="text-sm font-medium break-words" :class="sg.tamam ? 'line-through text-slate-400' : 'text-navy'">
                        {{ sg.baslik }}
                      </span>
                    </div>

                    <div class="flex items-center gap-1.5 shrink-0">
                      <span
                        v-if="(sg.sorumlular || []).length"
                        class="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border"
                        :class="
                          (sg.tamamlayanlar || []).filter((id) => (sg.sorumlular || []).includes(id)).length >= (sg.sorumlular || []).length
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-white text-slate-600 border-slate-200'
                        "
                      >
                        {{ (sg.tamamlayanlar || []).filter((id) => (sg.sorumlular || []).includes(id)).length }}/{{ (sg.sorumlular || []).length }} teslim
                      </span>
                      <button
                        v-if="canWrite"
                        type="button"
                        class="px-2 py-0.5 rounded-md text-[11px] font-semibold text-blue-700 hover:bg-blue-50 transition"
                        @click="paylasimSekmesineGit({ subtaskId: sg.id })"
                      >
                        Çalışma ekle
                      </button>
                      <button
                        v-if="canWrite"
                        type="button"
                        class="text-slate-400 hover:text-rose-600 p-0.5 rounded shrink-0"
                        title="Alt görevi kaldır"
                        @click="altGorevKaldirGuvenli(sg.id)"
                      >
                        <DuotoneIcon name="close" class="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <!-- Kişi bazlı teslim durumu rozetleri + yeni kişi ekleme -->
                  <div class="pl-6 flex flex-wrap items-center gap-1.5">
                    <span
                      v-for="uid in sg.sorumlular || []"
                      :key="uid"
                      class="inline-flex items-center gap-1 pl-1 pr-1.5 py-0.5 rounded-full border text-[11px] font-medium transition"
                      :class="
                        (sg.tamamlayanlar || []).includes(uid)
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-white border-slate-200 text-slate-700'
                      "
                    >
                      <button
                        type="button"
                        class="w-4 h-4 rounded-full text-[9px] font-bold grid place-items-center shrink-0 transition"
                        :class="
                          (sg.tamamlayanlar || []).includes(uid)
                            ? 'bg-emerald-600 text-white'
                            : uid === authState.user?.id || isAdmin
                              ? 'bg-navy text-white hover:bg-emerald-600 cursor-pointer'
                              : 'bg-navy text-white cursor-default'
                        "
                        :title="
                          (sg.tamamlayanlar || []).includes(uid)
                            ? 'Teslim etti (değiştirmek için tıkla)'
                            : uid === authState.user?.id || isAdmin
                              ? 'Teslim edildi olarak işaretle'
                              : 'Teslim bekleniyor'
                        "
                        @click="kisiTamamToggle(sg, uid)"
                      >
                        <DuotoneIcon v-if="(sg.tamamlayanlar || []).includes(uid)" name="check" class="w-2.5 h-2.5" />
                        <span v-else>{{ basHarfler(uyeBul(uid)?.ad_soyad || 'Ü') }}</span>
                      </button>
                      <button
                        type="button"
                        class="hover:underline"
                        title="Bu üyenin paylaşımlarını gör"
                        @click="paylasimSekmesineGit({ subtaskId: sg.id, kisiId: uid })"
                      >
                        @{{ uyeBul(uid)?.ad_soyad || 'Üye' }}
                      </button>
                      <button
                        v-if="canWrite"
                        type="button"
                        class="text-slate-400 hover:text-rose-600 transition ml-0.5"
                        title="Kişiyi kaldır"
                        @click="altSorumluKaldir(sg, uid)"
                      >
                        ×
                      </button>
                    </span>

                    <select
                      v-if="canWrite && altGorevKalanUyeler(sg).length"
                      value=""
                      class="text-[11px] font-medium rounded-full px-2 py-0.5 border border-dashed border-slate-300 bg-white text-slate-500 hover:border-blue-400 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer transition"
                      aria-label="Alt göreve kişi ekle"
                      @change="altSorumluEkle(sg, $event.target.value); $event.target.value = ''"
                    >
                      <option value="">+ Kişi etiketle</option>
                      <option v-for="u in altGorevKalanUyeler(sg)" :key="u.id" :value="u.id">
                        @{{ u.ad_soyad }}
                      </option>
                    </select>
                  </div>
                </div>
              </div>

              <form v-if="canWrite" class="mt-2.5 space-y-2" @submit.prevent="altEkle">
                <div class="relative flex flex-col sm:flex-row gap-2">
                  <div class="relative flex-1">
                    <input
                      ref="altGorevInputRef"
                      v-model="yeniAltGorev"
                      class="input !py-1.5 w-full"
                      placeholder="+ Alt görev ekle... (@kişi yazarak birden fazla kişi etiketle)"
                      @keydown="altGorevTus"
                    />

                    <!-- @etiketleme öneri listesi -->
                    <div
                      v-if="mentionOnerileri.length"
                      class="absolute left-0 right-0 bottom-full mb-1.5 z-20 rounded-xl border border-slate-200 bg-white shadow-lg py-1 overflow-hidden"
                    >
                      <div class="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-100">
                        Kişi etiketle (Enter / Tıkla)
                      </div>
                      <button
                        v-for="(u, idx) in mentionOnerileri"
                        :key="u.id"
                        type="button"
                        class="w-full px-2.5 py-1.5 text-left flex items-center gap-2 text-xs transition"
                        :class="idx === mentionSeciliIndeks ? 'bg-blue-50 text-navy' : 'text-slate-700 hover:bg-slate-50'"
                        @mousedown.prevent="mentionSec(u)"
                      >
                        <span class="w-5 h-5 rounded-full bg-navy text-white text-[9px] font-bold grid place-items-center shrink-0">
                          {{ basHarfler(u.ad_soyad) }}
                        </span>
                        <span class="font-medium truncate">{{ u.ad_soyad }}</span>
                        <span v-if="u.kullanici_adi" class="text-[11px] font-mono text-slate-400 ml-auto">@{{ u.kullanici_adi }}</span>
                      </button>
                    </div>
                  </div>

                  <select
                    v-if="kalanYeniAltUyeler.length"
                    value=""
                    class="input !py-1.5 !text-xs sm:w-44 shrink-0"
                    aria-label="Yeni alt göreve kişi ekle"
                    @change="yeniAltSorumluEkle($event.target.value); $event.target.value = ''"
                  >
                    <option value="">+ Kişi etiketle...</option>
                    <option v-for="u in kalanYeniAltUyeler" :key="u.id" :value="u.id">
                      @{{ u.ad_soyad }}
                    </option>
                  </select>

                  <button
                    type="submit"
                    class="btn-ghost !py-1.5 !px-3 !text-xs shrink-0"
                    :disabled="!yeniAltGorev.trim() || altGorevEkleniyor"
                  >
                    {{ altGorevEkleniyor ? '...' : 'Ekle' }}
                  </button>
                </div>

                <!-- Yeni alt görev için seçilen kişiler -->
                <div v-if="yeniAltSorumlular.length" class="flex flex-wrap items-center gap-1.5">
                  <span class="text-[11px] text-slate-400">Etiketlenenler:</span>
                  <span
                    v-for="uid in yeniAltSorumlular"
                    :key="uid"
                    class="inline-flex items-center gap-1 pl-1 pr-1.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-medium"
                  >
                    <span class="w-4 h-4 rounded-full bg-navy text-white text-[8px] font-bold grid place-items-center shrink-0">
                      {{ basHarfler(uyeBul(uid)?.ad_soyad || 'Ü') }}
                    </span>
                    <span>@{{ uyeBul(uid)?.ad_soyad || 'Üye' }}</span>
                    <button
                      type="button"
                      class="text-blue-400 hover:text-rose-600 transition ml-0.5"
                      title="Kaldır"
                      @click="yeniAltSorumluKaldir(uid)"
                    >
                      ×
                    </button>
                  </span>
                </div>

                <div
                  v-if="altGorevHata"
                  class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
                >
                  {{ altGorevHata }}
                </div>
              </form>
              <div
                v-if="altGorevHata && !canWrite"
                class="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
              >
                {{ altGorevHata }}
              </div>
            </div>
          </div>

          <!-- SEKME 2: PAYLAŞIMLAR (YORUM + DOSYA + LİNK + FİLTRE) -->
          <div v-else-if="aktifSekme === 'paylasimlar'" class="space-y-4">
            <!-- Paylaşım Ekleme Formu -->
            <form v-if="canWrite" class="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3" @submit.prevent="yorumGonder">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-semibold text-navy">Çalışma / Araştırma Paylaş</span>
                <select
                  v-if="gorev.alt_gorevler.length"
                  v-model="yeniYorumAltGorevId"
                  class="input !py-1 !px-2.5 !text-xs !w-auto max-w-[260px]"
                  aria-label="İlgili alt görev"
                >
                  <option value="">Genel paylaşım</option>
                  <option v-for="sg in gorev.alt_gorevler" :key="sg.id" :value="sg.id">
                    Alt görev: {{ sg.baslik }}
                  </option>
                </select>
              </div>

              <textarea
                v-model="yeniYorum"
                rows="3"
                class="input bg-white"
                placeholder="Araştırma özetini, bulgularını veya notunu yaz..."
              ></textarea>

              <div class="grid sm:grid-cols-2 gap-2.5">
                <div class="flex items-center gap-2">
                  <input
                    ref="yorumDosyaInputRef"
                    type="file"
                    multiple
                    class="hidden"
                    @change="yorumDosyaSecildi"
                  />
                  <button
                    type="button"
                    class="btn-ghost !py-1.5 !px-3 !text-xs inline-flex items-center gap-1.5 w-full justify-center"
                    @click="yorumDosyaInputRef?.click()"
                  >
                    <DuotoneIcon name="doc" class="w-3.5 h-3.5" />
                    <span>Dosya Ekle (PDF, Sunum, Görsel)</span>
                  </button>
                </div>
                <input
                  v-model="yeniYorumLink"
                  type="text"
                  class="input !py-1.5 !text-xs bg-white"
                  placeholder="Harici link (Drive, GitHub, makale...)"
                />
              </div>

              <!-- Seçilen dosyalar -->
              <div v-if="yeniYorumDosyalar.length" class="flex flex-wrap gap-1.5">
                <span
                  v-for="(f, idx) in yeniYorumDosyalar"
                  :key="idx"
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs text-navy"
                >
                  <DuotoneIcon name="doc" class="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span class="max-w-[180px] truncate">{{ f.name }}</span>
                  <span class="text-[10px] font-mono text-slate-400">{{ boyutFormatla(f.size) }}</span>
                  <button type="button" class="text-slate-400 hover:text-rose-600" @click="yorumDosyaKaldir(idx)">×</button>
                </span>
              </div>

              <div v-if="yorumHata" class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {{ yorumHata }}
              </div>

              <div class="flex items-center justify-between gap-2">
                <span v-if="seciliAltGorevdeTeslimBekliyorMu" class="text-[11px] text-emerald-700 font-medium">
                  Paylaştığında bu alt görevdeki teslimin otomatik onaylanır.
                </span>
                <span v-else class="text-[11px] text-slate-400">
                  Not, dosya veya linkten en az birini ekle.
                </span>
                <button
                  type="submit"
                  class="btn-primary !py-1.5 !px-3.5 !text-xs shrink-0"
                  :disabled="yorumGonderiliyor || (!yeniYorum.trim() && !yeniYorumLink.trim() && !yeniYorumDosyalar.length)"
                >
                  {{
                    yorumGonderiliyor
                      ? 'Yükleniyor...'
                      : seciliAltGorevdeTeslimBekliyorMu
                        ? 'Paylaş & Teslim Et'
                        : 'Paylaş'
                  }}
                </button>
              </div>
            </form>

            <!-- Filtre Çubuğu -->
            <div v-if="gorev.yorumlar.length" class="flex flex-wrap items-center gap-2">
              <select v-model="filtreAltGorev" class="input !py-1.5 !text-xs !w-auto max-w-[240px]">
                <option value="hepsi">Tüm alt görevler ({{ gorev.yorumlar.length }})</option>
                <option value="genel">Genel paylaşımlar</option>
                <option v-for="sg in gorev.alt_gorevler" :key="sg.id" :value="sg.id">
                  {{ sg.baslik }}
                </option>
              </select>

              <select v-model="filtreKisi" class="input !py-1.5 !text-xs !w-auto max-w-[200px]">
                <option value="hepsi">Tüm üyeler</option>
                <option v-for="u in aktifUyeler" :key="u.id" :value="u.id">{{ u.ad_soyad }}</option>
              </select>

              <button
                v-if="filtreAltGorev !== 'hepsi' || filtreKisi !== 'hepsi'"
                type="button"
                class="text-xs font-semibold text-blue-700 hover:underline px-1"
                @click="filtreAltGorev = 'hepsi'; filtreKisi = 'hepsi'"
              >
                Filtreyi temizle
              </button>
            </div>

            <!-- Paylaşım Kartları -->
            <div v-if="filtrelenmisYorumlar.length" class="space-y-3">
              <div
                v-for="y in filtrelenmisYorumlar"
                :key="y.id"
                class="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 shadow-[0_2px_8px_rgba(19,36,91,0.03)]"
              >
                <div class="flex items-start justify-between gap-2 text-xs">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="w-6 h-6 rounded-full bg-navy text-white text-[10px] font-bold grid place-items-center shrink-0">
                      {{ basHarfler(uyeBul(y.yazar)?.ad_soyad || y.yazar_ad || 'Ü') }}
                    </span>
                    <span class="font-semibold text-navy">{{ uyeBul(y.yazar)?.ad_soyad || y.yazar_ad || 'Üye' }}</span>
                    <span
                      v-if="y.subtask_id && altGorevBul(y.subtask_id)"
                      class="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[10px] font-semibold max-w-[220px] truncate"
                    >
                      {{ altGorevBul(y.subtask_id).baslik }}
                    </span>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <span class="text-slate-400 font-mono text-[11px]">{{ kisaTarih(y.tarih) }} {{ saat(y.tarih) }}</span>
                    <button
                      v-if="canWrite && (y.yazar === authState.user?.id || isAdmin)"
                      type="button"
                      class="text-slate-400 hover:text-rose-600 p-0.5 rounded"
                      title="Paylaşımı sil"
                      @click="yorumKaldir(y.id)"
                    >
                      <DuotoneIcon name="close" class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p class="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{{ y.metin }}</p>

                <!-- Ekli Dosyalar & Link -->
                <div v-if="(y.dosyalar && y.dosyalar.length) || y.harici_link" class="pt-1 flex flex-wrap gap-2">
                  <button
                    v-for="f in y.dosyalar || []"
                    :key="f.storage_path"
                    type="button"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 text-xs font-medium text-navy transition"
                    @click="dosyaIndir(f.storage_path)"
                  >
                    <DuotoneIcon name="download" class="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span class="max-w-[200px] truncate">{{ f.dosya_adi }}</span>
                    <span v-if="f.boyut_bytes" class="text-[10px] font-mono text-slate-400">{{ boyutFormatla(f.boyut_bytes) }}</span>
                  </button>

                  <a
                    v-if="y.harici_link"
                    :href="y.harici_link"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50/60 hover:bg-blue-100/70 text-xs font-medium text-blue-800 transition max-w-full"
                  >
                    <DuotoneIcon name="link" class="w-3.5 h-3.5 shrink-0" />
                    <span class="truncate max-w-[240px]">{{ y.harici_link }}</span>
                  </a>
                </div>
              </div>
            </div>

            <div v-else class="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              {{ gorev.yorumlar.length ? 'Seçili filtreye uygun paylaşım yok.' : 'Henüz paylaşım yok. İlk araştırmayı veya notu yukarıdan ekleyebilirsin.' }}
            </div>
          </div>

          <!-- SEKME 3: TÜM DOSYALAR & LİNKLER -->
          <div v-else class="space-y-3">
            <div v-if="tumEkler.length" class="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div
                v-for="ek in tumEkler"
                :key="ek.id"
                class="p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:bg-slate-50/70 transition"
              >
                <div class="flex items-start gap-2.5 min-w-0 flex-1">
                  <div
                    class="w-8 h-8 rounded-lg grid place-items-center shrink-0"
                    :class="ek.tur === 'dosya' ? 'bg-blue-50 text-blue-700' : 'bg-indigo-50 text-indigo-700'"
                  >
                    <DuotoneIcon :name="ek.tur === 'dosya' ? 'doc' : 'link'" class="w-4 h-4" />
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="text-sm font-semibold text-navy truncate">{{ ek.ad }}</div>
                    <div class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                      <span>{{ uyeBul(ek.yazar)?.ad_soyad || ek.yazar_ad || 'Üye' }}</span>
                      <span>·</span>
                      <span class="font-mono">{{ kisaTarih(ek.tarih) }}</span>
                      <span v-if="ek.boyut" class="font-mono">· {{ boyutFormatla(ek.boyut) }}</span>
                      <span
                        v-if="ek.altGorevBaslik"
                        class="px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 truncate max-w-[200px]"
                      >
                        {{ ek.altGorevBaslik }}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  v-if="ek.tur === 'dosya'"
                  type="button"
                  class="btn-ghost !py-1.5 !px-3 !text-xs inline-flex items-center gap-1.5 shrink-0"
                  @click="dosyaIndir(ek.storage_path)"
                >
                  <DuotoneIcon name="download" class="w-3.5 h-3.5" />
                  <span>İndir</span>
                </button>
                <a
                  v-else
                  :href="ek.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn-ghost !py-1.5 !px-3 !text-xs inline-flex items-center gap-1.5 shrink-0"
                >
                  <DuotoneIcon name="link" class="w-3.5 h-3.5" />
                  <span>Aç</span>
                </a>
              </div>
            </div>

            <div v-else class="rounded-xl border border-dashed border-slate-200 p-8 text-center space-y-2">
              <div class="text-sm font-semibold text-navy">Henüz dosya veya link eklenmemiş</div>
              <p class="text-xs text-slate-500">Üyeler "Paylaşımlar" sekmesinden PDF, sunum veya bağlantı yüklediğinde burada toplu listelenir.</p>
              <button
                type="button"
                class="btn-ghost !py-1.5 !px-3 !text-xs mt-1"
                @click="aktifSekme = 'paylasimlar'"
              >
                Paylaşımlara Git
              </button>
            </div>
          </div>
        </div>

        <!-- Sağ özellikler paneli -->
        <div class="lg:col-span-4 p-5 bg-slate-50/50 space-y-4 text-xs">
          <div
            v-if="!canWrite"
            class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800"
          >
            Salt Okunur · Kulüp Üyesi (değişiklik yapılamaz)
          </div>

          <div>
            <label class="font-semibold text-slate-600">Durum</label>
            <select
              :value="gorev.durum"
              :disabled="!canWrite"
              class="input mt-1 !py-1.5 !text-xs font-semibold disabled:bg-slate-100 disabled:text-slate-600"
              @change="canWrite && gorevGuncelle(gorev.id, { durum: $event.target.value })"
            >
              <option v-for="s in state.sutunlar" :key="s.id" :value="s.id">{{ s.ad }}</option>
            </select>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="font-semibold text-slate-600">Tür</label>
              <select
                :value="gorev.tur"
                :disabled="!canWrite"
                class="input mt-1 !py-1.5 !text-xs disabled:bg-slate-100 disabled:text-slate-600"
                @change="canWrite && gorevGuncelle(gorev.id, { tur: $event.target.value })"
              >
                <option v-for="t in gorevTurleri" :key="t.id" :value="t.id">{{ t.ad }}</option>
              </select>
            </div>
            <div>
              <label class="font-semibold text-slate-600">Öncelik</label>
              <select
                :value="gorev.oncelik"
                :disabled="!canWrite"
                class="input mt-1 !py-1.5 !text-xs disabled:bg-slate-100 disabled:text-slate-600"
                @change="canWrite && gorevGuncelle(gorev.id, { oncelik: $event.target.value })"
              >
                <option v-for="o in gorevOncelikleri" :key="o.id" :value="o.id">{{ o.ad }}</option>
              </select>
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between">
              <label class="font-semibold text-slate-600">Sorumlu</label>
              <button v-if="canWrite" type="button" class="text-[11px] font-semibold text-blue-700 hover:underline" @click="banaAta">
                Bana ata
              </button>
            </div>
            <select
              :value="gorev.sorumlu || ''"
              :disabled="!canWrite"
              class="input mt-1 !py-1.5 !text-xs disabled:bg-slate-100 disabled:text-slate-600"
              @change="canWrite && gorevGuncelle(gorev.id, { sorumlu: $event.target.value || null })"
            >
              <option value="">Atanmamış</option>
              <option v-for="u in uyeler.filter((x) => x.aktif)" :key="u.id" :value="u.id">
                {{ u.ad_soyad }} ({{ u.ekip }})
              </option>
            </select>
          </div>

          <div>
            <label class="font-semibold text-slate-600">Proje</label>
            <select
              :value="gorev.proje || ''"
              :disabled="!canWrite"
              class="input mt-1 !py-1.5 !text-xs disabled:bg-slate-100 disabled:text-slate-600"
              @change="canWrite && gorevGuncelle(gorev.id, { proje: $event.target.value || null, sprint: null, epic: null })"
            >
              <option value="">Genel / Kulüp</option>
              <option v-for="p in projeler" :key="p.id" :value="p.id">{{ p.ad }} ({{ p.kod }})</option>
            </select>
          </div>

          <div>
            <label class="font-semibold text-slate-600">Sprint / Dönem</label>
            <select
              :value="gorev.sprint || ''"
              :disabled="!canWrite"
              class="input mt-1 !py-1.5 !text-xs disabled:bg-slate-100 disabled:text-slate-600"
              @change="canWrite && gorevGuncelle(gorev.id, { sprint: $event.target.value || null })"
            >
              <option value="">Backlog (Sprint yok)</option>
              <option v-for="sp in uygunSprintler" :key="sp.id" :value="sp.id">
                {{ sp.ad }} ({{ sp.durum === 'aktif' ? 'Aktif' : sp.durum === 'tamamlandi' ? 'Bitti' : 'Planlı' }})
              </option>
            </select>
          </div>

          <div>
            <label class="font-semibold text-slate-600">Ana Hedef (Epic)</label>
            <select
              :value="gorev.epic || ''"
              :disabled="!canWrite"
              class="input mt-1 !py-1.5 !text-xs disabled:bg-slate-100 disabled:text-slate-600"
              @change="canWrite && gorevGuncelle(gorev.id, { epic: $event.target.value || null })"
            >
              <option value="">Seçilmedi</option>
              <option v-for="ep in uygunEpicler" :key="ep.id" :value="ep.id">
                {{ ep.kod }} — {{ ep.baslik }}
              </option>
            </select>
          </div>

          <div>
            <label class="font-semibold text-slate-600">Son tarih</label>
            <input
              type="date"
              :value="gorev.son_tarih"
              :disabled="!canWrite"
              class="input mt-1 !py-1.5 !text-xs disabled:bg-slate-100 disabled:text-slate-600"
              @change="canWrite && gorevGuncelle(gorev.id, { son_tarih: $event.target.value })"
            />
          </div>

          <!-- Etiketler -->
          <div>
            <label class="font-semibold text-slate-600">Etiketler</label>
            <div v-if="gorev.etiketler.length" class="mt-1.5 flex flex-wrap gap-1.5">
              <span
                v-for="et in gorev.etiketler"
                :key="et"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] text-slate-700"
              >
                #{{ et }}
                <button v-if="canWrite" type="button" class="text-slate-400 hover:text-rose-600" aria-label="Etiketi kaldır" @click="etiketSil(et)">
                  <DuotoneIcon name="close" class="w-3 h-3" />
                </button>
              </span>
            </div>
            <form v-if="canWrite" class="mt-1.5 flex gap-1.5" @submit.prevent="etiketEkle">
              <input v-model="yeniEtiket" class="input !py-1 !text-xs" placeholder="Etiket ekle..." />
              <button type="submit" class="btn-ghost !py-1 !px-2.5 !text-xs">+</button>
            </form>
          </div>

          <div class="pt-3 border-t border-slate-200 text-[11px] text-slate-400">
            Oluşturan: <span class="text-slate-600 font-medium">{{ uyeBul(gorev.olusturan)?.ad_soyad || 'Üye' }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
