<script setup>
import { ref, reactive, computed } from 'vue'
import { useJira } from '../../stores/jira.js'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { kisaTarih, renk, renkler, basHarfler } from '../../lib/format.js'
import EmptyState from '../EmptyState.vue'
import DuotoneIcon from '../DuotoneIcon.vue'

const { state: clubState, projeBul, uyeBul } = useClub()
const projeler = computed(() => clubState.projeler)
const BUGUN = new Date()

const props = defineProps({
  gorevler: { type: Array, required: true },
  projectId: { type: String, default: null }
})
const emit = defineEmits(['open-issue'])

const { state, sutunBul, tamamlandiMi, epicOlustur, epicSil } = useJira()
const { isAdmin } = useAuth()

const acikEpicler = ref({})
const epicModal = ref(false)
const yeniEpic = reactive({
  proje: props.projectId || '',
  baslik: '',
  renk: 'blue',
  baslangic: new Date().toISOString().slice(0, 10),
  bitis: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
})
const epicHata = ref('')

// Zaman ekseni: 1 Aralık 2026 – 31 Mart 2027 (4 ay)
const baslangicMs = new Date('2026-12-01T00:00:00').getTime()
const bitisMs = new Date('2027-03-31T23:59:59').getTime()
const toplamMs = bitisMs - baslangicMs

const aylar = [
  { ad: 'Aralık 2026', sol: 0, genislik: 25.8 },
  { ad: 'Ocak 2027', sol: 25.8, genislik: 25.8 },
  { ad: 'Şubat 2027', sol: 51.6, genislik: 23.3 },
  { ad: 'Mart 2027', sol: 74.9, genislik: 25.1 }
]

const bugunKonum = computed(() => {
  const pct = ((BUGUN.getTime() - baslangicMs) / toplamMs) * 100
  return Math.max(0, Math.min(100, pct))
})

const gorunenEpicler = computed(() =>
  state.epicler.filter((e) => !props.projectId || e.proje === props.projectId)
)

function cubukStil(bas, bit) {
  const s = Math.max(baslangicMs, new Date(bas).getTime())
  const e = Math.min(bitisMs, new Date(bit).getTime())
  const sol = ((s - baslangicMs) / toplamMs) * 100
  const genislik = Math.max(4, ((e - s) / toplamMs) * 100)
  return { left: `${sol}%`, width: `${Math.min(100 - sol, genislik)}%` }
}

function epicGorevleri(epicId) {
  return props.gorevler.filter((g) => g.epic === epicId)
}

function epicYuzde(epicId) {
  const list = epicGorevleri(epicId)
  if (!list.length) return 0
  return Math.round((list.filter((g) => tamamlandiMi(g)).length / list.length) * 100)
}

function epicAcKapat(id) {
  acikEpicler.value[id] = !acikEpicler.value[id]
}

