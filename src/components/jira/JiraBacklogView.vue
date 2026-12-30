<script setup>
import { ref, reactive, computed } from 'vue'
import DuotoneIcon from '../DuotoneIcon.vue'
import { useJira } from '../../stores/jira.js'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { kisaTarih, basHarfler } from '../../lib/format.js'

const { state: clubState, uyeBul, projeBul } = useClub()
const projeler = computed(() => clubState.projeler)

const props = defineProps({
  gorevler: { type: Array, required: true },
  projectId: { type: String, default: null }
})
const emit = defineEmits(['open-issue', 'create-in-sprint'])

const {
  state,
  sutunBul,
  turBul,
  oncelikBul,
  tamamlandiMi,
  geciktiMi,
  gorevTasi,
  sprintOlustur,
  sprintDurumGuncelle,
  sprintSil
} = useJira()

const { isAdmin } = useAuth()

const kapaliBolumler = ref({})
const sprintModal = ref(false)
const yeniSprint = reactive({
  proje: props.projectId || '',
  ad: '',
  hedef: '',
  baslangic: new Date().toISOString().slice(0, 10),
  bitis: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
})
const sprintHata = ref('')

const gorunenSprintler = computed(() => {
  const sira = { aktif: 0, planlandi: 1, tamamlandi: 2 }
  return state.sprintler
    .filter((s) => !props.projectId || s.proje === props.projectId)
    .sort((a, b) => (sira[a.durum] ?? 9) - (sira[b.durum] ?? 9))
})

const backlogGorevleri = computed(() => props.gorevler.filter((g) => !g.sprint))

function sprintGorevleri(sprintId) {
  return props.gorevler.filter((g) => g.sprint === sprintId)
}

function sprintYuzde(sprintId) {
  const list = sprintGorevleri(sprintId)
  if (!list.length) return 0
  return Math.round((list.filter((g) => tamamlandiMi(g)).length / list.length) * 100)
}

function bolumDegistir(key) {
  kapaliBolumler.value[key] = !kapaliBolumler.value[key]
}

async function sprintKaydet() {
  sprintHata.value = ''
  if (!yeniSprint.ad.trim()) return
  const hedefProje = props.projectId || yeniSprint.proje || projeler.value[0]?.id
  if (!hedefProje) {
    sprintHata.value = 'Önce Projeler sayfasından bir proje oluşturmalısın.'
    return
  }
  try {
    await sprintOlustur({
      proje: hedefProje,
      ad: yeniSprint.ad,
      hedef: yeniSprint.hedef,
      baslangic: yeniSprint.baslangic,
      bitis: yeniSprint.bitis
    })
    yeniSprint.ad = ''
    yeniSprint.hedef = ''
    sprintModal.value = false
  } catch (e) {
    sprintHata.value = e.message
  }
}

