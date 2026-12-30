<script setup>
import { ref, reactive, computed, watch } from 'vue'
import DuotoneIcon from '../DuotoneIcon.vue'
import { useJira } from '../../stores/jira.js'
import { useClub } from '../../stores/club.js'

const { state: clubState } = useClub()
const projeler = computed(() => clubState.projeler)
const uyeler = computed(() => clubState.uyeler)
const hata = ref('')
const kaydediliyor = ref(false)

const props = defineProps({
  open: { type: Boolean, default: false },
  defaultProjectId: { type: String, default: null },
  defaultStatus: { type: String, default: '' },
  defaultSprintId: { type: String, default: null },
  defaultTur: { type: String, default: '' },
  defaultDueDate: { type: String, default: '' }
})
const emit = defineEmits(['close', 'created'])

const { state, gorevTurleri, gorevOncelikleri, gorevOlustur } = useJira()

const form = reactive({
  proje: props.defaultProjectId || 'p1',
  baslik: '',
  aciklama: '',
  tur: 'gorev',
  oncelik: 'orta',
  durum: 'todo',
  sorumlu: '',
  sprint: '',
  epic: '',
  son_tarih: '',
  puan: 3,
  etiketMetni: ''
})

watch(
  () => props.open,
  (acik) => {
    if (acik) {
      form.proje = props.defaultProjectId !== null ? props.defaultProjectId : (projeler.value[0]?.id || '')
      form.durum = props.defaultStatus || state.sutunlar[0]?.id || 'todo'
      form.sprint = props.defaultSprintId || ''
      form.tur = props.defaultTur || 'gorev'
      form.son_tarih = props.defaultDueDate || ''
      form.epic = ''
      form.baslik = ''
      form.aciklama = ''
      form.etiketMetni = ''
    }
  }
)

const uygunSprintler = computed(() =>
  state.sprintler.filter((s) => !form.proje || s.proje === form.proje)
)

const uygunEpicler = computed(() =>
  state.epicler.filter((e) => !form.proje || e.proje === form.proje)
)

async function kaydet() {
  if (!form.baslik.trim()) return
  hata.value = ''
  kaydediliyor.value = true
  try {
    const etiketler = form.etiketMetni
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const yeni = await gorevOlustur({
      proje: form.proje || null,
      baslik: form.baslik,
      aciklama: form.aciklama,
      tur: form.tur,
      oncelik: form.oncelik,
      durum: form.durum,
      sorumlu: form.sorumlu || null,
      sprint: form.sprint || null,
      epic: form.epic || null,
      son_tarih: form.son_tarih,
      puan: form.puan,
      etiketler
    })
    emit('created', yeni)
    emit('close')
  } catch (e) {
    hata.value = e.message
  } finally {
    kaydediliyor.value = false
  }
}
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    @click.self="emit('close')"
    @keydown.esc="emit('close')"
  >
    <form class="card w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4" @submit.prevent="kaydet">
      <div class="flex items-start justify-between">
        <div>
          <h2 class="font-display text-lg font-bold text-navy">Yeni Görev Oluştur</h2>
          <p class="text-xs text-slate-500 mt-0.5">Seçilen projeye göre görev kodu (örn. IHA-9) otomatik verilir.</p>
        </div>
        <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="emit('close')">
          <DuotoneIcon name="close" class="w-4 h-4" />
        </button>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="text-xs font-semibold text-slate-600">Proje</label>
          <select v-model="form.proje" class="input mt-1" :disabled="defaultProjectId !== null">
            <option value="">Genel / Kulüp (KLP)</option>
            <option v-for="p in projeler" :key="p.id" :value="p.id">{{ p.ad }} ({{ p.kod }})</option>
          </select>
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Tür</label>
          <select v-model="form.tur" class="input mt-1">
            <option v-for="t in gorevTurleri" :key="t.id" :value="t.id">{{ t.ad }}</option>
          </select>
        </div>
      </div>

      <div>
        <label class="text-xs font-semibold text-slate-600">Görev başlığı</label>
        <input v-model="form.baslik" class="input mt-1" placeholder="Örn. İniş takımı şok testi düzeneği" required />
      </div>

      <div>
        <label class="text-xs font-semibold text-slate-600">Açıklama</label>
        <textarea v-model="form.aciklama" rows="3" class="input mt-1" placeholder="Yapılacak işin kapsamı ve kabul kriterleri..."></textarea>
      </div>

      <div class="grid sm:grid-cols-3 gap-3">
        <div>
          <label class="text-xs font-semibold text-slate-600">Durum</label>
          <select v-model="form.durum" class="input mt-1">
            <option v-for="s in state.sutunlar" :key="s.id" :value="s.id">{{ s.ad }}</option>
          </select>
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Öncelik</label>
          <select v-model="form.oncelik" class="input mt-1">
            <option v-for="o in gorevOncelikleri" :key="o.id" :value="o.id">{{ o.ad }}</option>
          </select>
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Sorumlu</label>
          <select v-model="form.sorumlu" class="input mt-1">
            <option value="">Atanmamış</option>
            <option v-for="u in uyeler.filter((x) => x.aktif)" :key="u.id" :value="u.id">{{ u.ad_soyad }}</option>
          </select>
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="text-xs font-semibold text-slate-600">Sprint</label>
          <select v-model="form.sprint" class="input mt-1">
            <option value="">Backlog (Sprint yok)</option>
            <option v-for="sp in uygunSprintler" :key="sp.id" :value="sp.id">{{ sp.ad }}</option>
          </select>
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Ana Hedef (Epic)</label>
          <select v-model="form.epic" class="input mt-1">
            <option value="">Seçilmedi</option>
            <option v-for="ep in uygunEpicler" :key="ep.id" :value="ep.id">{{ ep.kod }} — {{ ep.baslik }}</option>
          </select>
        </div>
      </div>

      <div class="grid sm:grid-cols-3 gap-3">
        <div>
          <label class="text-xs font-semibold text-slate-600">Son tarih</label>
          <input v-model="form.son_tarih" type="date" class="input mt-1" />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Efor puanı</label>
          <select v-model="form.puan" class="input mt-1 font-mono">
            <option v-for="pt in [1, 2, 3, 5, 8, 13]" :key="pt" :value="pt">{{ pt }} puan</option>
          </select>
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Etiketler (virgülle)</label>
          <input v-model="form.etiketMetni" class="input mt-1" placeholder="CAD, Test" />
        </div>
      </div>

      <div class="flex justify-end gap-2 pt-2 border-t border-slate-200">
        <button type="button" class="btn-ghost" @click="emit('close')">İptal</button>
        <button type="submit" class="btn-primary">Görevi oluştur</button>
      </div>
    </form>
  </div>
</template>
