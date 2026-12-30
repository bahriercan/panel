<script setup>
import { ref } from 'vue'
import DuotoneIcon from '../DuotoneIcon.vue'
import { useJira } from '../../stores/jira.js'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { kisaTarih, renk, renkler, basHarfler } from '../../lib/format.js'

const { uyeBul } = useClub()

defineProps({
  gorevler: { type: Array, required: true }
})
const emit = defineEmits(['open-issue', 'quick-create'])

const {
  state,
  turBul,
  oncelikBul,
  epicBul,
  geciktiMi,
  gorevTasi,
  sutunEkle,
  sutunYenidenAdlandir,
  sutunSirala,
  sutunSil
} = useJira()

const { isAdmin } = useAuth()

const suruklenenId = ref(null)
const hedefSutunId = ref(null)
const sutunModal = ref(false)
const yeniSutunAd = ref('')
const yeniSutunRenk = ref('blue')

function dragBasla(event, id) {
  suruklenenId.value = id
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', id)
}

function dragBitis() {
  suruklenenId.value = null
  hedefSutunId.value = null
}

function sutunaBirak(event, sutunId) {
  const id = suruklenenId.value || event.dataTransfer.getData('text/plain')
  if (id) gorevTasi(id, sutunId)
  suruklenenId.value = null
  hedefSutunId.value = null
}

function yeniSutunKaydet() {
  if (!yeniSutunAd.value.trim()) return
  sutunEkle(yeniSutunAd.value, yeniSutunRenk.value)
  yeniSutunAd.value = ''
}
</script>

