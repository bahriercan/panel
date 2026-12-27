<script setup>
import { ref, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import {
  etkinlikler,
  aksiyonlar,
  projeler,
  turBul,
  projeBul,
  uyeBul
} from '../../data/ornek.js'
import { gunAy, saat, tarih, kisaTarih, renk, aksiyonDurum } from '../../lib/format.js'

const durumFiltre = ref('hepsi')
const gorunurlukFiltre = ref('hepsi')
const projeFiltre = ref('hepsi')
const seciliEtkinlik = ref(null)

const filtrelenmis = computed(() =>
  etkinlikler
    .filter((e) => {
      if (durumFiltre.value !== 'hepsi' && e.durum !== durumFiltre.value) return false
      if (gorunurlukFiltre.value !== 'hepsi' && e.gorunurluk !== gorunurlukFiltre.value) return false
      if (projeFiltre.value === 'genel' && e.proje !== null) return false
      if (projeFiltre.value !== 'hepsi' && projeFiltre.value !== 'genel' && e.proje !== projeFiltre.value) return false
      return true
    })
    .sort((a, b) => new Date(b.baslangic) - new Date(a.baslangic))
)

const tutanakAksiyonlari = computed(() =>
  seciliEtkinlik.value ? aksiyonlar.filter((a) => a.etkinlik === seciliEtkinlik.value.id) : []
)
</script>

<template>
  <PageHeader eyebrow="Üye alanı" title="Takvim ve Toplantı Arşivi" description="Toplantıları planla, sonrasında tutanağını gir: yoklama, notlar, kararlar ve görevler.">
    <template #actions>
      <button type="button" class="btn-primary" disabled title="4. adımda aktif olacak">+ Etkinlik / Toplantı</button>
    </template>
  </PageHeader>

  <div class="container-page pb-12 space-y-6">
    <!-- Filtreler -->
    <div v-if="etkinlikler.length" class="card p-4 flex flex-wrap items-center gap-3 text-xs">
      <div class="flex items-center gap-1.5">
        <span class="text-slate-500 font-semibold">Durum:</span>
        <button
          v-for="opt in [
            { v: 'hepsi', l: 'Tümü' },
            { v: 'planlandi', l: 'Yaklaşan' },
            { v: 'yapildi', l: 'Yapılan' }
          ]"
          :key="opt.v"
          type="button"
          class="px-2.5 py-1 rounded-md font-semibold transition"
          :class="durumFiltre === opt.v ? 'bg-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
          @click="durumFiltre = opt.v"
        >
          {{ opt.l }}
        </button>
      </div>

      <div class="flex items-center gap-1.5">
        <span class="text-slate-500 font-semibold">Görünürlük:</span>
        <select v-model="gorunurlukFiltre" class="input !py-1 !px-2 !w-auto !text-xs">
          <option value="hepsi">Tümü</option>
          <option value="herkese_acik">Herkese açık</option>
          <option value="ekip_ici">Ekip içi</option>
        </select>
      </div>

      <div class="flex items-center gap-1.5">
        <span class="text-slate-500 font-semibold">Proje:</span>
        <select v-model="projeFiltre" class="input !py-1 !px-2 !w-auto !text-xs">
          <option value="hepsi">Tümü</option>
          <option value="genel">Genel / Kulüp</option>
          <option v-for="p in projeler" :key="p.id" :value="p.id">{{ p.ad }}</option>
        </select>
      </div>

      <span class="ml-auto text-slate-400 font-mono">{{ filtrelenmis.length }} kayıt</span>
    </div>

    <!-- Etkinlik listesi -->
    <div v-if="filtrelenmis.length" class="space-y-3">
      <article
        v-for="e in filtrelenmis"
        :key="e.id"
        class="card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-slate-300 transition"
        :class="e.durum === 'yapildi' ? 'cursor-pointer' : ''"
        @click="e.durum === 'yapildi' && (seciliEtkinlik = e)"
      >
        <div class="w-14 shrink-0 rounded-lg bg-slate-100 border border-slate-200 py-2 text-center">
          <div class="text-[10px] font-mono font-semibold text-slate-500">{{ gunAy(e.baslangic).ay }}</div>
          <div class="text-xl font-display font-bold text-navy leading-tight">{{ gunAy(e.baslangic).gun }}</div>
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <span
              class="px-2 py-0.5 rounded-full text-[11px] font-semibold border"
              :class="[renk(turBul(e.tur)?.renk).bg, renk(turBul(e.tur)?.renk).text, renk(turBul(e.tur)?.renk).border]"
            >
              {{ turBul(e.tur)?.ad || e.tur }}
            </span>
            <span
              class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
              :class="e.gorunurluk === 'herkese_acik' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'"
            >
              {{ e.gorunurluk === 'herkese_acik' ? 'Herkese açık' : 'Ekip içi' }}
            </span>
            <span
              class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
              :class="e.durum === 'yapildi' ? 'bg-teal-50 text-teal-700' : 'bg-blue-50 text-blue-700'"
            >
              {{ e.durum === 'yapildi' ? 'Yapıldı' : 'Planlandı' }}
            </span>
            <span v-if="e.proje && projeBul(e.proje)" class="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-600">
              {{ projeBul(e.proje).ad }}
            </span>
          </div>

          <h3 class="mt-1.5 font-display font-bold text-navy">{{ e.baslik }}</h3>
          <div class="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-500">
            <span>{{ gunAy(e.baslangic).haftaGunu }}, {{ saat(e.baslangic) }}</span>
            <span v-if="e.yer">📍 {{ e.yer }}</span>
            <span v-if="e.katilanlar?.length">👥 {{ e.katilanlar.length }} katılımcı</span>
          </div>
        </div>

        <button
          v-if="e.durum === 'yapildi'"
          type="button"
          class="btn-ghost !py-2 !px-3 !text-xs shrink-0 self-start sm:self-center"
          @click.stop="seciliEtkinlik = e"
        >
          Tutanağı gör
        </button>
      </article>
    </div>
    <EmptyState
      v-else
      icon="📅"
      :title="etkinlikler.length ? 'Filtreye uyan kayıt yok' : 'Takvim boş'"
      description="Eklenen etkinlikler herkese açık veya ekip içi olarak işaretlenebilecek. Herkese açık olanlar ana sayfada da görünecek."
    />
  </div>

  <!-- Toplantı tutanağı penceresi -->
  <div
    v-if="seciliEtkinlik"
    class="fixed inset-0 z-50 grid place-items-center bg-slate-900/55 backdrop-blur-sm p-4"
    @click.self="seciliEtkinlik = null"
    @keydown.esc="seciliEtkinlik = null"
  >
    <div class="card w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 space-y-5">
      <div class="flex items-start justify-between gap-4">
        <div>
          <div class="text-[11px] font-mono uppercase tracking-wider text-teal-700 font-semibold">Toplantı Tutanağı</div>
          <h2 class="mt-1 font-display text-xl font-bold text-navy">{{ seciliEtkinlik.baslik }}</h2>
          <p class="text-xs text-slate-500 mt-0.5">
            {{ tarih(seciliEtkinlik.baslangic) }}, {{ saat(seciliEtkinlik.baslangic) }}
            <span v-if="seciliEtkinlik.yer"> · {{ seciliEtkinlik.yer }}</span>
          </p>
        </div>
        <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="seciliEtkinlik = null">✕</button>
      </div>

      <!-- Yoklama -->
      <div v-if="seciliEtkinlik.katilanlar?.length">
        <div class="text-xs font-semibold text-slate-500 mb-2">Yoklama ({{ seciliEtkinlik.katilanlar.length }} kişi)</div>
        <div class="flex flex-wrap gap-1.5">
          <span
            v-for="uid in seciliEtkinlik.katilanlar"
            :key="uid"
            class="px-2.5 py-1 rounded-full bg-slate-100 text-xs text-navy font-medium"
          >
            {{ uyeBul(uid)?.ad_soyad || uid }}
          </span>
        </div>
      </div>

      <!-- Notlar -->
      <div v-if="seciliEtkinlik.notlar">
        <div class="text-xs font-semibold text-slate-500 mb-1">Toplantı notları</div>
        <p class="text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
          {{ seciliEtkinlik.notlar }}
        </p>
      </div>

      <!-- Kararlar -->
      <div v-if="seciliEtkinlik.kararlar?.length">
        <div class="text-xs font-semibold text-slate-500 mb-1.5">Alınan kararlar</div>
        <ul class="space-y-1.5 text-sm text-slate-700">
          <li v-for="k in seciliEtkinlik.kararlar" :key="k" class="flex items-start gap-2">
            <span class="text-emerald-600 mt-0.5">✓</span>
            <span>{{ k }}</span>
          </li>
        </ul>
      </div>

      <!-- Aksiyonlar -->
      <div v-if="tutanakAksiyonlari.length">
        <div class="text-xs font-semibold text-slate-500 mb-1.5">Aksiyon maddeleri</div>
        <div class="space-y-2">
          <div
            v-for="a in tutanakAksiyonlari"
            :key="a.id"
            class="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5"
          >
            <div>
              <div class="font-semibold text-navy">{{ a.gorev }}</div>
              <div class="text-slate-500 mt-0.5">
                {{ uyeBul(a.sorumlu)?.ad_soyad || '—' }} · Son: {{ kisaTarih(a.son_tarih) }}
              </div>
            </div>
            <span class="px-2 py-0.5 rounded-full font-semibold" :class="aksiyonDurum[a.durum]?.cls">
              {{ aksiyonDurum[a.durum]?.ad }}
            </span>
          </div>
        </div>
      </div>

      <!-- Herkese açık özet -->
      <div v-if="seciliEtkinlik.public_ozet" class="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5">
        <div class="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-semibold">Herkese açık özet</div>
        <p class="text-sm text-emerald-900 mt-1">{{ seciliEtkinlik.public_ozet }}</p>
      </div>

      <div class="flex justify-end pt-2 border-t border-slate-200">
        <button type="button" class="btn-ghost" @click="seciliEtkinlik = null">Kapat</button>
      </div>
    </div>
  </div>
</template>
