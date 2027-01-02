<script setup>
import { ref, reactive, computed } from 'vue'
import DuotoneIcon from '../../components/DuotoneIcon.vue'
import IssueDetailModal from '../../components/jira/IssueDetailModal.vue'
import IssueCreateModal from '../../components/jira/IssueCreateModal.vue'
import { useAuth, rolEtiketi } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { useJira } from '../../stores/jira.js'
import { saat, kisaTarih, basHarfler } from '../../lib/format.js'

const { state, isAdmin, isClubMember, canWrite } = useAuth()
const {
  state: clubState,
  turBul,
  klasorBul,
  projeBul,
  teslimEkle,
  teslimGuncelle,
  teslimSil
} = useClub()
const { state: jiraState, tamamlandiMi } = useJira()
const base = import.meta.env.BASE_URL

const seciliGorevId = ref(null)
const seciliGorevSekme = ref('genel')
const seciliAltGorevId = ref(null)
const gorevOlusturAcik = ref(false)

function gorevDetayAc(gorevId, sekme = 'genel', altGorevId = null) {
  seciliGorevSekme.value = sekme
  seciliAltGorevId.value = altGorevId
  seciliGorevId.value = gorevId
}

function gorevDetayKapat() {
  seciliGorevId.value = null
  seciliGorevSekme.value = 'genel'
  seciliAltGorevId.value = null
}

// ---- Senden Beklenenler (Etiketlendiğin alt görevler) ----
const sendenBeklenenler = computed(() => {
  const uid = state.user?.id
  if (!uid) return []
  const liste = []
  for (const g of acikGorevler.value) {
    for (const sg of g.alt_gorevler || []) {
      if ((sg.sorumlular || []).includes(uid)) {
        const teslimEtti = (sg.tamamlayanlar || []).includes(uid) || sg.tamam
        liste.push({
          id: `${g.id}:${sg.id}`,
          gorevId: g.id,
          altGorevId: sg.id,
          kod: g.kod,
          gorevBaslik: g.baslik,
          altBaslik: sg.baslik,
          sonTarih: g.son_tarih,
          teslimEtti,
          teslimSayisi: (sg.tamamlayanlar || []).filter((id) => (sg.sorumlular || []).includes(id)).length,
          toplamKisi: (sg.sorumlular || []).length
        })
      }
    }
  }
  return liste.sort((a, b) => Number(a.teslimEtti) - Number(b.teslimEtti))
})

// ---- Selamlama ----
const selamlama = computed(() => {
  const h = new Date().getHours()
  if (h < 12) return 'Günaydın'
  if (h < 18) return 'İyi Günler'
  return 'İyi Akşamlar'
})

const acikGorevler = computed(() =>
  jiraState.gorevler
    .filter((g) => !tamamlandiMi(g))
    .sort((a, b) => new Date(a.son_tarih || '2099-12-31') - new Date(b.son_tarih || '2099-12-31'))
)

const yaklasanEtkinlikler = computed(() =>
  clubState.etkinlikler
    .filter((e) => e.durum === 'planlandi')
    .sort((a, b) => new Date(a.baslangic) - new Date(b.baslangic))
)

const gecmisEtkinlikler = computed(() =>
  clubState.etkinlikler
    .filter((e) => e.durum === 'yapildi')
    .sort((a, b) => new Date(b.baslangic) - new Date(a.baslangic))
    .slice(0, 3)
)

// ---- Sol Orta Kart: 4 Çalışma Alanı Seçici + 8 Günlük Tarih Şeridi ----
const calismaAlanlari = [
  { id: 'gorev', ad: 'Yazılım & Görev', ikon: 'code' },
  { id: 'donanim', ad: 'Donanım & Test', ikon: 'cpu' },
  { id: 'arastirma', ad: 'Ar-Ge & Analiz', ikon: 'flask' },
  { id: 'rapor', ad: 'Rapor & Sunum', ikon: 'doc' }
]
const seciliAlan = ref('gorev')

