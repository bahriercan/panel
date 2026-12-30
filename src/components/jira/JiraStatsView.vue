<script setup>
import { computed } from 'vue'
import DuotoneIcon from '../DuotoneIcon.vue'
import { useJira } from '../../stores/jira.js'
import { useClub } from '../../stores/club.js'
import { kisaTarih, renk, basHarfler } from '../../lib/format.js'

const { state: clubState, uyeBul } = useClub()
const uyeler = computed(() => clubState.uyeler)

const props = defineProps({
  gorevler: { type: Array, required: true }
})
const emit = defineEmits(['open-issue'])

const { state, sutunBul, oncelikBul, tamamlandiMi, geciktiMi, gorevOncelikleri } = useJira()

const ozet = computed(() => {
  const toplam = props.gorevler.length
  const tamam = props.gorevler.filter((g) => tamamlandiMi(g)).length
  const geciken = props.gorevler.filter((g) => geciktiMi(g)).length
  const acilAcik = props.gorevler.filter((g) => !tamamlandiMi(g) && (g.oncelik === 'acil' || g.oncelik === 'yuksek')).length
  const toplamPuan = props.gorevler.reduce((s, g) => s + (Number(g.puan) || 0), 0)
  const tamamPuan = props.gorevler.filter((g) => tamamlandiMi(g)).reduce((s, g) => s + (Number(g.puan) || 0), 0)
  const yuzde = toplam ? Math.round((tamam / toplam) * 100) : 0

  return { toplam, tamam, geciken, acilAcik, toplamPuan, tamamPuan, yuzde }
})

const uyeIsYuku = computed(() => {
  const aktifUyeler = uyeler.value.filter((u) => u.aktif)
  const satirlar = aktifUyeler.map((u) => {
    const isler = props.gorevler.filter((g) => g.sorumlu === u.id)
    const tamam = isler.filter((g) => tamamlandiMi(g)).length
    const acik = isler.length - tamam
    const geciken = isler.filter((g) => geciktiMi(g)).length
    const puan = isler.filter((g) => !tamamlandiMi(g)).reduce((s, g) => s + (Number(g.puan) || 0), 0)
    return { uye: u, toplam: isler.length, tamam, acik, geciken, puan }
  })
  return satirlar.sort((a, b) => b.acik - a.acik || b.toplam - a.toplam)
})

const maksUyeIs = computed(() => Math.max(1, ...uyeIsYuku.value.map((x) => x.toplam)))

const gecikenVeYaklasanlar = computed(() =>
  props.gorevler
    .filter((g) => !tamamlandiMi(g) && g.son_tarih)
    .sort((a, b) => new Date(a.son_tarih) - new Date(b.son_tarih))
    .slice(0, 6)
)
</script>