async function epicKaydet() {
  epicHata.value = ''
  if (!yeniEpic.baslik.trim()) return
  const hedefProje = props.projectId || yeniEpic.proje || projeler.value[0]?.id
  if (!hedefProje) {
    epicHata.value = 'Önce Projeler sayfasından bir proje oluşturmalısın.'
    return
  }
  try {
    await epicOlustur({
      proje: hedefProje,
      baslik: yeniEpic.baslik,
      renk: yeniEpic.renk,
      baslangic: yeniEpic.baslangic,
      bitis: yeniEpic.bitis
    })
    yeniEpic.baslik = ''
    epicModal.value = false
  } catch (e) {
    epicHata.value = e.message
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-xs text-slate-500">
        Ana hedeflerin (Epic) zaman çizelgesi ve tamamlanma oranı. Satıra tıklayarak bağlı alt işleri açabilirsin.
      </p>
      <button
        v-if="isAdmin"
        type="button"
        class="btn-ghost !py-1.5 !px-3 !text-xs"
        @click="epicModal = true"
      >
        + Ana Hedef / Epic Ekle (Admin)
      </button>
    </div>

    <div v-if="gorunenEpicler.length" class="card overflow-x-auto">
      <div class="min-w-[760px]">
        <!-- Ay başlıkları -->
        <div class="grid grid-cols-12 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
          <div class="col-span-5 px-4 py-3 border-r border-slate-200">Ana Hedef (Epic)</div>
          <div class="col-span-7 relative h-10">
            <div
              v-for="ay in aylar"
              :key="ay.ad"
              class="absolute top-0 bottom-0 border-r border-slate-200/80 px-2.5 flex items-center text-[11px] font-mono text-slate-500"
              :style="{ left: ay.sol + '%', width: ay.genislik + '%' }"
            >
              {{ ay.ad }}
            </div>
          </div>
        </div>

        <!-- Epic satırları -->
        <div class="divide-y divide-slate-100">
          <div v-for="ep in gorunenEpicler" :key="ep.id">
            <div class="grid grid-cols-12 items-center hover:bg-slate-50/80 transition">
              <div class="col-span-5 px-4 py-3.5 border-r border-slate-200 flex items-start justify-between gap-2">
                <button
                  type="button"
                  class="text-left min-w-0 flex-1"
                  @click="epicAcKapat(ep.id)"
                >
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <DuotoneIcon :name="acikEpicler[ep.id] ? 'chevron-down' : 'chevron-right'" class="w-3.5 h-3.5 text-slate-400" />
                    <span
                      class="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border"
                      :class="[renk(ep.renk).bg, renk(ep.renk).text, renk(ep.renk).border]"
                    >
                      {{ ep.kod }}
                    </span>
                    <span v-if="!projectId && projeBul(ep.proje)" class="text-[11px] text-slate-400">
                      {{ projeBul(ep.proje).ad }}
                    </span>
                  </div>
                  <div class="mt-1 font-display font-bold text-sm text-navy leading-snug">{{ ep.baslik }}</div>
                  <div class="mt-0.5 text-[11px] text-slate-500">
                    {{ kisaTarih(ep.baslangic) }} – {{ kisaTarih(ep.bitis) }} ·
                    <span class="font-mono font-semibold text-navy">
                      {{ epicGorevleri(ep.id).filter((g) => tamamlandiMi(g)).length }}/{{ epicGorevleri(ep.id).length }} görev (%{{ epicYuzde(ep.id) }})
                    </span>
                  </div>
                </button>

                <button
                  v-if="isAdmin"
                  type="button"
                  class="text-slate-400 hover:text-rose-600 p-1 rounded"
                  title="Hedefi kaldır"
                  @click="epicSil(ep.id)"
                >
                  <DuotoneIcon name="close" class="w-3.5 h-3.5" />
                </button>
              </div>

              <!-- Gantt şeridi -->
              <div class="col-span-7 relative h-16 px-2 flex items-center">
                <!-- Ay kılavuz çizgileri -->
                <div
                  v-for="ay in aylar"
                  :key="ay.ad"
                  class="pointer-events-none absolute top-0 bottom-0 border-r border-slate-100"
                  :style="{ left: ay.sol + '%', width: ay.genislik + '%' }"
                ></div>

                <!-- Bugün çizgisi -->
                <div
                  class="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-rose-500/70 z-10"
                  :style="{ left: bugunKonum + '%' }"
                  title="Bugün"
                ></div>

                <!-- Epic çubuğu -->
                <div
                  class="relative h-7 rounded-md border overflow-hidden cursor-pointer shadow-xs"
                  :class="[renk(ep.renk).bg, renk(ep.renk).border]"
                  :style="cubukStil(ep.baslangic, ep.bitis)"
                  @click="epicAcKapat(ep.id)"
                >
                  <div
                    class="h-full opacity-30 transition-all"
                    :class="renk(ep.renk).solid"
                    :style="{ width: epicYuzde(ep.id) + '%' }"
                  ></div>
                  <span
                    class="absolute inset-0 px-2 flex items-center justify-between text-[11px] font-semibold truncate"
                    :class="renk(ep.renk).text"
                  >
                    <span class="truncate">{{ ep.kod }}</span>
                    <span class="font-mono ml-1">%{{ epicYuzde(ep.id) }}</span>
                  </span>
                </div>
              </div>
            </div>

            <!-- Bağlı görevler -->
            <div v-if="acikEpicler[ep.id]" class="bg-slate-50/70 border-t border-slate-100 divide-y divide-slate-100">
              <div
                v-for="g in epicGorevleri(ep.id)"
                :key="g.id"
                class="px-6 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-blue-50/40 cursor-pointer"
                @click="emit('open-issue', g.id)"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <span class="font-mono font-semibold text-slate-500">{{ g.kod }}</span>
                  <span class="text-navy font-medium truncate" :class="tamamlandiMi(g) ? 'line-through text-slate-400' : ''">
                    {{ g.baslik }}
                  </span>
                </div>
                <div class="flex items-center gap-2.5 shrink-0">
                  <span v-if="g.son_tarih" class="font-mono text-slate-400">{{ kisaTarih(g.son_tarih) }}</span>
                  <span class="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold text-slate-600">
                    {{ sutunBul(g.durum)?.ad }}
                  </span>
                  <span
                    v-if="g.sorumlu && uyeBul(g.sorumlu)"
                    class="w-5 h-5 rounded-full bg-navy text-white text-[9px] font-bold grid place-items-center"
                    :title="uyeBul(g.sorumlu).ad_soyad"
                  >
                    {{ basHarfler(uyeBul(g.sorumlu).ad_soyad) }}
                  </span>
                </div>
              </div>
              <div v-if="!epicGorevleri(ep.id).length" class="px-6 py-3 text-xs text-slate-400">
                Bu hedefe henüz görev bağlanmamış.
              </div>
            </div>
          </div>
        </div>

        <div class="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center gap-4 text-[11px] text-slate-500">
          <span class="inline-flex items-center gap-1.5">
            <span class="w-2.5 h-0.5 bg-rose-500 inline-block"></span> Bugün çizgisi ({{ kisaTarih(BUGUN) }})
          </span>
          <span>Çubuk içindeki koyu dolgu tamamlanan görev oranını gösterir.</span>
        </div>
      </div>
    </div>
    <EmptyState v-else icon="roadmap" title="Ana hedef tanımlanmamış" description="Yol haritası oluşturmak için ana hedefler (Epic) ekleyebilirsin." />

    <!-- Admin Epic ekleme penceresi -->
    <div
      v-if="epicModal && isAdmin"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      @click.self="epicModal = false"
    >
      <form class="card w-full max-w-md p-6 space-y-4" @submit.prevent="epicKaydet">
        <div class="flex items-start justify-between">
          <div>
            <h3 class="font-display text-lg font-bold text-navy">Yeni Ana Hedef (Epic)</h3>
            <p class="text-xs text-slate-500 mt-0.5">Yol haritasında başlangıç ve bitiş tarihleriyle yer alır.</p>
          </div>
          <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="epicModal = false">
            <DuotoneIcon name="close" class="w-4 h-4" />
          </button>
        </div>

        <div v-if="!projectId">
          <label class="text-xs font-semibold text-slate-600">Proje</label>
          <select v-model="yeniEpic.proje" class="input mt-1">
            <option v-for="p in projeler" :key="p.id" :value="p.id">{{ p.ad }}</option>
          </select>
        </div>

        <div>
          <label class="text-xs font-semibold text-slate-600">Hedef başlığı</label>
          <input v-model="yeniEpic.baslik" class="input mt-1" placeholder="Örn. Uçuş Kontrol ve Telemetri Testleri" required />
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="text-xs font-semibold text-slate-600">Renk</label>
            <select v-model="yeniEpic.renk" class="input mt-1">
              <option v-for="r in Object.keys(renkler)" :key="r" :value="r">{{ r }}</option>
            </select>
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600">Başlangıç</label>
            <input v-model="yeniEpic.baslangic" type="date" class="input mt-1" required />
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600">Bitiş</label>
            <input v-model="yeniEpic.bitis" type="date" class="input mt-1" required />
          </div>
        </div>

        <p v-if="epicHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
          {{ epicHata }}
        </p>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="btn-ghost" @click="epicModal = false">İptal</button>
          <button type="submit" class="btn-primary">Ekle</button>
        </div>
      </form>
    </div>
  </div>
</template>