function isoTarih(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const kisaGunAdlari = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt']
const uzunGunAdlari = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']
const uzunAyAdlari = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']

const bugun = new Date()
bugun.setHours(0, 0, 0, 0)

const gunKaydirma = ref(0)
const seciliHedefTarih = ref(isoTarih(bugun))

const sekizGun = computed(() => {
  const liste = []
  for (let i = 0; i < 8; i++) {
    const d = new Date(bugun)
    d.setDate(bugun.getDate() + gunKaydirma.value + i)
    liste.push({
      iso: isoTarih(d),
      gunNo: String(d.getDate()).padStart(2, '0'),
      gunKisa: kisaGunAdlari[d.getDay()],
      ayYil: `${uzunAyAdlari[d.getMonth()]}, ${d.getFullYear()}`
    })
  }
  return liste
})

const aktifAyEtiketi = computed(() => {
  const secili = sekizGun.value.find((g) => g.iso === seciliHedefTarih.value) || sekizGun.value[0]
  return secili?.ayYil || ''
})

function tarihIleri() {
  gunKaydirma.value += 7
  seciliHedefTarih.value = sekizGun.value[0]?.iso || seciliHedefTarih.value
}

function tarihSifirla() {
  gunKaydirma.value = 0
  seciliHedefTarih.value = isoTarih(bugun)
}

// ---- Sol Alt Kartlar: Görev Listesi & Son Doküman / Rehber ----
const oneCikanGorevler = computed(() => {
  const benimkiler = acikGorevler.value.filter((g) => g.sorumlu === state.user?.id)
  const kaynak = benimkiler.length ? benimkiler : acikGorevler.value
  return kaynak.slice(0, 2)
})

function projeEtiketi(projectId) {
  if (!projectId) return 'Genel / Kulüp'
  return projeBul(projectId)?.ad || 'Proje Görevi'
}

const sonDokuman = computed(() => clubState.dokumanlar[0] || null)

// ---- TEKNOFEST Kritik Teslim Geri Sayımı (ÖTR / KTR / Video / Final) ----
const teslimModal = ref(false)
const teslimHata = ref('')
const teslimKaydediliyor = ref(false)
const teslimForm = reactive({
  asama_kodu: 'OTR',
  baslik: '',
  proje: '',
  hedef_tarih: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 16),
  ilerleme: 0
})

const seciliTeslimId = ref(null)

const aktifTeslim = computed(() => {
  const liste = clubState.teslimler
  if (!liste.length) return null
  if (seciliTeslimId.value) {
    const secili = liste.find((m) => m.id === seciliTeslimId.value)
    if (secili) return secili
  }
  const aktifOlan = liste.find((m) => m.durum === 'aktif')
  return aktifOlan || liste[0]
})

function teslimDegistir(yon) {
  const liste = clubState.teslimler
  if (liste.length <= 1) return
  const mevcutIdx = liste.findIndex((m) => m.id === aktifTeslim.value?.id)
  const sonrakiIdx = (mevcutIdx + yon + liste.length) % liste.length
  seciliTeslimId.value = liste[sonrakiIdx].id
}

function geriSayimDetay(hedefIso, durum) {
  if (durum === 'teslim_edildi') {
    return { gun: '00', saat: '00', acil: false, tamam: true, sureDoldu: false }
  }
  const farkMs = new Date(hedefIso).getTime() - Date.now()
  if (farkMs <= 0) {
    return { gun: '00', saat: '00', acil: true, tamam: false, sureDoldu: true }
  }
  const toplamSaat = Math.floor(farkMs / 3600000)
  const gunNum = Math.floor(toplamSaat / 24)
  const kalanSaat = toplamSaat % 24
  return {
    gun: String(gunNum).padStart(2, '0'),
    saat: String(kalanSaat).padStart(2, '0'),
    acil: gunNum <= 7,
    tamam: false,
    sureDoldu: false
  }
}

async function yeniTeslimKaydet() {
  if (!teslimForm.baslik.trim()) return
  teslimHata.value = ''
  teslimKaydediliyor.value = true
  try {
    const yeni = await teslimEkle(teslimForm)
    if (yeni?.id) seciliTeslimId.value = yeni.id
    teslimForm.baslik = ''
    teslimForm.ilerleme = 0
    teslimModal.value = false
  } catch (e) {
    teslimHata.value = e.message
  } finally {
    teslimKaydediliyor.value = false
  }
}

async function teslimKaldir(id) {
  await teslimSil(id)
  if (seciliTeslimId.value === id) {
    seciliTeslimId.value = null
  }
}

async function teslimIlerlemeArtir(m) {
  const yeni = m.ilerleme >= 100 ? 0 : Math.min(100, m.ilerleme + 25)
  await teslimGuncelle(m.id, {
    ilerleme: yeni,
    durum: yeni === 100 ? 'teslim_edildi' : 'aktif'
  })
}

// ---- Sağ Sütun: Yaklaşan Toplantılar & 4 Günlük Mini Takvim ----
const sagSeciliTarih = ref(isoTarih(bugun))

const dortGun = computed(() => {
  const liste = []
  for (let i = 0; i < 4; i++) {
    const d = new Date(bugun)
    d.setDate(bugun.getDate() + i)
    liste.push({
      iso: isoTarih(d),
      gunNo: String(d.getDate()).padStart(2, '0'),
      gunKisa: kisaGunAdlari[d.getDay()],
      haftaGunu: uzunGunAdlari[d.getDay()],
      ayYil: `${uzunAyAdlari[d.getMonth()]}, ${d.getFullYear()}`
    })
  }
  return liste
})

const sagBaslikTarih = computed(() => {
  return dortGun.value.find((g) => g.iso === sagSeciliTarih.value) || dortGun.value[0]
})

const zamanCizelgesiEtkinlikleri = computed(() =>
  yaklasanEtkinlikler.value
    .filter((e) => e.baslangic && isoTarih(new Date(e.baslangic)) === sagSeciliTarih.value)
    .slice(0, 3)
)

function gundeEtkinlikVarMi(iso) {
  return yaklasanEtkinlikler.value.some((e) => e.baslangic && isoTarih(new Date(e.baslangic)) === iso)
}

