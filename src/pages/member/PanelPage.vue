<script setup>
import { ref, computed } from 'vue'
import DuotoneIcon from '../../components/DuotoneIcon.vue'
import IssueDetailModal from '../../components/jira/IssueDetailModal.vue'
import IssueCreateModal from '../../components/jira/IssueCreateModal.vue'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { useJira } from '../../stores/jira.js'
import { saat, basHarfler } from '../../lib/format.js'

const { state } = useAuth()
const { state: clubState, turBul, klasorBul, projeBul } = useClub()
const { state: jiraState, tamamlandiMi } = useJira()
const base = import.meta.env.BASE_URL

const seciliGorevId = ref(null)
const gorevOlusturAcik = ref(false)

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
  <div class="container-page py-7">
    <div class="grid gap-6 lg:grid-cols-12 items-start">
      <!-- SOL SÜTUN (8 birim) -->
      <div class="lg:col-span-8 space-y-6">
        <!-- 1. Karşılama Kartı -->
        <section class="card px-6 sm:px-7 py-5 flex items-center gap-4 sm:gap-5">
          <div class="relative shrink-0">
            <div class="w-14 h-14 rounded-full bg-[#DCE3F0] ring-4 ring-[#EEF2F7] text-[#13245B] font-display font-bold text-lg grid place-items-center">
              {{ basHarfler(state.user?.ad_soyad || 'Üye') }}
            </div>
            <span class="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
          </div>

          <div class="min-w-0">
            <h1 class="font-display text-lg sm:text-[21px] font-bold text-[#13245B] truncate">
              {{ selamlama }} {{ state.user?.ad_soyad }}
            </h1>
            <p class="text-sm text-slate-500 mt-0.5">
              Bugün gündeminizde:
              <strong class="font-bold text-[#13245B]">{{ acikGorevler.length }} Açık Görev</strong>
              <span v-if="yaklasanEtkinlikler.length">
                · <strong class="font-bold text-[#13245B]">{{ yaklasanEtkinlikler.length }} Toplantı</strong>
              </span>
            </p>
          </div>
        </section>

        <!-- 2. Hızlı Görev & Çalışma Planlayıcı Kartı -->
        <section class="card p-6 sm:p-7">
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
        <div class="grid gap-6 sm:grid-cols-2">
          <!-- Sol Alt: Açık Görevler -->
          <section class="card p-6 flex flex-col justify-between">
            <div>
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
                  class="w-full py-3.5 flex items-center justify-between gap-3 text-left group"
                  @click="seciliGorevId = g.id"
                >
                  <div class="min-w-0">
                    <div class="text-xs text-slate-400 truncate">{{ g.kod }} · {{ projeEtiketi(g.proje) }}:</div>
                    <div class="mt-1 text-sm font-bold text-[#13245B] group-hover:text-[#5A81DB] truncate transition">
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
          <section class="card p-6 flex flex-col justify-between">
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
      <aside class="lg:col-span-4 card p-6 sm:p-7 space-y-5">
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

    <IssueDetailModal :gorev-id="seciliGorevId" @close="seciliGorevId = null" />
    <IssueCreateModal
      :open="gorevOlusturAcik"
      :default-tur="seciliAlan"
      :default-due-date="seciliHedefTarih"
      @close="gorevOlusturAcik = false"
    />
  </div>
</template>
