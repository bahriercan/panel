<script setup>
import { ref, computed } from 'vue'
import { RouterLink } from 'vue-router'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import IssueDetailModal from '../../components/jira/IssueDetailModal.vue'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { useJira } from '../../stores/jira.js'
import { gunAy, saat, kisaTarih, renk } from '../../lib/format.js'

const { state } = useAuth()
const { state: clubState, turBul, uyeBul } = useClub()
const { state: jiraState, sutunBul, oncelikBul, tamamlandiMi, geciktiMi, gorevTasi } = useJira()
const base = import.meta.env.BASE_URL

const seciliGorevId = ref(null)

const yaklasanlar = computed(() =>
  clubState.etkinlikler
    .filter((e) => e.durum === 'planlandi')
    .sort((a, b) => new Date(a.baslangic) - new Date(b.baslangic))
    .slice(0, 4)
)

const acikGorevler = computed(() =>
  jiraState.gorevler
    .filter((g) => !tamamlandiMi(g))
    .sort((a, b) => new Date(a.son_tarih || '2099-12-31') - new Date(b.son_tarih || '2099-12-31'))
    .slice(0, 6)
)

const tamamlananSayisi = computed(() => jiraState.gorevler.filter((g) => tamamlandiMi(g)).length)

function hizliTamamla(g) {
  const sonSutun = jiraState.sutunlar[jiraState.sutunlar.length - 1]?.id || 'done'
  const ilkSutun = jiraState.sutunlar[0]?.id || 'todo'
  gorevTasi(g.id, tamamlandiMi(g) ? ilkSutun : sonSutun)
}

const shortcuts = computed(() => [
  { to: '/gorevler', title: 'Görevler & Pano', desc: 'Kanban, sprintler, yol haritası ve iş yükü', icon: '📋', count: jiraState.gorevler.filter((g) => !tamamlandiMi(g)).length },
  { to: '/projeler', title: 'Projeler', desc: 'Proje bölümleri, dokümanlar ve dosyalar', icon: '🚀', count: clubState.projeler.length },
  { to: '/takvim', title: 'Takvim', desc: 'Toplantılar ve tutanak arşivi', icon: '📅', count: clubState.etkinlikler.filter((e) => e.durum === 'planlandi').length },
  { href: 'analiz/', title: 'Analiz', desc: 'TEKNOFEST alan analizleri ve kaynaklar', icon: '📊', count: null }
])
</script>

<template>
  <PageHeader eyebrow="Panel" :title="`Hoş geldin, ${state.user?.ad_soyad || ''}`" description="Kulübün güncel durumu tek bakışta." />
  <div class="container-page pb-12 space-y-8">
    <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <template v-for="s in shortcuts" :key="s.title">
        <component
          :is="s.to ? RouterLink : 'a'"
          v-bind="s.to ? { to: s.to } : { href: base + s.href }"
          class="card p-5 hover:border-blue-300 hover:shadow transition block"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="text-2xl">{{ s.icon }}</div>
            <span
              v-if="s.count !== null"
              class="px-2 py-0.5 rounded-full text-xs font-mono font-semibold bg-slate-100 text-navy"
            >
              {{ s.count }}
            </span>
          </div>
          <div class="mt-3 font-display font-bold text-navy">{{ s.title }}</div>
          <div class="text-xs text-slate-500 mt-1">{{ s.desc }}</div>
        </component>
      </template>
    </div>

    <div class="grid lg:grid-cols-2 gap-6">
      <div>
        <div class="flex items-center justify-between mb-3">
          <h2 class="font-display font-bold text-navy">Yaklaşan toplantılar</h2>
          <RouterLink to="/takvim" class="text-xs font-semibold text-blue-700 hover:underline">Takvime git →</RouterLink>
        </div>

        <div v-if="yaklasanlar.length" class="space-y-2.5">
          <div v-for="e in yaklasanlar" :key="e.id" class="card p-3.5 flex items-center gap-3.5">
            <div class="w-12 shrink-0 rounded-lg bg-slate-100 border border-slate-200 py-1.5 text-center">
              <div class="text-[10px] font-mono font-semibold text-slate-500">{{ gunAy(e.baslangic).ay }}</div>
              <div class="text-lg font-display font-bold text-navy leading-tight">{{ gunAy(e.baslangic).gun }}</div>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="font-semibold text-sm text-navy truncate">{{ e.baslik }}</span>
                <span
                  class="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                  :class="e.gorunurluk === 'herkese_acik' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'"
                >
                  {{ e.gorunurluk === 'herkese_acik' ? 'Herkese açık' : 'Ekip içi' }}
                </span>
              </div>
              <div class="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                <span class="inline-flex items-center gap-1">
                  <span class="w-1.5 h-1.5 rounded-full" :class="renk(turBul(e.tur)?.renk).dot"></span>
                  {{ turBul(e.tur)?.ad || e.tur }}
                </span>
                <span>{{ saat(e.baslangic) }}</span>
                <span v-if="e.yer">📍 {{ e.yer }}</span>
              </div>
            </div>
          </div>
        </div>
        <EmptyState v-else icon="📅" title="Planlanmış toplantı yok" />
      </div>

      <div>
        <div class="flex items-center justify-between mb-3">
          <h2 class="font-display font-bold text-navy">Açık görevler ({{ tamamlananSayisi }}/{{ jiraState.gorevler.length }} bitti)</h2>
          <RouterLink to="/gorevler" class="text-xs font-semibold text-blue-700 hover:underline">Panoyu aç →</RouterLink>
        </div>

        <div v-if="acikGorevler.length" class="space-y-2.5">
          <div
            v-for="g in acikGorevler"
            :key="g.id"
            class="card p-3.5 flex items-start gap-3 hover:border-blue-300 cursor-pointer transition"
            @click="seciliGorevId = g.id"
          >
            <button
              type="button"
              class="mt-0.5 w-5 h-5 rounded border border-slate-300 hover:border-emerald-500 hover:bg-emerald-50 shrink-0 grid place-items-center text-xs transition"
              title="Tamamlandı olarak işaretle"
              @click.stop="hizliTamamla(g)"
            ></button>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="font-mono text-[11px] font-semibold text-slate-500">{{ g.kod }}</span>
                <span class="text-sm font-medium text-navy truncate">{{ g.baslik }}</span>
              </div>
              <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>👤 {{ uyeBul(g.sorumlu)?.ad_soyad || 'Atanmamış' }}</span>
                <span v-if="g.son_tarih" class="font-mono" :class="geciktiMi(g) ? 'text-rose-700 font-semibold' : ''">
                  · {{ geciktiMi(g) ? '⚠ ' : '' }}{{ kisaTarih(g.son_tarih) }}
                </span>
                <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold border" :class="oncelikBul(g.oncelik).cls">
                  {{ oncelikBul(g.oncelik).ad }}
                </span>
                <span class="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-600">
                  {{ sutunBul(g.durum)?.ad }}
                </span>
              </div>
            </div>
          </div>
        </div>
        <EmptyState v-else icon="✅" title="Açık görev yok" description="Yeni görev oluşturmak için Görevler & Pano ekranını açabilirsin." />
      </div>
    </div>

    <IssueDetailModal :gorev-id="seciliGorevId" @close="seciliGorevId = null" />
  </div>
</template>
