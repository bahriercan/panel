<script setup>
import { ref, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import {
  etkinlikTurleri,
  dokumanKlasorleri,
  duyuruKategorileri
} from '../../data/ornek.js'
import { renk, renkler } from '../../lib/format.js'

const sekme = ref('etkinlik')
const yeniAd = ref('')
const yeniRenk = ref('blue')

const listeler = ref({
  etkinlik: etkinlikTurleri.map((x) => ({ ...x })),
  dokuman: dokumanKlasorleri.map((x) => ({ ...x })),
  duyuru: duyuruKategorileri.map((x) => ({ ...x }))
})

const sekmeler = [
  { id: 'etkinlik', ad: 'Etkinlik Türleri' },
  { id: 'dokuman', ad: 'Doküman Klasörleri' },
  { id: 'duyuru', ad: 'Duyuru Kategorileri' }
]

const aktifListe = computed(() => listeler.value[sekme.value])
const renkSecenekleri = Object.keys(renkler)

function ekle() {
  const ad = yeniAd.value.trim()
  if (!ad) return
  listeler.value[sekme.value].push({
    id: 'yeni-' + Date.now(),
    ad,
    renk: yeniRenk.value
  })
  yeniAd.value = ''
}

function sil(id) {
  listeler.value[sekme.value] = listeler.value[sekme.value].filter((x) => x.id !== id)
}

function tasi(idx, yon) {
  const arr = listeler.value[sekme.value]
  const hedef = idx + yon
  if (hedef < 0 || hedef >= arr.length) return
  const kopya = [...arr]
  ;[kopya[idx], kopya[hedef]] = [kopya[hedef], kopya[idx]]
  listeler.value[sekme.value] = kopya
}
</script>

<template>
  <PageHeader eyebrow="Yönetim" title="Kategoriler" description="Doküman klasörleri, etkinlik türleri ve duyuru kategorilerini tek yerden yönet. (Önizleme)" />

  <div class="container-page pb-12 space-y-6">
    <div class="border-b border-slate-200 flex flex-wrap gap-6 text-sm">
      <button
        v-for="s in sekmeler"
        :key="s.id"
        type="button"
        class="pb-3 font-semibold border-b-2 transition"
        :class="sekme === s.id ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
        @click="sekme = s.id"
      >
        {{ s.ad }} ({{ listeler[s.id].length }})
      </button>
    </div>

    <form class="card p-4 flex flex-wrap items-end gap-3" @submit.prevent="ekle">
      <div class="flex-1 min-w-[200px]">
        <label class="text-xs font-semibold text-slate-600">Yeni kategori adı</label>
        <input v-model="yeniAd" class="input mt-1" placeholder="Örn. Simülasyon" />
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Renk</label>
        <select v-model="yeniRenk" class="input mt-1 !w-auto">
          <option v-for="r in renkSecenekleri" :key="r" :value="r">{{ r }}</option>
        </select>
      </div>
      <button type="submit" class="btn-primary">+ Yeni ekle</button>
    </form>

    <div v-if="aktifListe.length" class="space-y-2">
      <div
        v-for="(k, idx) in aktifListe"
        :key="k.id"
        class="card px-4 py-3 flex items-center gap-3"
      >
        <div class="flex gap-1">
          <button
            type="button"
            class="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30"
            :disabled="idx === 0"
            title="Yukarı taşı"
            @click="tasi(idx, -1)"
          >
            ▲
          </button>
          <button
            type="button"
            class="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30"
            :disabled="idx === aktifListe.length - 1"
            title="Aşağı taşı"
            @click="tasi(idx, 1)"
          >
            ▼
          </button>
        </div>

        <span class="w-3 h-3 rounded-full shrink-0" :class="renk(k.renk).dot"></span>
        <span class="font-semibold text-sm text-navy flex-1">{{ k.ad }}</span>
        <span
          class="px-2 py-0.5 rounded-full text-[11px] font-semibold border hidden sm:inline-block"
          :class="[renk(k.renk).bg, renk(k.renk).text, renk(k.renk).border]"
        >
          Örnek etiket
        </span>
        <button
          type="button"
          class="px-2.5 py-1 rounded-md text-xs font-semibold text-rose-700 hover:bg-rose-50 transition"
          @click="sil(k.id)"
        >
          Sil
        </button>
      </div>
    </div>
    <EmptyState v-else icon="🏷️" title="Kategori yok" description="Yukarıdaki formdan yeni kategori ekleyebilirsin." />
  </div>
</template>
