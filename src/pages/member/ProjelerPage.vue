<script setup>
import { ref, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import JiraWorkspace from '../../components/jira/JiraWorkspace.vue'
import { useAuth } from '../../stores/auth.js'
import { useJira } from '../../stores/jira.js'
import {
  projeler,
  dokumanlar,
  etkinlikler,
  klasorBul,
  turBul,
  uyeBul
} from '../../data/ornek.js'
import { tarih, renk, basHarfler } from '../../lib/format.js'

const { isAdmin } = useAuth()
const { state: jiraState, tamamlandiMi } = useJira()

const seciliProjeId = ref(null)
const aktifSekme = ref('gorevler')

const seciliProje = computed(() => projeler.find((p) => p.id === seciliProjeId.value) || null)

function projeGorevleri(projeId) {
  return jiraState.gorevler.filter((g) => g.proje === projeId)
}

function projeIlerleme(proje) {
  const isler = projeGorevleri(proje.id)
  if (!isler.length) return proje.ilerleme || 0
  return Math.round((isler.filter((g) => tamamlandiMi(g)).length / isler.length) * 100)
}

const projeDokumanlari = computed(() =>
  seciliProje.value ? dokumanlar.filter((d) => d.proje === seciliProje.value.id) : []
)

const projeEtkinlikleri = computed(() =>
  seciliProje.value
    ? etkinlikler
        .filter((e) => e.proje === seciliProje.value.id)
        .sort((a, b) => new Date(b.baslangic) - new Date(a.baslangic))
    : []
)

const projeUyeleri = computed(() =>
  seciliProje.value
    ? seciliProje.value.uyeler.map((id) => uyeBul(id)).filter(Boolean)
    : []
)

function projeAc(id) {
  seciliProjeId.value = id
  aktifSekme.value = 'gorevler'
}
</script>

<template>
  <!-- Proje detay görünümü -->
  <template v-if="seciliProje">
    <div class="container-page pt-8 pb-6">
      <button
        type="button"
        class="text-xs font-semibold text-slate-500 hover:text-navy inline-flex items-center gap-1 mb-4"
        @click="seciliProjeId = null"
      >
        ← Tüm projelere dön
      </button>

      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2 py-0.5 rounded-md bg-navy text-white font-mono text-[11px] font-semibold">
              {{ seciliProje.kod }}
            </span>
            <span
              class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
              :class="[renk(seciliProje.renk).bg, renk(seciliProje.renk).text, renk(seciliProje.renk).border]"
            >
              {{ seciliProje.alan }}
            </span>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-100 text-slate-600">{{ seciliProje.sezon }}</span>
            <span
              v-if="!seciliProje.public"
              class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200"
            >
              Gizli (yalnızca üyelere)
            </span>
          </div>
          <h1 class="mt-2 font-display text-2xl sm:text-3xl font-bold text-navy tracking-tight">{{ seciliProje.ad }}</h1>
          <p class="mt-1.5 text-sm text-slate-500 max-w-2xl">{{ seciliProje.ozet }}</p>
        </div>

        <div class="card px-4 py-3 min-w-[180px]">
          <div class="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Görev ilerlemesi</span>
            <span class="font-mono font-semibold text-navy">%{{ projeIlerleme(seciliProje) }}</span>
          </div>
          <div class="h-2 rounded-full bg-slate-100 overflow-hidden">
            <div class="h-full rounded-full transition-all" :class="renk(seciliProje.renk).solid" :style="{ width: projeIlerleme(seciliProje) + '%' }"></div>
          </div>
        </div>
      </div>

      <div class="mt-6 border-b border-slate-200 flex flex-wrap gap-6 text-sm">
        <button
          type="button"
          class="pb-3 font-semibold border-b-2 transition"
          :class="aktifSekme === 'gorevler' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
          @click="aktifSekme = 'gorevler'"
        >
          Görevler & Pano ({{ projeGorevleri(seciliProje.id).length }})
        </button>
        <button
          type="button"
          class="pb-3 font-semibold border-b-2 transition"
          :class="aktifSekme === 'dokumanlar' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
          @click="aktifSekme = 'dokumanlar'"
        >
          Dokümanlar ({{ projeDokumanlari.length }})
        </button>
        <button
          type="button"
          class="pb-3 font-semibold border-b-2 transition"
          :class="aktifSekme === 'toplantilar' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
          @click="aktifSekme = 'toplantilar'"
        >
          Toplantılar ({{ projeEtkinlikleri.length }})
        </button>
        <button
          type="button"
          class="pb-3 font-semibold border-b-2 transition"
          :class="aktifSekme === 'uyeler' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
          @click="aktifSekme = 'uyeler'"
        >
          Üyeler ({{ projeUyeleri.length }})
        </button>
      </div>
    </div>

    <div class="container-page pb-12">
      <!-- Görevler & Jira Panosu -->
      <div v-if="aktifSekme === 'gorevler'">
        <JiraWorkspace :project-id="seciliProje.id" />
      </div>

      <!-- Dokümanlar -->
      <div v-else-if="aktifSekme === 'dokumanlar'">
        <div v-if="projeDokumanlari.length" class="space-y-3">
          <article v-for="d in projeDokumanlari" :key="d.id" class="card p-5">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                class="px-2 py-0.5 rounded-full font-semibold border"
                :class="[renk(klasorBul(d.klasor)?.renk).bg, renk(klasorBul(d.klasor)?.renk).text, renk(klasorBul(d.klasor)?.renk).border]"
              >
                {{ klasorBul(d.klasor)?.ad || d.klasor }}
              </span>
              <span class="text-slate-400">{{ tarih(d.tarih) }} · {{ uyeBul(d.yazar)?.ad_soyad || '—' }}</span>
            </div>
            <h3 class="mt-2 font-display font-bold text-navy">{{ d.baslik }}</h3>
            <p class="mt-1 text-sm text-slate-600">{{ d.ozet }}</p>
            <div v-if="d.dosyalar?.length || d.link" class="mt-3 flex flex-wrap gap-2">
              <span
                v-for="f in d.dosyalar"
                :key="f.ad"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-xs text-slate-700 border border-slate-200"
              >
                📎 {{ f.ad }} <span class="text-slate-400">({{ f.boyut }})</span>
              </span>
              <a
                v-if="d.link"
                :href="d.link"
                target="_blank"
                rel="noopener"
                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200 hover:bg-blue-100"
              >
                ↗ Bağlantı
              </a>
            </div>
          </article>
        </div>
        <EmptyState v-else icon="📄" title="Doküman yok" description="Bu proje için henüz doküman eklenmemiş." />
      </div>

      <!-- Toplantılar -->
      <div v-else-if="aktifSekme === 'toplantilar'">
        <div v-if="projeEtkinlikleri.length" class="space-y-3">
          <article v-for="e in projeEtkinlikleri" :key="e.id" class="card p-5">
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="font-mono text-slate-500">{{ tarih(e.baslangic) }}</span>
              <span
                class="px-2 py-0.5 rounded-full text-[11px] font-semibold border"
                :class="[renk(turBul(e.tur)?.renk).bg, renk(turBul(e.tur)?.renk).text, renk(turBul(e.tur)?.renk).border]"
              >
                {{ turBul(e.tur)?.ad || e.tur }}
              </span>
              <span
                class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                :class="e.durum === 'yapildi' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'"
              >
                {{ e.durum === 'yapildi' ? 'Yapıldı' : 'Planlandı' }}
              </span>
            </div>
            <h3 class="mt-2 font-display font-bold text-navy">{{ e.baslik }}</h3>
            <p v-if="e.notlar" class="mt-1.5 text-sm text-slate-600">{{ e.notlar }}</p>
            <div v-if="e.kararlar?.length" class="mt-3 pt-3 border-t border-slate-100">
              <div class="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">Alınan kararlar</div>
              <ul class="list-disc list-inside text-sm text-slate-700 space-y-0.5">
                <li v-for="k in e.kararlar" :key="k">{{ k }}</li>
              </ul>
            </div>
          </article>
        </div>
        <EmptyState v-else icon="📅" title="Toplantı yok" description="Bu projeye bağlı etkinlik veya toplantı bulunmuyor." />
      </div>

      <!-- Üyeler -->
      <div v-else>
        <div v-if="projeUyeleri.length" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="u in projeUyeleri" :key="u.id" class="card p-4 flex items-center gap-3">
            <span class="w-10 h-10 rounded-full bg-navy text-white text-xs font-bold grid place-items-center shrink-0">
              {{ basHarfler(u.ad_soyad) }}
            </span>
            <div class="min-w-0">
              <div class="font-semibold text-sm text-navy truncate">{{ u.ad_soyad }}</div>
              <div class="text-xs text-slate-500">{{ u.ekip }} · @{{ u.kullanici_adi }}</div>
            </div>
          </div>
        </div>
        <EmptyState v-else icon="👥" title="Üye atanmamış" />
      </div>
    </div>
  </template>

  <!-- Proje listesi görünümü -->
  <template v-else>
    <PageHeader eyebrow="Üye alanı" title="Projeler" description="Her projenin kendi bölümü: Kanban görev panosu, sprintler, dokümanlar ve toplantılar.">
      <template #actions>
        <button v-if="isAdmin" type="button" class="btn-primary" disabled title="Supabase bağlantısında aktif olacak">+ Yeni proje</button>
      </template>
    </PageHeader>
    <div class="container-page pb-12">
      <div v-if="projeler.length" class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="p in projeler"
          :key="p.id"
          type="button"
          class="card p-6 text-left flex flex-col hover:border-blue-300 hover:shadow transition"
          @click="projeAc(p.id)"
        >
          <div class="flex flex-wrap items-center gap-2 w-full">
            <span class="px-2 py-0.5 rounded bg-navy text-white font-mono text-[11px] font-semibold">
              {{ p.kod }}
            </span>
            <span
              class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
              :class="[renk(p.renk).bg, renk(p.renk).text, renk(p.renk).border]"
            >
              {{ p.alan }}
            </span>
            <span class="text-xs font-mono text-slate-400">{{ p.sezon }}</span>
            <span
              v-if="!p.public"
              class="ml-auto px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200"
            >
              Gizli
            </span>
          </div>

          <h2 class="mt-3 font-display text-lg font-bold text-navy">{{ p.ad }}</h2>
          <p class="mt-1.5 text-sm text-slate-500 flex-1">{{ p.ozet }}</p>

          <div class="mt-4 w-full">
            <div class="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Görev ilerlemesi</span>
              <span class="font-mono font-semibold text-navy">%{{ projeIlerleme(p) }}</span>
            </div>
            <div class="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div class="h-full rounded-full transition-all" :class="renk(p.renk).solid" :style="{ width: projeIlerleme(p) + '%' }"></div>
            </div>
          </div>

          <div class="mt-4 pt-3 border-t border-slate-100 w-full flex items-center justify-between text-xs text-slate-500">
            <span>{{ projeGorevleri(p.id).length }} görev · {{ dokumanlar.filter((d) => d.proje === p.id).length }} doküman</span>
            <span class="font-semibold text-blue-700">Panoyu aç →</span>
          </div>
        </button>
      </div>
      <EmptyState v-else icon="🚀" title="Henüz proje yok" description="Proje kararı verildiğinde admin buradan yeni bir proje bölümü açabilecek." />
    </div>
  </template>
</template>