const durumRozeti = {
  aktif: { ad: 'Aktif Sprint', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  planlandi: { ad: 'Planlandı', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  tamamlandi: { ad: 'Tamamlandı', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
}
</script>

<template>
  <div class="space-y-5">
    <div v-if="isAdmin" class="flex justify-end">
      <button type="button" class="btn-ghost !py-1.5 !px-3 !text-xs" @click="sprintModal = true">
        + Yeni Sprint / Dönem (Admin)
      </button>
    </div>

    <!-- Sprint panelleri -->
    <section
      v-for="sp in gorunenSprintler"
      :key="sp.id"
      class="card overflow-hidden"
    >
      <div class="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="font-display font-bold text-navy text-left hover:text-blue-700 inline-flex items-center gap-1.5"
              @click="bolumDegistir(sp.id)"
            >
              <DuotoneIcon :name="kapaliBolumler[sp.id] ? 'chevron-right' : 'chevron-down'" class="w-3.5 h-3.5 text-slate-400" />
              <span>{{ sp.ad }}</span>
            </button>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border" :class="durumRozeti[sp.durum]?.cls">
              {{ durumRozeti[sp.durum]?.ad }}
            </span>
            <span v-if="!projectId && projeBul(sp.proje)" class="px-2 py-0.5 rounded text-[11px] bg-white border border-slate-200 text-slate-600">
              {{ projeBul(sp.proje).ad }}
            </span>
            <span class="text-xs font-mono text-slate-400">
              {{ kisaTarih(sp.baslangic) }} – {{ kisaTarih(sp.bitis) }}
            </span>
          </div>
          <p v-if="sp.hedef" class="text-xs text-slate-500 mt-1">Hedef: {{ sp.hedef }}</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-2 mr-1">
            <div class="w-24 h-2 rounded-full bg-slate-200 overflow-hidden">
              <div class="h-full bg-emerald-500 transition-all" :style="{ width: sprintYuzde(sp.id) + '%' }"></div>
            </div>
            <span class="text-xs font-mono text-slate-600">
              {{ sprintGorevleri(sp.id).filter((g) => tamamlandiMi(g)).length }}/{{ sprintGorevleri(sp.id).length }}
            </span>
          </div>

          <button
            type="button"
            class="px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-navy"
            @click="emit('create-in-sprint', sp.id)"
          >
            + Görev
          </button>

          <template v-if="isAdmin">
            <button
              v-if="sp.durum === 'planlandi'"
              type="button"
              class="px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white"
              @click="sprintDurumGuncelle(sp.id, 'aktif')"
            >
              Başlat
            </button>
            <button
              v-if="sp.durum === 'aktif'"
              type="button"
              class="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
              title="Tamamlanmamış işler Backlog'a aktarılır"
              @click="sprintDurumGuncelle(sp.id, 'tamamlandi')"
            >
              Sprinti tamamla
            </button>
            <button
              type="button"
              class="px-2 py-1 rounded-md text-xs text-rose-700 hover:bg-rose-50"
              title="Sprinti sil"
              @click="sprintSil(sp.id)"
            >
              Sil
            </button>
          </template>
        </div>
      </div>

      <div v-if="!kapaliBolumler[sp.id]" class="divide-y divide-slate-100">
        <div
          v-for="g in sprintGorevleri(sp.id)"
          :key="g.id"
          class="px-4 py-3 flex flex-wrap items-center gap-3 hover:bg-slate-50 cursor-pointer transition"
          @click="emit('open-issue', g.id)"
        >
          <DuotoneIcon :name="turBul(g.tur).ikon" class="w-4 h-4 text-[#5A81DB] shrink-0" :title="turBul(g.tur).ad" />
          <span class="font-mono text-xs font-semibold text-slate-500 w-16 shrink-0">{{ g.kod }}</span>
          <span class="text-sm font-medium text-navy flex-1 min-w-[200px]" :class="tamamlandiMi(g) ? 'line-through text-slate-400' : ''">
            {{ g.baslik }}
          </span>

          <span
            v-if="g.son_tarih"
            class="text-[11px] font-mono px-2 py-0.5 rounded"
            :class="geciktiMi(g) ? 'bg-rose-50 text-rose-700 font-semibold' : 'text-slate-400'"
          >
            {{ kisaTarih(g.son_tarih) }}
          </span>

          <span class="px-2 py-0.5 rounded text-[10px] font-semibold border" :class="oncelikBul(g.oncelik).cls">
            {{ oncelikBul(g.oncelik).ad }}
          </span>

          <select
            :value="g.durum"
            class="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700"
            @click.stop
            @change="gorevTasi(g.id, $event.target.value)"
          >
            <option v-for="s in state.sutunlar" :key="s.id" :value="s.id">{{ s.ad }}</option>
          </select>

          <button
            type="button"
            class="text-[11px] text-slate-400 hover:text-navy px-1.5"
            title="Backlog'a geri gönder"
            @click.stop="gorevTasi(g.id, undefined, null)"
          >
            → Backlog
          </button>

          <span class="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[10px] text-slate-600">{{ g.puan }}p</span>

          <span
            v-if="g.sorumlu && uyeBul(g.sorumlu)"
            :title="uyeBul(g.sorumlu).ad_soyad"
            class="w-6 h-6 rounded-full bg-navy text-white text-[10px] font-bold grid place-items-center shrink-0"
          >
            {{ basHarfler(uyeBul(g.sorumlu).ad_soyad) }}
          </span>
        </div>

        <div v-if="!sprintGorevleri(sp.id).length" class="py-8 text-center text-xs text-slate-400">
          Bu sprintte henüz görev yok. Aşağıdaki Backlog listesinden görev aktarabilirsin.
        </div>
      </div>
    </section>

    <!-- Backlog paneli -->
    <section class="card overflow-hidden">
      <div class="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <h3 class="font-display font-bold text-navy">Backlog (Havuz)</h3>
          <span class="px-2 py-0.5 rounded-full text-xs font-mono bg-white border border-slate-200 text-slate-600">
            {{ backlogGorevleri.length }} görev
          </span>
        </div>
        <button
          type="button"
          class="px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-navy"
          @click="emit('create-in-sprint', null)"
        >
          + Backlog'a ekle
        </button>
      </div>

      <div v-if="backlogGorevleri.length" class="divide-y divide-slate-100">
        <div
          v-for="g in backlogGorevleri"
          :key="g.id"
          class="px-4 py-3 flex flex-wrap items-center gap-3 hover:bg-slate-50 cursor-pointer transition"
          @click="emit('open-issue', g.id)"
        >
          <DuotoneIcon :name="turBul(g.tur).ikon" class="w-4 h-4 text-[#5A81DB] shrink-0" />
          <span class="font-mono text-xs font-semibold text-slate-500 w-16 shrink-0">{{ g.kod }}</span>
          <span class="text-sm font-medium text-navy flex-1 min-w-[200px]">{{ g.baslik }}</span>

          <span class="px-2 py-0.5 rounded text-[10px] font-semibold border" :class="oncelikBul(g.oncelik).cls">
            {{ oncelikBul(g.oncelik).ad }}
          </span>

          <span class="text-xs text-slate-500">{{ sutunBul(g.durum)?.ad }}</span>

          <select
            v-if="gorunenSprintler.length"
            :value="''"
            class="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-blue-700 font-semibold"
            @click.stop
            @change="gorevTasi(g.id, undefined, $event.target.value || null)"
          >
            <option value="">Sprinte taşı…</option>
            <option
              v-for="sp in gorunenSprintler.filter((x) => x.durum !== 'tamamlandi')"
              :key="sp.id"
              :value="sp.id"
            >
              → {{ sp.ad }}
            </option>
          </select>

          <span class="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[10px] text-slate-600">{{ g.puan }}p</span>
        </div>
      </div>
      <div v-else class="py-8 text-center text-xs text-slate-400">
        Backlog boş — tüm işler sprintlere planlanmış.
      </div>
    </section>

    <!-- Admin yeni sprint modalı -->
    <div
      v-if="sprintModal && isAdmin"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      @click.self="sprintModal = false"
    >
      <form class="card w-full max-w-md p-6 space-y-4" @submit.prevent="sprintKaydet">
        <div class="flex items-start justify-between">
          <div>
            <h3 class="font-display text-lg font-bold text-navy">Yeni Sprint / Dönem</h3>
            <p class="text-xs text-slate-500 mt-0.5">2 haftalık çalışma dönemi veya rapor hedefi tanımla.</p>
          </div>
          <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="sprintModal = false">
            <DuotoneIcon name="close" class="w-4 h-4" />
          </button>
        </div>

        <div v-if="!projectId">
          <label class="text-xs font-semibold text-slate-600">Proje</label>
          <select v-model="yeniSprint.proje" class="input mt-1">
            <option v-for="p in projeler" :key="p.id" :value="p.id">{{ p.ad }}</option>
          </select>
        </div>

        <div>
          <label class="text-xs font-semibold text-slate-600">Sprint adı</label>
          <input v-model="yeniSprint.ad" class="input mt-1" placeholder="Örn. Sprint 4 — Kritik Tasarım Raporu" required />
        </div>

        <div>
          <label class="text-xs font-semibold text-slate-600">Sprint hedefi</label>
          <textarea v-model="yeniSprint.hedef" rows="2" class="input mt-1" placeholder="Bu sprint sonunda neyi tamamlamış olacağız?"></textarea>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-xs font-semibold text-slate-600">Başlangıç</label>
            <input v-model="yeniSprint.baslangic" type="date" class="input mt-1" required />
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600">Bitiş</label>
            <input v-model="yeniSprint.bitis" type="date" class="input mt-1" required />
          </div>
        </div>

        <p v-if="sprintHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
          {{ sprintHata }}
        </p>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="btn-ghost" @click="sprintModal = false">İptal</button>
          <button type="submit" class="btn-primary">Oluştur</button>
        </div>
      </form>
    </div>
  </div>
</template>