<template>
  <div class="space-y-3">
    <div v-if="isAdmin" class="flex justify-end">
      <button
        type="button"
        class="text-xs font-semibold text-slate-600 hover:text-navy inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 transition"
        @click="sutunModal = true"
      >
        <DuotoneIcon name="sliders" class="w-3.5 h-3.5" />
        <span>Sütunları yönet (Admin)</span>
      </button>
    </div>

    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4 items-start">
      <div
        v-for="sutun in state.sutunlar"
        :key="sutun.id"
        class="rounded-xl border bg-slate-100/80 p-3 flex flex-col min-h-[420px] transition"
        :class="hedefSutunId === sutun.id ? 'border-blue-400 ring-2 ring-blue-200 bg-blue-50/40' : 'border-slate-200'"
        @dragover.prevent="hedefSutunId = sutun.id"
        @dragleave="hedefSutunId === sutun.id && (hedefSutunId = null)"
        @drop.prevent="sutunaBirak($event, sutun.id)"
      >
        <!-- Sütun başlığı -->
        <div class="px-1.5 py-1 flex items-center justify-between gap-2 mb-2.5">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" :class="renk(sutun.renk).dot"></span>
            <h3 class="font-display font-bold text-sm text-navy truncate">{{ sutun.ad }}</h3>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-white border border-slate-200 text-slate-600">
              {{ gorevler.filter((g) => g.durum === sutun.id).length }}
            </span>
          </div>
          <button
            type="button"
            class="w-6 h-6 rounded hover:bg-white text-slate-500 hover:text-navy text-sm font-bold grid place-items-center transition"
            :title="`${sutun.ad} sütununa görev ekle`"
            @click="emit('quick-create', sutun.id)"
          >
            +
          </button>
        </div>

        <!-- Kartlar -->
        <div class="space-y-2.5 flex-1">
          <article
            v-for="g in gorevler.filter((x) => x.durum === sutun.id)"
            :key="g.id"
            draggable="true"
            class="card p-3.5 cursor-grab active:cursor-grabbing hover:border-blue-300 hover:shadow transition select-none"
            :class="suruklenenId === g.id ? 'opacity-45' : ''"
            @dragstart="dragBasla($event, g.id)"
            @dragend="dragBitis"
            @click="emit('open-issue', g.id)"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <DuotoneIcon :name="turBul(g.tur).ikon" class="w-4 h-4 text-[#5A81DB] shrink-0" :title="turBul(g.tur).ad" />
                <span class="font-mono text-[11px] font-semibold text-slate-500">{{ g.kod }}</span>
              </div>
              <span
                class="px-1.5 py-0.5 rounded text-[10px] font-semibold border inline-flex items-center gap-1"
                :class="oncelikBul(g.oncelik).cls"
              >
                <DuotoneIcon :name="oncelikBul(g.oncelik).ikon" class="w-3 h-3" />
                <span>{{ oncelikBul(g.oncelik).ad }}</span>
              </span>
            </div>

            <h4 class="mt-2 text-sm font-semibold text-navy leading-snug">{{ g.baslik }}</h4>

            <div v-if="g.epic && epicBul(g.epic)" class="mt-2">
              <span
                class="inline-block max-w-full truncate px-2 py-0.5 rounded text-[10px] font-semibold border"
                :class="[renk(epicBul(g.epic).renk).bg, renk(epicBul(g.epic).renk).text, renk(epicBul(g.epic).renk).border]"
              >
                {{ epicBul(g.epic).baslik }}
              </span>
            </div>

            <div v-if="g.etiketler?.length" class="mt-2 flex flex-wrap gap-1">
              <span
                v-for="et in g.etiketler.slice(0, 3)"
                :key="et"
                class="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] text-slate-600"
              >
                #{{ et }}
              </span>
            </div>

            <div class="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
              <div class="flex items-center gap-2 flex-wrap">
                <span
                  v-if="g.son_tarih"
                  class="font-mono px-1.5 py-0.5 rounded inline-flex items-center gap-1"
                  :class="geciktiMi(g) ? 'bg-rose-50 text-rose-700 font-semibold' : 'bg-slate-100 text-slate-600'"
                >
                  <DuotoneIcon v-if="geciktiMi(g)" name="warning" class="w-3 h-3" />
                  <span>{{ kisaTarih(g.son_tarih) }}</span>
                </span>
                <span v-if="g.alt_gorevler?.length" class="font-mono text-slate-500 inline-flex items-center gap-1">
                  <DuotoneIcon name="task" class="w-3.5 h-3.5" />
                  <span>{{ g.alt_gorevler.filter((x) => x.tamam).length }}/{{ g.alt_gorevler.length }}</span>
                </span>
                <span v-if="g.yorumlar?.length" class="text-slate-400 inline-flex items-center gap-1">
                  <DuotoneIcon name="comment" class="w-3.5 h-3.5" />
                  <span>{{ g.yorumlar.length }}</span>
                </span>
              </div>

              <div class="flex items-center gap-1.5 shrink-0">
                <span class="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[10px] text-slate-600" title="Efor puanı">
                  {{ g.puan }}p
                </span>
                <span
                  v-if="g.sorumlu && uyeBul(g.sorumlu)"
                  :title="uyeBul(g.sorumlu).ad_soyad"
                  class="w-6 h-6 rounded-full bg-navy text-white text-[10px] font-bold grid place-items-center"
                >
                  {{ basHarfler(uyeBul(g.sorumlu).ad_soyad) }}
                </span>
                <span
                  v-else
                  title="Atanmamış"
                  class="w-6 h-6 rounded-full border border-dashed border-slate-300 text-slate-400 text-[10px] grid place-items-center"
                >
                  ?
                </span>
              </div>
            </div>
          </article>

          <div
            v-if="!gorevler.some((x) => x.durum === sutun.id)"
            class="rounded-lg border border-dashed border-slate-300/80 py-8 text-center text-xs text-slate-400"
          >
            Kartı buraya sürükle
          </div>
        </div>
      </div>
    </div>

    <!-- Admin sütun yönetimi penceresi -->
    <div
      v-if="sutunModal && isAdmin"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      @click.self="sutunModal = false"
    >
      <div class="card w-full max-w-lg p-6 space-y-4">
        <div class="flex items-start justify-between">
          <div>
            <h3 class="font-display text-lg font-bold text-navy">Pano Sütunlarını Yönet</h3>
            <p class="text-xs text-slate-500 mt-0.5">Yalnızca Admin sütun ekleyebilir, sıralayabilir veya silebilir.</p>
          </div>
          <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="sutunModal = false">
            <DuotoneIcon name="close" class="w-4 h-4" />
          </button>
        </div>

        <div class="space-y-2">
          <div
            v-for="(s, idx) in state.sutunlar"
            :key="s.id"
            class="flex items-center gap-2 rounded-lg border border-slate-200 p-2.5"
          >
            <div class="flex gap-1">
              <button
                type="button"
                class="p-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30"
                :disabled="idx === 0"
                @click="sutunSirala(idx, -1)"
              >
                <DuotoneIcon name="chevron-left" class="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                class="p-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30"
                :disabled="idx === state.sutunlar.length - 1"
                @click="sutunSirala(idx, 1)"
              >
                <DuotoneIcon name="chevron-right" class="w-3.5 h-3.5" />
              </button>
            </div>
            <span class="w-2.5 h-2.5 rounded-full shrink-0" :class="renk(s.renk).dot"></span>
            <input
              :value="s.ad"
              class="input !py-1 !text-xs flex-1"
              @change="sutunYenidenAdlandir(s.id, $event.target.value)"
            />
            <button
              type="button"
              class="px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded disabled:opacity-30"
              :disabled="state.sutunlar.length <= 1"
              @click="sutunSil(s.id)"
            >
              Sil
            </button>
          </div>
        </div>

        <form class="flex flex-wrap items-end gap-2 pt-2 border-t border-slate-200" @submit.prevent="yeniSutunKaydet">
          <div class="flex-1 min-w-[160px]">
            <label class="block text-xs font-semibold text-slate-600">Yeni sütun adı</label>
            <input v-model="yeniSutunAd" class="input mt-1 !py-1.5" placeholder="Örn. Saha Testi" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600">Renk</label>
            <select v-model="yeniSutunRenk" class="input mt-1 !py-1.5 !w-auto">
              <option v-for="r in Object.keys(renkler)" :key="r" :value="r">{{ r }}</option>
            </select>
          </div>
          <button type="submit" class="btn-primary !py-1.5">+ Ekle</button>
        </form>
      </div>
    </div>
  </div>
</template>