function tamTarihEtiket(isoStr) {
  if (!isoStr) return ''
  const d = new Date(isoStr)
  return `${uzunAyAdlari[d.getMonth()]} ${String(d.getDate()).padStart(2, '0')}, ${d.getFullYear()}`
}
</script>

<template>
  <div class="container-page py-5 sm:py-7">
    <div class="grid gap-5 sm:gap-6 lg:grid-cols-12 items-start">
      <!-- SOL SÜTUN (8 birim) -->
      <div class="lg:col-span-8 min-w-0 space-y-5 sm:space-y-6">
        <!-- 1. Karşılama Kartı -->
        <section class="card px-6 sm:px-7 py-5 flex items-center gap-4 sm:gap-5">
          <div class="relative shrink-0">
            <div class="w-14 h-14 rounded-full bg-[#DCE3F0] ring-4 ring-[#EEF2F7] text-[#13245B] font-display font-bold text-lg grid place-items-center">
              {{ basHarfler(state.user?.ad_soyad || 'Üye') }}
            </div>
            <span class="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="font-display text-lg sm:text-[21px] font-bold text-[#13245B] truncate">
                {{ selamlama }} {{ state.user?.ad_soyad }}
              </h1>
              <span
                class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                :class="
                  isClubMember
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : isAdmin
                      ? 'bg-violet-50 text-violet-700 border-violet-200'
                      : 'bg-blue-50 text-blue-800 border-blue-200'
                "
              >
                {{ rolEtiketi(state.user?.rol) }}{{ isClubMember ? ' · Salt Okunur' : '' }}
              </span>
            </div>
            <p v-if="isClubMember" class="text-sm text-slate-500 mt-0.5">
              Kulüp üyesi olarak yalnızca yöneticinin izin verdiği bölüm ve dokümanları görüntüleyebilirsin.
            </p>
            <p v-else class="text-sm text-slate-500 mt-0.5">
              Bugün gündeminizde:
              <strong class="font-bold text-[#13245B]">{{ acikGorevler.length }} Açık Görev</strong>
              <span v-if="yaklasanEtkinlikler.length">
                · <strong class="font-bold text-[#13245B]">{{ yaklasanEtkinlikler.length }} Toplantı</strong>
              </span>
            </p>
          </div>
        </section>

        <!-- 1.2 Senden Beklenenler (Etiketlendiğin Alt Görevler) -->
        <section v-if="sendenBeklenenler.length" class="card p-5 sm:p-6 space-y-3.5">
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-lg bg-[#DCE3F0] text-[#13245B] grid place-items-center shrink-0">
                <DuotoneIcon name="task" class="w-5 h-5" />
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <h2 class="font-display text-base font-bold text-[#13245B] truncate">Senden Beklenenler</h2>
                  <span class="px-2 py-0.5 rounded-full bg-[#EEF2F7] font-mono text-[11px] font-semibold text-[#13245B]">
                    {{ sendenBeklenenler.filter((x) => !x.teslimEtti).length }} bekliyor
                  </span>
                </div>
                <p class="text-xs text-slate-500">Etiketlendiğin alt görevlere doğrudan araştırma, dosya veya not ekle.</p>
              </div>
            </div>
          </div>

          <div class="space-y-2">
            <div
              v-for="item in sendenBeklenenler"
              :key="item.id"
              class="rounded-[10px] border px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition"
              :class="
                item.teslimEtti
                  ? 'border-emerald-200/80 bg-emerald-50/40'
                  : 'border-[#DCE3F0] bg-[#F7F9FD] hover:border-[#5A81DB]/50'
              "
            >
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="px-2 py-0.5 rounded bg-[#13245B] text-white font-mono text-[10px] font-semibold">
                    {{ item.kod }}
                  </span>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                    :class="
                      item.teslimEtti
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    "
                  >
                    {{ item.teslimEtti ? 'Teslim Ettin' : 'Teslim Bekliyor' }}
                  </span>
                  <span v-if="item.sonTarih" class="text-[11px] font-mono text-slate-500">
                    Son tarih: {{ kisaTarih(item.sonTarih) }}
                  </span>
                  <span class="text-[11px] font-mono text-slate-400">
                    · {{ item.teslimSayisi }}/{{ item.toplamKisi }} ekip teslimi
                  </span>
                </div>
                <div class="font-display font-semibold text-sm text-[#13245B] leading-snug break-words">
                  {{ item.altBaslik }}
                </div>
                <div class="text-xs text-slate-500 line-clamp-2 break-words">{{ item.gorevBaslik }}</div>
              </div>

              <button
                type="button"
                class="w-full sm:w-auto shrink-0 px-3.5 py-2 rounded-[8px] text-xs font-semibold transition text-center"
                :class="
                  item.teslimEtti
                    ? 'bg-white border border-slate-200 text-[#13245B] hover:bg-slate-50'
                    : 'bg-[#5A81DB] hover:bg-[#496EC7] text-white shadow-xs'
                "
                @click="gorevDetayAc(item.gorevId, 'paylasimlar', item.altGorevId)"
              >
                {{ item.teslimEtti ? 'Paylaşımları Gör' : 'Çalışma Ekle' }}
              </button>
            </div>
          </div>
        </section>

        <!-- 1.5 TEKNOFEST Kritik Teslim Geri Sayımı (Sabit Yükseklikli Spotlight Tasarım) -->
        <section class="card p-5 sm:p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-lg bg-[#DCE3F0] text-[#13245B] grid place-items-center shrink-0">
                <DuotoneIcon name="timer" class="w-5 h-5" />
              </div>
              <div class="flex items-center gap-2 min-w-0">
                <h2 class="font-display text-base font-bold text-[#13245B] truncate">TEKNOFEST Teslim Takvimi</h2>
                <span class="px-2 py-0.5 rounded-full bg-[#EEF2F7] font-mono text-[11px] font-semibold text-[#13245B]">
                  {{ clubState.teslimler.length }}
                </span>
              </div>
            </div>

            <div class="flex items-center gap-1.5 shrink-0">
              <template v-if="clubState.teslimler.length > 1">
                <button
                  type="button"
                  aria-label="Önceki hedef"
                  class="w-8 h-8 rounded-[6px] border border-[#D3DDEC] bg-white hover:bg-[#F3F6FC] text-[#13245B] grid place-items-center transition"
                  @click="teslimDegistir(-1)"
                >
                  <DuotoneIcon name="chevron-left" class="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Sonraki hedef"
                  class="w-8 h-8 rounded-[6px] border border-[#D3DDEC] bg-white hover:bg-[#F3F6FC] text-[#13245B] grid place-items-center transition"
                  @click="teslimDegistir(1)"
                >
                  <DuotoneIcon name="chevron-right" class="w-4 h-4" />
                </button>
              </template>
              <button
                v-if="isAdmin"
                type="button"
                class="btn-ghost !py-1.5 !px-3 !text-xs"
                @click="teslimModal = true"
              >
                + Hedef
              </button>
            </div>
          </div>

          <template v-if="aktifTeslim">
            <!-- Yatay Tek Satır Seçici Şeridi (asla aşağı taşmaz) -->
            <div v-if="clubState.teslimler.length > 1" class="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                v-for="m in clubState.teslimler"
                :key="m.id"
                type="button"
                class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded-[6px] text-xs font-semibold inline-flex items-center gap-1.5 transition"
                :class="
                  aktifTeslim?.id === m.id
                    ? 'bg-[#13245B] text-white shadow-xs'
                    : 'bg-[#DCE3F0] hover:bg-[#CFD9EC] text-[#13245B]'
                "
                @click="seciliTeslimId = m.id"
              >
                <span class="font-mono text-[10px] opacity-80">{{ m.asama_kodu }}</span>
                <span class="max-w-[140px] truncate">{{ m.baslik }}</span>
                <span
                  v-if="m.durum === 'teslim_edildi'"
                  class="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                  title="Teslim edildi"
                ></span>
              </button>
            </div>

            <!-- Sabit Yükseklikli Lacivert Öne Çıkan (Spotlight) Geri Sayım Kartı -->
            <div class="rounded-[10px] bg-[#13245B] text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div class="min-w-0 flex-1 space-y-3">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="px-2 py-0.5 rounded bg-[#5A81DB] text-white font-mono text-[10px] font-bold">
                    {{ aktifTeslim.asama_kodu }}
                  </span>
                  <span
                    v-if="aktifTeslim.project_id && projeBul(aktifTeslim.project_id)"
                    class="px-2 py-0.5 rounded bg-white/10 text-white/90 font-mono text-[10px]"
                  >
                    {{ projeBul(aktifTeslim.project_id).kod }}
                  </span>
                  <span class="text-xs text-white/70">
                    Son tarih: {{ kisaTarih(aktifTeslim.hedef_tarih) }}
                  </span>
                  <button
                    v-if="isAdmin"
                    type="button"
                    class="ml-auto sm:ml-1 p-1 rounded text-white/50 hover:text-rose-300 hover:bg-white/10 transition"
                    title="Hedefi kaldır"
                    aria-label="Hedefi kaldır"
                    @click="teslimKaldir(aktifTeslim.id)"
                  >
                    <DuotoneIcon name="close" class="w-3.5 h-3.5" />
                  </button>
                </div>

                <div class="font-display font-bold text-base sm:text-lg text-white truncate">
                  {{ aktifTeslim.baslik }}
                </div>

                <div class="flex items-center gap-3">
                  <div class="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      class="h-full rounded-full transition-all"
                      :class="aktifTeslim.ilerleme === 100 ? 'bg-emerald-400' : 'bg-[#8BB0FA]'"
                      :style="{ width: aktifTeslim.ilerleme + '%' }"
                    ></div>
                  </div>
                  <button
                    v-if="canWrite"
                    type="button"
                    class="shrink-0 font-mono text-[11px] font-semibold text-[#9CC0FF] hover:text-white transition"
                    title="İlerlemeyi %25 artır"
                    @click="teslimIlerlemeArtir(aktifTeslim)"
                  >
                    %{{ aktifTeslim.ilerleme }} hazır
                  </button>
                  <span v-else class="shrink-0 font-mono text-[11px] font-semibold text-[#9CC0FF]">
                    %{{ aktifTeslim.ilerleme }} hazır
                  </span>
                </div>
              </div>

              <!-- Sağ: Büyük Geri Sayım Kutuları -->
              <div class="shrink-0 flex items-center gap-2">
                <div
                  v-if="geriSayimDetay(aktifTeslim.hedef_tarih, aktifTeslim.durum).tamam"
                  class="px-3.5 py-2.5 rounded-[8px] bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <DuotoneIcon name="check-circle" class="w-4 h-4 shrink-0" />
                  <span>Teslim Edildi</span>
                </div>
                <div
                  v-else-if="geriSayimDetay(aktifTeslim.hedef_tarih, aktifTeslim.durum).sureDoldu"
                  class="px-3.5 py-2.5 rounded-[8px] bg-rose-500/20 border border-rose-400/30 text-rose-200 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <DuotoneIcon name="warning" class="w-4 h-4 shrink-0" />
                  <span>Süre Doldu</span>
                </div>
                <template v-else>
                  <div
                    class="rounded-[8px] border px-3.5 py-2 min-w-[66px] text-center"
                    :class="
                      geriSayimDetay(aktifTeslim.hedef_tarih, aktifTeslim.durum).acil
                        ? 'bg-rose-500/25 border-rose-400/40'
                        : 'bg-white/10 border-white/10'
                    "
                  >
                    <div class="font-display text-2xl font-bold leading-none text-white">
                      {{ geriSayimDetay(aktifTeslim.hedef_tarih, aktifTeslim.durum).gun }}
                    </div>
                    <div class="text-[10px] font-mono uppercase tracking-wider text-white/65 mt-1">GÜN</div>
                  </div>
                  <div
                    class="rounded-[8px] border px-3.5 py-2 min-w-[66px] text-center"
                    :class="
                      geriSayimDetay(aktifTeslim.hedef_tarih, aktifTeslim.durum).acil
                        ? 'bg-rose-500/25 border-rose-400/40'
                        : 'bg-white/10 border-white/10'
                    "
                  >
                    <div class="font-display text-2xl font-bold leading-none text-white">
                      {{ geriSayimDetay(aktifTeslim.hedef_tarih, aktifTeslim.durum).saat }}
                    </div>
                    <div class="text-[10px] font-mono uppercase tracking-wider text-white/65 mt-1">SAAT</div>
                  </div>
                </template>
              </div>
            </div>
          </template>

          <div v-else class="rounded-[8px] bg-[#EEF2F7] px-4 py-3 text-xs text-slate-500 flex items-center justify-between gap-3">
            <span>Henüz ÖTR / KTR veya yarışma teslim tarihi tanımlanmadı.</span>
            <button v-if="isAdmin" type="button" class="font-semibold text-[#5A81DB] hover:underline shrink-0" @click="teslimModal = true">
              İlk hedefi ekle →
            </button>
          </div>
        </section>

        <!-- 2. Hızlı Görev & Çalışma Planlayıcı Kartı (yalnızca TEKNOFEST Takımı ve Admin) -->
        <section v-if="canWrite" class="card p-6 sm:p-7">
          <div>
            <h2 class="font-display text-lg font-bold text-[#13245B]">Hızlı Görev Planla</h2>
            <p class="text-xs text-slate-500 mt-0.5">Çalışma alanı seç</p>
          </div>

          <!-- 4'lü Seçim Kutuları -->
          <div class="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              v-for="alan in calismaAlanlari"
              :key="alan.id"
              type="button"
              class="h-12 px-3.5 rounded-[6px] flex items-center gap-2.5 text-left text-xs sm:text-[13px] font-semibold transition"
              :class="
                seciliAlan === alan.id
                  ? 'bg-[#13245B] text-white shadow-sm'
                  : 'bg-[#DCE3F0] hover:bg-[#CFD9EC] text-[#556990]'
              "
              @click="seciliAlan = alan.id"
            >
              <DuotoneIcon :name="alan.ikon" class="w-4 h-4 shrink-0" />
              <span class="truncate">{{ alan.ad }}</span>
            </button>
          </div>

          <!-- Tam genişlik çerçeveli buton -->
          <div class="mt-4">
            <RouterLink to="/projeler" class="btn-outline w-full">
              Tüm projeleri görüntüle ({{ clubState.projeler.length }})
            </RouterLink>
          </div>

          <!-- Yatay Tarih Seçici Şerit -->
          <div class="mt-7 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-4">
            <div class="sm:w-32 shrink-0">
              <div class="text-xs text-slate-500">Hedef Tarih</div>
              <button
                type="button"
                class="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#13245B] hover:text-[#5A81DB] transition"
                title="Bugüne dön"
                @click="tarihSifirla"
              >
                <span>{{ aktifAyEtiketi }}</span>
                <DuotoneIcon name="chevron-down" class="w-3.5 h-3.5" />
              </button>
            </div>

            <div class="flex-1 flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              <button
                v-for="g in sekizGun"
                :key="g.iso"
                type="button"
                class="min-w-[52px] flex-1 py-2.5 px-1.5 rounded-[6px] text-center transition"
                :class="
                  seciliHedefTarih === g.iso
                    ? 'bg-[#13245B] text-white shadow-sm'
                    : 'bg-[#E3E9F4] hover:bg-[#D4DEEE] text-[#5B6F96]'
                "
                @click="seciliHedefTarih = g.iso"
              >
                <div class="font-display text-base font-bold leading-tight">{{ g.gunNo }}</div>
                <div class="text-[11px] mt-0.5" :class="seciliHedefTarih === g.iso ? 'text-white/85' : 'text-[#6A7D9F]'">
                  {{ g.gunKisa }}
                </div>
              </button>

              <button
                type="button"
                aria-label="Sonraki hafta"
                title="Sonraki 7 gün"
                class="p-2 rounded-md text-[#5A81DB] hover:bg-[#EEF2F7] shrink-0 transition"
                @click="tarihIleri"
              >
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>
          </div>

          <!-- Tam genişlik ana aksiyon butonu -->
          <div class="mt-6">
            <button
              type="button"
              class="btn-primary w-full justify-center !py-3.5 text-sm"
              @click="gorevOlusturAcik = true"
            >
              <span>Görev oluştur</span>
              <svg class="w-5 h-4" viewBox="0 0 28 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="2" y1="8" x2="25" y2="8" />
                <polyline points="20 3.5 25.5 8 20 12.5" />
              </svg>
            </button>
          </div>
        </section>

        <!-- 3. Alt İkili Kartlar -->
        <div class="grid gap-5 sm:gap-6 sm:grid-cols-2">
          <!-- Sol Alt: Açık Görevler -->
          <section class="card min-w-0 p-5 sm:p-6 flex flex-col justify-between">
            <div class="min-w-0">
              <div class="flex items-center justify-between pb-3.5 border-b border-slate-100">
                <h2 class="font-display font-bold text-[#13245B]">Açık Görevler</h2>
                <RouterLink to="/gorevler" class="text-xs font-semibold text-[#5A81DB] hover:underline">
                  Pano
                </RouterLink>
              </div>

              <div v-if="oneCikanGorevler.length" class="divide-y divide-slate-100">
                <button
                  v-for="g in oneCikanGorevler"
                  :key="g.id"
                  type="button"
                  class="w-full min-w-0 py-3.5 flex items-center justify-between gap-3 text-left group"
                  @click="seciliGorevId = g.id"
                >
                  <div class="min-w-0 flex-1">
                    <div class="text-xs text-slate-400 truncate">{{ g.kod }} · {{ projeEtiketi(g.proje) }}:</div>
                    <div class="mt-1 text-sm font-bold text-[#13245B] group-hover:text-[#5A81DB] line-clamp-2 break-words transition">
                      {{ g.baslik }}
                    </div>
                  </div>
                  <svg class="w-4 h-4 text-[#5A81DB] shrink-0 transition-transform group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </div>

              <div v-else class="divide-y divide-slate-100">
                <RouterLink to="/gorevler" class="py-3.5 flex items-center justify-between gap-3 group">
                  <div>
                    <div class="text-xs text-slate-400">Jira Görev Panosu:</div>
                    <div class="mt-1 text-sm font-bold text-[#13245B] group-hover:text-[#5A81DB] transition">
                      Kanban &amp; Sprint Panosunu Aç
                    </div>
                  </div>
                  <svg class="w-4 h-4 text-[#5A81DB] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </RouterLink>

                <RouterLink to="/projeler" class="py-3.5 flex items-center justify-between gap-3 group">
                  <div>
                    <div class="text-xs text-slate-400">Takım &amp; Proje Yönetimi:</div>
                    <div class="mt-1 text-sm font-bold text-[#13245B] group-hover:text-[#5A81DB] transition">
                      Proje Bölümlerine Git
                    </div>
                  </div>
                  <svg class="w-4 h-4 text-[#5A81DB] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </RouterLink>
              </div>
            </div>
          </section>

          <!-- Sağ Alt: Son Doküman & TEKNOFEST Rehberi -->
          <section class="card min-w-0 p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <h2 class="font-display font-bold text-[#13245B] pb-3.5 border-b border-slate-100">
                {{ sonDokuman ? 'Son Paylaşılan Doküman' : 'TEKNOFEST El Kitabı' }}
              </h2>

              <div v-if="sonDokuman" class="py-4 space-y-2">
                <div class="text-sm text-slate-600 line-clamp-2">{{ sonDokuman.baslik }}</div>
                <div class="text-xs text-slate-500">
                  Klasör:
                  <strong class="font-bold text-[#13245B]">{{ klasorBul(sonDokuman.klasor)?.ad || sonDokuman.klasor }}</strong>
                </div>
              </div>

              <div v-else class="py-4 space-y-2">
                <div class="text-sm text-slate-600">
                  Yarışma kategorileri, şartname analizleri ve değerlendirme kriterleri arşivi.
                </div>
                <div class="text-xs text-slate-500">
                  Modül: <strong class="font-bold text-[#13245B]">Analiz Rehberi</strong>
                </div>
              </div>
            </div>

            <RouterLink v-if="sonDokuman" to="/genel" class="btn-primary w-full justify-center !py-3 mt-2">
              Dokümanları incele
            </RouterLink>
            <a v-else :href="base + 'analiz/'" class="btn-primary w-full justify-center !py-3 mt-2">
              Rehberi görüntüle
            </a>
          </section>
        </div>
      </div>

      <!-- SAĞ SÜTUN: Yaklaşan Toplantılar & Zaman Çizelgesi (4 birim) -->
      <aside class="lg:col-span-4 min-w-0 card p-5 sm:p-7 space-y-5">
        <h2 class="font-display text-lg font-bold text-[#13245B]">Yaklaşan Toplantılar</h2>

        <!-- Büyük Tarih Gösterimi + Bugün Butonu -->
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="font-display text-4xl font-bold text-[#13245B] leading-none">
              {{ sagBaslikTarih.gunNo }}
            </span>
            <div class="text-xs text-slate-500 leading-snug">
              <div>{{ sagBaslikTarih.haftaGunu }}</div>
              <div>{{ sagBaslikTarih.ayYil }}</div>
            </div>
          </div>

          <button
            type="button"
            class="px-4 py-2 rounded-[6px] bg-[#EEF2F8] hover:bg-[#DCE3F0] text-xs font-semibold text-[#13245B] transition"
            @click="sagSeciliTarih = dortGun[0].iso"
          >
            Bugün
          </button>
        </div>

        <!-- 4 Günlük Mini Seçici -->
        <div class="grid grid-cols-4 gap-2 pb-5 border-b border-slate-100">
          <button
            v-for="g in dortGun"
            :key="g.iso"
            type="button"
            class="py-2.5 rounded-[8px] text-center transition"
            :class="
              sagSeciliTarih === g.iso
                ? 'bg-[#13245B] text-white shadow-sm'
                : 'hover:bg-[#EEF2F8] text-[#4E6188]'
            "
            @click="sagSeciliTarih = g.iso"
          >
            <div class="font-display text-base font-bold leading-tight">{{ g.gunNo }}</div>
            <div class="text-[11px] mt-0.5" :class="sagSeciliTarih === g.iso ? 'text-white/80' : 'text-slate-400'">
              {{ g.gunKisa }}
            </div>
            <span
              v-if="gundeEtkinlikVarMi(g.iso)"
              class="mx-auto mt-1 block w-1.5 h-1.5 rounded-full"
              :class="sagSeciliTarih === g.iso ? 'bg-[#8FB2FA]' : 'bg-[#5A81DB]'"
            ></span>
          </button>
        </div>

        <!-- Saat | Toplantı Zaman Çizelgesi -->
        <div>
          <div class="flex items-center text-xs font-bold text-[#13245B] mb-3">
            <span class="w-14 shrink-0">Saat</span>
            <span class="pl-4">Etkinlik</span>
          </div>

          <div v-if="zamanCizelgesiEtkinlikleri.length" class="space-y-3">
            <div
              v-for="(e, idx) in zamanCizelgesiEtkinlikleri"
              :key="e.id"
              class="flex items-stretch"
            >
              <div class="w-14 shrink-0 pr-3 py-2 text-[11px] font-mono text-slate-500 space-y-1.5">
                <div>{{ saat(e.baslangic) }}</div>
                <div v-if="e.bitis" class="text-slate-400">{{ saat(e.bitis) }}</div>
              </div>

              <div class="flex-1 pl-3.5 border-l border-slate-200">
                <RouterLink
                  to="/takvim"
                  class="block rounded-[8px] p-3.5 transition"
                  :class="
                    idx === 0
                      ? 'bg-[#13245B] text-white shadow-sm hover:bg-[#1A2F73]'
                      : 'bg-[#DCE3F0] text-[#13245B] hover:bg-[#CFD9EC]'
                  "
                >
                  <div class="flex items-start justify-between gap-2">
                    <div class="font-display font-bold text-sm leading-snug">{{ e.baslik }}</div>
                    <span class="opacity-70 text-xs">⋮</span>
                  </div>
                  <div class="text-xs mt-0.5" :class="idx === 0 ? 'text-white/75' : 'text-[#556990]'">
                    {{ turBul(e.tur)?.ad || 'Toplantı' }}
                  </div>

                  <div class="mt-2.5 space-y-1 text-[11px]" :class="idx === 0 ? 'text-white/85' : 'text-[#445880]'">
                    <div class="flex items-center gap-1.5">
                      <DuotoneIcon name="pin" class="w-3.5 h-3.5 shrink-0" />
                      <span class="truncate">{{ e.yer || 'Çevrimiçi / Kulüp Odası' }}</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                      <DuotoneIcon name="users" class="w-3.5 h-3.5 shrink-0" />
                      <span>{{ e.gorunurluk === 'herkese_acik' ? 'Herkese Açık' : 'Ekip İçi' }}</span>
                    </div>
                  </div>
                </RouterLink>
              </div>
            </div>
          </div>

          <div v-else class="flex items-stretch">
            <div class="w-14 shrink-0 pr-3 py-2 text-[11px] font-mono text-slate-400">
              <div>--:--</div>
            </div>
            <div class="flex-1 pl-3.5 border-l border-slate-200">
              <RouterLink
                to="/takvim"
                class="block rounded-[8px] p-4 bg-[#EEF2F8] hover:bg-[#DCE3F0] text-[#13245B] transition"
              >
                <div class="font-display font-bold text-sm">Bu gün için planlı toplantı yok</div>
                <p class="text-xs text-slate-500 mt-1">Yeni toplantı veya atölye planlamak için tıkla.</p>
              </RouterLink>
            </div>
          </div>
        </div>

        <RouterLink to="/takvim" class="btn-outline w-full">
          Tüm takvim
        </RouterLink>

        <!-- Geçmiş Toplantılar -->
        <div class="pt-3 border-t border-slate-100">
          <div class="text-xs font-semibold text-slate-500 mb-3">Geçmiş Toplantılar :</div>

          <div v-if="gecmisEtkinlikler.length" class="space-y-2">
            <RouterLink
              v-for="ge in gecmisEtkinlikler"
              :key="ge.id"
              to="/takvim"
              class="px-3.5 py-2.5 rounded-[6px] bg-[#DCE3F0] hover:bg-[#CFD9EC] flex items-center justify-between gap-2 text-xs transition"
            >
              <span class="text-[#52658C] font-medium shrink-0">{{ tamTarihEtiket(ge.baslangic) }}</span>
              <span class="inline-flex items-center gap-1 font-semibold text-[#13245B] truncate">
                <span class="truncate">{{ ge.baslik }}</span>
                <span class="text-[#5A81DB]">›</span>
              </span>
            </RouterLink>
          </div>

          <div v-else class="px-3.5 py-2.5 rounded-[6px] bg-[#EEF2F8] text-xs text-slate-500 text-center">
            Henüz tamamlanmış toplantı tutanağı yok
          </div>
        </div>
      </aside>
    </div>

    <IssueDetailModal
      :gorev-id="seciliGorevId"
      :initial-tab="seciliGorevSekme"
      :initial-subtask-id="seciliAltGorevId"
      @close="gorevDetayKapat"
    />
    <IssueCreateModal
      :open="gorevOlusturAcik"
      :default-tur="seciliAlan"
      :default-due-date="seciliHedefTarih"
      @close="gorevOlusturAcik = false"
    />

    <!-- Admin: TEKNOFEST Teslim Hedefi Ekleme Modalı -->
    <div
      v-if="teslimModal && isAdmin"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      @click.self="teslimModal = false"
    >
      <form class="card w-full max-w-md p-6 space-y-4" @submit.prevent="yeniTeslimKaydet">
        <div class="flex items-start justify-between">
          <div>
            <h3 class="font-display text-lg font-bold text-[#13245B]">TEKNOFEST Teslim Hedefi Ekle</h3>
            <p class="text-xs text-slate-500 mt-0.5">Tüm ekip ana panelde canlı geri sayımı görür.</p>
          </div>
          <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="teslimModal = false">
            <DuotoneIcon name="close" class="w-4 h-4" />
          </button>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600">Aşama</label>
            <select v-model="teslimForm.asama_kodu" class="input mt-1 font-mono">
              <option value="BASVURU">BAŞVURU</option>
              <option value="OTR">ÖTR</option>
              <option value="KTR">KTR</option>
              <option value="VIDEO">VİDEO</option>
              <option value="FINAL">FİNAL</option>
            </select>
          </div>
          <div class="col-span-2">
            <label class="block text-xs font-semibold text-slate-600">Proje</label>
            <select v-model="teslimForm.proje" class="input mt-1">
              <option value="">Tüm Kulüp / Ortak</option>
              <option v-for="p in clubState.projeler" :key="p.id" :value="p.id">{{ p.ad }} ({{ p.kod }})</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-600">Teslim başlığı</label>
          <input v-model="teslimForm.baslik" class="input mt-1" placeholder="Örn. Savaşan İHA Ön Tasarım Raporu Teslimi" required />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600">Son teslim tarihi &amp; saati</label>
            <input v-model="teslimForm.hedef_tarih" type="datetime-local" class="input mt-1" required />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600">Mevcut hazırlık (%)</label>
            <input v-model="teslimForm.ilerleme" type="number" min="0" max="100" step="5" class="input mt-1 font-mono" />
          </div>
        </div>

        <p v-if="teslimHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">{{ teslimHata }}</p>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="btn-ghost" @click="teslimModal = false">İptal</button>
          <button type="submit" class="btn-primary" :disabled="teslimKaydediliyor">
            {{ teslimKaydediliyor ? 'Ekleniyor…' : 'Geri Sayımı Başlat' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
