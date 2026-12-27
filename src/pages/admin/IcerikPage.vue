<script setup>
import { ref, reactive, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import { sayfaBloklari as baslangicBloklar } from '../../data/ornek.js'
import { site } from '../../config/site.js'

const sekme = ref('bloklar')
const sayfaFiltre = ref('hepsi')
const bloklar = ref(baslangicBloklar.map((b) => ({ ...b })))

const sayfalar = computed(() => [...new Set(bloklar.value.map((b) => b.sayfa))])

const filtrelenmisBloklar = computed(() =>
  sayfaFiltre.value === 'hepsi'
    ? bloklar.value
    : bloklar.value.filter((b) => b.sayfa === sayfaFiltre.value)
)

function tasi(id, yon) {
  const idx = bloklar.value.findIndex((b) => b.id === id)
  const hedef = idx + yon
  if (idx < 0 || hedef < 0 || hedef >= bloklar.value.length) return
  const arr = [...bloklar.value]
  ;[arr[idx], arr[hedef]] = [arr[hedef], arr[idx]]
  bloklar.value = arr
}

function gorunurlukDegistir(id) {
  const item = bloklar.value.find((b) => b.id === id)
  if (item) item.gorunur = !item.gorunur
}

const ayarlar = reactive({
  kulupAdi: site.kulupAdi,
  slogan: site.slogan,
  aciklama: site.aciklama
})
const kaydedildi = ref(false)

function ayarlariKaydet() {
  kaydedildi.value = true
  setTimeout(() => { kaydedildi.value = false }, 2000)
}
</script>

<template>
  <PageHeader eyebrow="Yönetim" title="İçerik ve Düzen" description="Sayfaların bloklarını, menüyü ve site ayarlarını düzenle. (Önizleme — değişiklikler veritabanına kaydedilmez.)" />

  <div class="container-page pb-12 space-y-6">
    <div class="border-b border-slate-200 flex gap-6 text-sm">
      <button
        type="button"
        class="pb-3 font-semibold border-b-2 transition"
        :class="sekme === 'bloklar' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
        @click="sekme = 'bloklar'"
      >
        Sayfa Blokları ({{ bloklar.length }})
      </button>
      <button
        type="button"
        class="pb-3 font-semibold border-b-2 transition"
        :class="sekme === 'ayarlar' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
        @click="sekme = 'ayarlar'"
      >
        Site Ayarları
      </button>
    </div>

    <!-- Sayfa Blokları -->
    <div v-if="sekme === 'bloklar'" class="space-y-4">
      <div v-if="bloklar.length" class="flex flex-wrap gap-2">
        <button
          type="button"
          class="px-3 py-1.5 rounded-full text-xs font-semibold border transition"
          :class="sayfaFiltre === 'hepsi' ? 'bg-navy text-white border-navy' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'"
          @click="sayfaFiltre = 'hepsi'"
        >
          Tüm sayfalar
        </button>
        <button
          v-for="s in sayfalar"
          :key="s"
          type="button"
          class="px-3 py-1.5 rounded-full text-xs font-semibold border transition"
          :class="sayfaFiltre === s ? 'bg-navy text-white border-navy' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'"
          @click="sayfaFiltre = s"
        >
          {{ s }}
        </button>
      </div>

      <div v-if="filtrelenmisBloklar.length" class="space-y-2.5">
        <div
          v-for="(b, idx) in filtrelenmisBloklar"
          :key="b.id"
          class="card p-4 flex flex-wrap items-center gap-4"
          :class="!b.gorunur ? 'opacity-60' : ''"
        >
          <div class="flex flex-col gap-0.5">
            <button
              type="button"
              class="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30"
              :disabled="idx === 0 && sayfaFiltre === 'hepsi'"
              title="Yukarı taşı"
              @click="tasi(b.id, -1)"
            >
              ▲
            </button>
            <button
              type="button"
              class="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30"
              :disabled="idx === filtrelenmisBloklar.length - 1 && sayfaFiltre === 'hepsi'"
              title="Aşağı taşı"
              @click="tasi(b.id, 1)"
            >
              ▼
            </button>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-display font-bold text-sm text-navy">{{ b.baslik }}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 text-slate-600">{{ b.tip }}</span>
            </div>
            <div class="text-xs text-slate-500 mt-0.5">Sayfa: {{ b.sayfa }}</div>
          </div>

          <button
            type="button"
            class="px-3 py-1.5 rounded-full text-xs font-semibold border transition"
            :class="b.gorunur ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-300'"
            @click="gorunurlukDegistir(b.id)"
          >
            {{ b.gorunur ? 'Görünür' : 'Gizli' }}
          </button>
        </div>
      </div>
      <EmptyState v-else icon="🧩" title="Blok yok" description="Blok ekleme, sürükle-bırak sıralama, gizle/göster 5. adımda Supabase ile bağlanacak." />
    </div>

    <!-- Site Ayarları -->
    <form v-else class="card p-6 max-w-2xl space-y-4" @submit.prevent="ayarlariKaydet">
      <div>
        <label class="text-xs font-semibold text-slate-600">Kulüp adı</label>
        <input v-model="ayarlar.kulupAdi" class="input mt-1" />
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Slogan</label>
        <input v-model="ayarlar.slogan" class="input mt-1" />
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Ana sayfa açıklaması</label>
        <textarea v-model="ayarlar.aciklama" rows="3" class="input mt-1"></textarea>
      </div>
      <div class="flex items-center gap-3 pt-2">
        <button type="submit" class="btn-primary">Önizleme kaydet</button>
        <span v-if="kaydedildi" class="text-xs font-semibold text-emerald-700">✓ Önizleme güncellendi (kalıcı değil)</span>
      </div>
    </form>
  </div>
</template>
