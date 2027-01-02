<script setup>
import { ref, computed } from 'vue'
import EmptyState from '../EmptyState.vue'
import DuotoneIcon from '../DuotoneIcon.vue'
import JiraBoardView from './JiraBoardView.vue'
import JiraBacklogView from './JiraBacklogView.vue'
import JiraRoadmapView from './JiraRoadmapView.vue'
import JiraStatsView from './JiraStatsView.vue'
import IssueDetailModal from './IssueDetailModal.vue'
import IssueCreateModal from './IssueCreateModal.vue'
import { useJira } from '../../stores/jira.js'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'

const props = defineProps({
  projectId: { type: String, default: null }
})

const { state, gorevOncelikleri } = useJira()
const { state: authState, canWrite } = useAuth()
const { state: clubState } = useClub()
const projeler = computed(() => clubState.projeler)
const uyeler = computed(() => clubState.uyeler)

const gorunum = ref('pano') // 'pano' | 'backlog' | 'yol_haritasi' | 'istatistik'
const arama = ref('')
const seciliProje = ref('hepsi')
const seciliSorumlu = ref('hepsi')
const seciliOncelik = ref('hepsi')
const seciliSprint = ref('hepsi')
const sadeceBenim = ref(false)

const detayGorevId = ref(null)
const olusturAcik = ref(false)
const olusturVarsayilanDurum = ref('todo')
const olusturVarsayilanSprint = ref(null)

const gorunumler = [
  { id: 'pano', ad: 'Pano (Kanban)', ikon: 'kanban' },
  { id: 'backlog', ad: 'Backlog & Sprint', ikon: 'backlog' },
  { id: 'yol_haritasi', ad: 'Yol Haritası', ikon: 'roadmap' },
  { id: 'istatistik', ad: 'İş Yükü & İstatistik', ikon: 'chart' }
]

const aktifProjeFiltresi = computed(() => (props.projectId ? props.projectId : seciliProje.value))

const uygunSprintler = computed(() =>
  state.sprintler.filter((s) => {
    if (aktifProjeFiltresi.value === 'hepsi') return true
    if (aktifProjeFiltresi.value === 'genel') return false
    return s.proje === aktifProjeFiltresi.value
  })
)

const filtrelenmisGorevler = computed(() => {
  const q = arama.value.trim().toLowerCase()
  return state.gorevler.filter((g) => {
    if (props.projectId && g.proje !== props.projectId) return false
    if (!props.projectId) {
      if (seciliProje.value === 'genel' && g.proje !== null) return false
      if (seciliProje.value !== 'hepsi' && seciliProje.value !== 'genel' && g.proje !== seciliProje.value) return false
    }
    if (sadeceBenim.value && g.sorumlu !== authState.user?.id) return false
    if (seciliSorumlu.value === 'atanmamis' && g.sorumlu) return false
    if (seciliSorumlu.value !== 'hepsi' && seciliSorumlu.value !== 'atanmamis' && g.sorumlu !== seciliSorumlu.value) return false
    if (seciliOncelik.value !== 'hepsi' && g.oncelik !== seciliOncelik.value) return false
    if (gorunum.value === 'pano' && seciliSprint.value !== 'hepsi') {
      if (seciliSprint.value === 'aktif') {
        const sp = state.sprintler.find((s) => s.id === g.sprint)
        if (!sp || sp.durum !== 'aktif') return false
      } else if (g.sprint !== seciliSprint.value) {
        return false
      }
    }
    if (q) {
      const hedefMetin = `${g.kod} ${g.baslik} ${(g.etiketler || []).join(' ')}`.toLowerCase()
      if (!hedefMetin.includes(q)) return false
    }
    return true
  })
})

function yeniGorevAc({ durum = 'todo', sprint = null } = {}) {
  olusturVarsayilanDurum.value = durum
  olusturVarsayilanSprint.value = sprint
  olusturAcik.value = true
}

function filtreleriSifirla() {
  arama.value = ''
  seciliProje.value = 'hepsi'
  seciliSorumlu.value = 'hepsi'
  seciliOncelik.value = 'hepsi'
  seciliSprint.value = 'hepsi'
  sadeceBenim.value = false
}
</script>

