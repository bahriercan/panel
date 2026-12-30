<script setup>
import { ref, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import { useClub } from '../../stores/club.js'
import { renk, renkler } from '../../lib/format.js'

const {
  etkinlikTurleri,
  dokumanKlasorleri,
  duyuruKategorileri,
  kategoriEkle,
  kategoriSil
} = useClub()

const sekme = ref('etkinlik')
const yeniAd = ref('')
const yeniRenk = ref('blue')
const yukleniyor = ref(false)
const hata = ref('')

const sekmeler = computed(() => [
  { id: 'etkinlik', ad: 'Etkinlik Türleri', liste: etkinlikTurleri.value },
  { id: 'dokuman', ad: 'Doküman Klasörleri', liste: dokumanKlasorleri.value },
  { id: 'duyuru', ad: 'Duyuru Kategorileri', liste: duyuruKategorileri.value }
])

const aktifListe = computed(() => sekmeler.value.find((s) => s.id === sekme.value)?.liste || [])
const renkSecenekleri = Object.keys(renkler)

async function ekle() {
  const ad = yeniAd.value.trim()
  if (!ad) return
  hata.value = ''
  yukleniyor.value = true
  try {
    await kategoriEkle(sekme.value, ad, yeniRenk.value)
    yeniAd.value = ''
  } catch (e) {
    hata.value = e.message
  } finally {
    yukleniyor.value = false
  }
}

async function sil(id) {
  hata.value = ''
  try {
    await kategoriSil(id)
  } catch (e) {
    hata.value = e.message
  }
}
</script>

<template>
  <PageHeader
    eyebrow="Yönetim"
    title="Kategoriler"
    description="Doküman klasörleri, etkinlik türleri ve duyuru kategorilerini veritabanı üzerinden yönet."
  />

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
        {{ s.ad }} ({{ s.liste.length }})
      </button>
    </div>

    <form class="card p-4 flex flex-wrap items-end gap-3" @submit.prevent="ekle">
      <div class="flex-1 min-w-[200px]">
        <label class="text-xs font-semibold text-slate-600">Yeni kategori adı</label>
        <input v-model="yeniAd" class="input mt-1" placeholder="Örn. Simülasyon" required />
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Renk</label>
        <select v-model="yeniRenk" class="input mt-1 !w-auto">
          <option v-for="r in renkSecenekleri" :key="r" :value="r">{{ r }}</option>
        </select>
      </div>
      <button type="submit" class="btn-primary" :disabled="yukleniyor">
        {{ yukleniyor ? 'Ekleniyor…' : '+ Yeni ekle' }}
      </button>
    </form>

    <p v-if="hata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
      {{ hata }}
    </p>

    <div v-if="aktifListe.length" class="space-y-2">
      <div
        v-for="k in aktifListe"
        :key="k.id"
        class="card px-4 py-3 flex items-center gap-3"
      >
        <span class="w-3 h-3 rounded-full shrink-0" :class="renk(k.renk).dot"></span>
        <span class="font-semibold text-sm text-navy flex-1">{{ k.ad }}</span>
        <span class="text-xs font-mono text-slate-400 hidden sm:inline">{{ k.slug }}</span>
        <span
          class="px-2 py-0.5 rounded-full text-[11px] font-semibold border hidden sm:inline-block"
          :class="[renk(k.renk).bg, renk(k.renk).text, renk(k.renk).border]"
        >
          {{ k.ad }}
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
    <EmptyState v-else icon="tag" title="Kategori yok" description="Yukarıdaki formdan yeni kategori ekleyebilirsin." />
  </div>
</template>
