<script setup>
import { ref, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import { dokumanlar, dokumanKlasorleri, klasorBul, uyeBul } from '../../data/ornek.js'
import { tarih, renk } from '../../lib/format.js'

const seciliKlasor = ref('hepsi')

const genelDokumanlar = computed(() =>
  dokumanlar
    .filter((d) => d.proje === null)
    .sort((a, b) => new Date(b.tarih) - new Date(a.tarih))
)

const filtrelenmis = computed(() =>
  seciliKlasor.value === 'hepsi'
    ? genelDokumanlar.value
    : genelDokumanlar.value.filter((d) => d.klasor === seciliKlasor.value)
)
</script>

<template>
  <PageHeader eyebrow="Üye alanı" title="Genel / Kulüp" description="Projelerden bağımsız kulüp dokümanları, notlar ve dosyalar.">
    <template #actions>
      <button type="button" class="btn-primary" disabled title="6. adımda aktif olacak">+ Doküman</button>
    </template>
  </PageHeader>
  <div class="container-page pb-12 space-y-6">
    <div v-if="genelDokumanlar.length" class="flex flex-wrap gap-2">
      <button
        type="button"
        class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition"
        :class="seciliKlasor === 'hepsi' ? 'bg-navy text-white border-navy' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'"
        @click="seciliKlasor = 'hepsi'"
      >
        Tümü ({{ genelDokumanlar.length }})
      </button>
      <button
        v-for="k in dokumanKlasorleri"
        :key="k.id"
        type="button"
        class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition"
        :class="seciliKlasor === k.id ? 'bg-navy text-white border-navy' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'"
        @click="seciliKlasor = k.id"
      >
        {{ k.ad }}
      </button>
    </div>

    <div v-if="filtrelenmis.length" class="space-y-3">
      <article v-for="d in filtrelenmis" :key="d.id" class="card p-5">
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
        <div v-if="d.dosyalar?.length" class="mt-3 flex flex-wrap gap-2">
          <span
            v-for="f in d.dosyalar"
            :key="f.ad"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-xs text-slate-700 border border-slate-200"
          >
            📎 {{ f.ad }} <span class="text-slate-400">({{ f.boyut }})</span>
          </span>
        </div>
      </article>
    </div>
    <EmptyState
      v-else
      icon="🗂️"
      :title="genelDokumanlar.length ? 'Bu klasörde doküman yok' : 'Henüz doküman yok'"
    />
  </div>
</template>