<template>
  <div class="space-y-5">
    <!-- Üst görünüm sekmeleri ve + Yeni Görev -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="inline-flex flex-wrap rounded-[10px] border border-[#E2E9F3] bg-white p-1 gap-1 shadow-[0_4px_14px_rgba(19,36,91,0.04)]">
        <button
          v-for="v in gorunumler"
          :key="v.id"
          type="button"
          class="px-3.5 py-2 rounded-[7px] text-xs font-semibold inline-flex items-center gap-2 transition"
          :class="gorunum === v.id ? 'bg-[#13245B] text-white shadow-sm' : 'text-[#4E6188] hover:text-[#13245B] hover:bg-[#EEF2F7]'"
          @click="gorunum = v.id"
        >
          <DuotoneIcon :name="v.ikon" class="w-4 h-4 shrink-0" />
          <span>{{ v.ad }}</span>
        </button>
      </div>

      <button v-if="canWrite" type="button" class="btn-primary !py-2 !px-3.5 !text-xs" @click="yeniGorevAc()">
        + Yeni Görev
      </button>
      <span v-else class="px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
        Salt Okunur · Kulüp Üyesi
      </span>
    </div>

    <!-- Filtre çubuğu -->
    <div class="card p-3.5 flex flex-wrap items-center gap-2.5 text-xs">
      <input
        v-model="arama"
        class="input !py-1.5 !px-3 !text-xs !w-48 sm:!w-56"
        placeholder="Kod veya başlık ara (IHA-2)..."
      />

      <button
        type="button"
        class="px-3 py-1.5 rounded-lg font-semibold border inline-flex items-center gap-1.5 transition"
        :class="sadeceBenim ? 'bg-[#5A81DB] text-white border-[#5A81DB]' : 'bg-white text-slate-600 border-[#D5DFEE] hover:bg-[#F3F6FC]'"
        @click="sadeceBenim = !sadeceBenim"
      >
        <DuotoneIcon name="user" class="w-3.5 h-3.5 shrink-0" />
        <span>Bana atananlar</span>
      </button>

      <select
        v-if="!projectId"
        v-model="seciliProje"
        class="input !py-1.5 !px-2.5 !w-auto !text-xs"
        aria-label="Proje filtresi"
      >
        <option value="hepsi">Tüm projeler</option>
        <option v-for="p in projeler" :key="p.id" :value="p.id">{{ p.ad }} ({{ p.kod }})</option>
        <option value="genel">Genel / Kulüp (KLP)</option>
      </select>

      <select
        v-model="seciliSorumlu"
        class="input !py-1.5 !px-2.5 !w-auto !text-xs"
        aria-label="Sorumlu filtresi"
      >
        <option value="hepsi">Tüm üyeler</option>
        <option value="atanmamis">Atanmamış</option>
        <option v-for="u in uyeler.filter((x) => x.aktif)" :key="u.id" :value="u.id">{{ u.ad_soyad }}</option>
      </select>

      <select
        v-model="seciliOncelik"
        class="input !py-1.5 !px-2.5 !w-auto !text-xs"
        aria-label="Öncelik filtresi"
      >
        <option value="hepsi">Tüm öncelikler</option>
        <option v-for="o in gorevOncelikleri" :key="o.id" :value="o.id">{{ o.ad }}</option>
      </select>

      <select
        v-if="gorunum === 'pano'"
        v-model="seciliSprint"
        class="input !py-1.5 !px-2.5 !w-auto !text-xs"
        aria-label="Sprint filtresi"
      >
        <option value="hepsi">Tüm işler (Sprint + Backlog)</option>
        <option value="aktif">Yalnızca Aktif Sprintler</option>
        <option v-for="sp in uygunSprintler" :key="sp.id" :value="sp.id">{{ sp.ad }}</option>
      </select>

      <button
        v-if="arama || sadeceBenim || seciliProje !== 'hepsi' || seciliSorumlu !== 'hepsi' || seciliOncelik !== 'hepsi' || seciliSprint !== 'hepsi'"
        type="button"
        class="text-xs font-semibold text-blue-700 hover:underline ml-1"
        @click="filtreleriSifirla"
      >
        Temizle
      </button>

      <span class="ml-auto font-mono text-slate-400">{{ filtrelenmisGorevler.length }} görev</span>
    </div>

    <!-- Boş veri durumu (örnek veriler tamamen temizlendiğinde) -->
    <EmptyState
      v-if="!state.gorevler.length"
      icon="kanban"
      title="Henüz görev oluşturulmamış"
      description="İlk görevi açarak Kanban panosunu ve sprint takibini başlatabilirsin."
    >
      <button type="button" class="btn-primary" @click="yeniGorevAc()">+ İlk görevi oluştur</button>
    </EmptyState>

    <!-- Aktif görünüm -->
    <template v-else>
      <JiraBoardView
        v-if="gorunum === 'pano'"
        :gorevler="filtrelenmisGorevler"
        @open-issue="detayGorevId = $event"
        @quick-create="yeniGorevAc({ durum: $event })"
      />

      <JiraBacklogView
        v-else-if="gorunum === 'backlog'"
        :gorevler="filtrelenmisGorevler"
        :project-id="projectId || (seciliProje !== 'hepsi' && seciliProje !== 'genel' ? seciliProje : null)"
        @open-issue="detayGorevId = $event"
        @create-in-sprint="yeniGorevAc({ sprint: $event })"
      />

      <JiraRoadmapView
        v-else-if="gorunum === 'yol_haritasi'"
        :gorevler="filtrelenmisGorevler"
        :project-id="projectId || (seciliProje !== 'hepsi' && seciliProje !== 'genel' ? seciliProje : null)"
        @open-issue="detayGorevId = $event"
      />

      <JiraStatsView
        v-else
        :gorevler="filtrelenmisGorevler"
        @open-issue="detayGorevId = $event"
      />
    </template>

    <!-- Detay ve oluşturma pencereleri -->
    <IssueDetailModal :gorev-id="detayGorevId" @close="detayGorevId = null" />
    <IssueCreateModal
      :open="olusturAcik"
      :default-project-id="projectId || (seciliProje !== 'hepsi' && seciliProje !== 'genel' ? seciliProje : null)"
      :default-status="olusturVarsayilanDurum"
      :default-sprint-id="olusturVarsayilanSprint"
      @close="olusturAcik = false"
    />
  </div>
</template>