<template>
  <div class="space-y-6">
    <!-- Üst özet kartları -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card p-5">
        <div class="text-xs text-slate-500">Tamamlanma oranı</div>
        <div class="mt-1 flex items-baseline gap-2">
          <span class="text-2xl font-display font-bold text-navy">%{{ ozet.yuzde }}</span>
          <span class="text-xs font-mono text-slate-400">({{ ozet.tamam }}/{{ ozet.toplam }} görev)</span>
        </div>
        <div class="mt-2.5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div class="h-full bg-emerald-500" :style="{ width: ozet.yuzde + '%' }"></div>
        </div>
      </div>

      <div class="card p-5">
        <div class="text-xs text-slate-500">Efor puanı (Story Points)</div>
        <div class="mt-1 text-2xl font-display font-bold text-navy">
          {{ ozet.tamamPuan }} <span class="text-sm font-normal text-slate-400">/ {{ ozet.toplamPuan }} puan</span>
        </div>
        <div class="mt-1 text-xs text-slate-400">Tamamlanan iş yükü hacmi</div>
      </div>

      <div class="card p-5" :class="ozet.geciken ? 'border-rose-200 bg-rose-50/30' : ''">
        <div class="text-xs text-slate-500">Geciken açık görev</div>
        <div class="mt-1 text-2xl font-display font-bold" :class="ozet.geciken ? 'text-rose-700' : 'text-navy'">
          {{ ozet.geciken }}
        </div>
        <div class="mt-1 text-xs" :class="ozet.geciken ? 'text-rose-600' : 'text-slate-400'">
          {{ ozet.geciken ? 'Son tarihi geçmiş işler var' : 'Geciken iş bulunmuyor' }}
        </div>
      </div>

      <div class="card p-5">
        <div class="text-xs text-slate-500">Acil / Yüksek öncelikli açık</div>
        <div class="mt-1 text-2xl font-display font-bold text-amber-700">{{ ozet.acilAcik }}</div>
        <div class="mt-1 text-xs text-slate-400">Öncelikli odak gerektiren işler</div>
      </div>
    </div>

    <div class="grid lg:grid-cols-12 gap-6">
      <!-- Üye bazlı iş yükü -->
      <div class="lg:col-span-7 card p-5 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="font-display font-bold text-navy">Üye Bazlı İş Yükü Dağılımı</h3>
            <p class="text-xs text-slate-500">Kimin üzerinde kaç açık görev ve efor puanı olduğu.</p>
          </div>
          <div class="flex items-center gap-3 text-[11px] text-slate-500">
            <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-xs bg-blue-500 inline-block"></span> Açık</span>
            <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block"></span> Bitti</span>
          </div>
        </div>

        <div class="space-y-3">
          <div v-for="row in uyeIsYuku" :key="row.uye.id" class="space-y-1.5">
            <div class="flex items-center justify-between gap-2 text-xs">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-6 h-6 rounded-full bg-navy text-white text-[10px] font-bold grid place-items-center shrink-0">
                  {{ basHarfler(row.uye.ad_soyad) }}
                </span>
                <span class="font-semibold text-navy truncate">{{ row.uye.ad_soyad }}</span>
                <span class="text-slate-400">{{ row.uye.ekip }}</span>
              </div>
              <div class="flex items-center gap-2 shrink-0 font-mono text-[11px]">
                <span v-if="row.geciken" class="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold">
                  {{ row.geciken }} geciken
                </span>
                <span class="text-slate-600">{{ row.acik }} açık ({{ row.puan }}p)</span>
                <span class="text-slate-400">/ {{ row.toplam }} toplam</span>
              </div>
            </div>
            <div class="h-2.5 rounded-full bg-slate-100 overflow-hidden flex">
              <div
                class="h-full bg-blue-500 transition-all"
                :style="{ width: (row.acik / maksUyeIs) * 100 + '%' }"
              ></div>
              <div
                class="h-full bg-emerald-500 transition-all"
                :style="{ width: (row.tamam / maksUyeIs) * 100 + '%' }"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Durum ve Öncelik dağılımı -->
      <div class="lg:col-span-5 space-y-6">
        <div class="card p-5 space-y-3">
          <h3 class="font-display font-bold text-navy">Sütun / Durum Dağılımı</h3>
          <div v-for="s in state.sutunlar" :key="s.id" class="space-y-1">
            <div class="flex justify-between text-xs">
              <span class="font-medium text-slate-700">{{ s.ad }}</span>
              <span class="font-mono text-slate-500">{{ gorevler.filter((g) => g.durum === s.id).length }}</span>
            </div>
            <div class="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                class="h-full rounded-full"
                :class="renk(s.renk).solid"
                :style="{ width: (ozet.toplam ? (gorevler.filter((g) => g.durum === s.id).length / ozet.toplam) * 100 : 0) + '%' }"
              ></div>
            </div>
          </div>
        </div>

        <div class="card p-5 space-y-3">
          <h3 class="font-display font-bold text-navy">Öncelik Dağılımı (Açık İşler)</h3>
          <div class="grid grid-cols-2 gap-2.5">
            <div
              v-for="o in gorevOncelikleri"
              :key="o.id"
              class="rounded-lg border p-3 flex items-center justify-between"
              :class="o.cls"
            >
              <span class="text-xs font-semibold inline-flex items-center gap-1.5">
                <DuotoneIcon :name="o.ikon" class="w-3.5 h-3.5" />
                <span>{{ o.ad }}</span>
              </span>
              <span class="font-display font-bold text-lg">
                {{ gorevler.filter((g) => !tamamlandiMi(g) && g.oncelik === o.id).length }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Geciken ve yaklaşan teslimler -->
    <div class="card overflow-hidden">
      <div class="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <h3 class="font-display font-bold text-sm text-navy">Geciken ve Yaklaşan Son Tarihler</h3>
        <span class="text-xs text-slate-400">Tıklayarak görevi açabilirsin</span>
      </div>
      <div v-if="gecikenVeYaklasanlar.length" class="divide-y divide-slate-100">
        <div
          v-for="g in gecikenVeYaklasanlar"
          :key="g.id"
          class="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-slate-50 cursor-pointer"
          @click="emit('open-issue', g.id)"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="font-mono font-semibold text-slate-500">{{ g.kod }}</span>
            <span class="font-semibold text-navy truncate">{{ g.baslik }}</span>
          </div>
          <div class="flex items-center gap-2.5 shrink-0">
            <span class="text-slate-500">{{ uyeBul(g.sorumlu)?.ad_soyad || 'Atanmamış' }}</span>
            <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600">{{ sutunBul(g.durum)?.ad }}</span>
            <span
              class="px-2 py-0.5 rounded font-mono font-semibold"
              :class="geciktiMi(g) ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-700'"
            >
              {{ geciktiMi(g) ? 'Gecikti · ' : '' }}{{ kisaTarih(g.son_tarih) }}
            </span>
          </div>
        </div>
      </div>
      <div v-else class="py-6 text-center text-xs text-slate-400">Yaklaşan son tarihli açık görev yok.</div>
    </div>
  </div>
</template>
