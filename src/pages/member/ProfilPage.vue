<script setup>
import { ref, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import IssueDetailModal from '../../components/jira/IssueDetailModal.vue'
import { useAuth } from '../../stores/auth.js'
import { useJira } from '../../stores/jira.js'
import { uyeler, projeler } from '../../data/ornek.js'
import { kisaTarih, basHarfler, renk } from '../../lib/format.js'

const { state } = useAuth()
const { state: jiraState, sutunBul, oncelikBul, tamamlandiMi } = useJira()

const seciliGorevId = ref(null)

const profil = computed(() =>
  uyeler.find((u) => u.kullanici_adi === state.user.kullanici_adi) || null
)

const kullaniciProjeleri = computed(() =>
  profil.value ? projeler.filter((p) => p.uyeler.includes(profil.value.id)) : []
)

const kullaniciGorevleri = computed(() => {
  const uid = profil.value?.id || state.user?.id
  return uid ? jiraState.gorevler.filter((g) => g.sorumlu === uid) : []
})
</script>

<template>
  <PageHeader eyebrow="Hesap" title="Profil" />
  <div class="container-page pb-12 grid gap-6 lg:grid-cols-3">
    <div class="card p-6 space-y-4">
      <div class="flex items-center gap-3.5">
        <span class="w-12 h-12 rounded-full bg-navy text-white font-display font-bold grid place-items-center text-base">
          {{ basHarfler(profil?.ad_soyad || state.user.ad_soyad) }}
        </span>
        <div>
          <div class="font-display font-bold text-navy">{{ profil?.ad_soyad || state.user.ad_soyad }}</div>
          <div class="text-xs text-slate-500">@{{ state.user.kullanici_adi }}</div>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-100 space-y-2.5 text-sm">
        <div class="flex justify-between">
          <span class="text-slate-500">Rol</span>
          <span class="font-semibold text-navy">{{ state.user.rol === 'admin' ? 'Admin' : 'Üye' }}</span>
        </div>
        <div v-if="profil?.ekip" class="flex justify-between">
          <span class="text-slate-500">Ekip</span>
          <span class="font-semibold text-navy">{{ profil.ekip }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-slate-500">Durum</span>
          <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">Aktif</span>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-200">
        <button type="button" class="btn-ghost w-full justify-center" disabled title="Supabase bağlantısında aktif olacak">Şifre değiştir</button>
      </div>
    </div>

    <div class="lg:col-span-2 space-y-6">
      <div>
        <h2 class="font-display font-bold text-navy mb-3">Dahil olduğun projeler</h2>
        <div v-if="kullaniciProjeleri.length" class="grid gap-3 sm:grid-cols-2">
          <div v-for="p in kullaniciProjeleri" :key="p.id" class="card p-4">
            <div class="flex items-center gap-2">
              <span class="px-1.5 py-0.5 rounded bg-navy text-white font-mono text-[10px] font-semibold">{{ p.kod }}</span>
              <span
                class="px-2 py-0.5 rounded-full text-[11px] font-semibold border"
                :class="[renk(p.renk).bg, renk(p.renk).text, renk(p.renk).border]"
              >
                {{ p.alan }}
              </span>
            </div>
            <div class="mt-2 font-display font-bold text-navy">{{ p.ad }}</div>
            <div class="text-xs text-slate-500 mt-1">{{ p.durum }}</div>
          </div>
        </div>
        <EmptyState v-else icon="🚀" title="Proje kaydı yok" description="Bir projeye eklendiğinde burada görünecek." />
      </div>

      <div>
        <h2 class="font-display font-bold text-navy mb-3">Sana atanan görevler ({{ kullaniciGorevleri.length }})</h2>
        <div v-if="kullaniciGorevleri.length" class="space-y-2.5">
          <div
            v-for="g in kullaniciGorevleri"
            :key="g.id"
            class="card p-4 flex flex-wrap items-center justify-between gap-2 hover:border-blue-300 cursor-pointer transition"
            @click="seciliGorevId = g.id"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="font-mono text-xs font-semibold text-slate-500">{{ g.kod }}</span>
                <span class="text-sm font-semibold text-navy" :class="tamamlandiMi(g) ? 'line-through text-slate-400' : ''">
                  {{ g.baslik }}
                </span>
              </div>
              <div v-if="g.son_tarih" class="text-xs text-slate-500 mt-0.5">Son tarih: {{ kisaTarih(g.son_tarih) }}</div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="px-2 py-0.5 rounded text-[11px] font-semibold border" :class="oncelikBul(g.oncelik).cls">
                {{ oncelikBul(g.oncelik).ad }}
              </span>
              <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                {{ sutunBul(g.durum)?.ad }}
              </span>
            </div>
          </div>
        </div>
        <EmptyState v-else icon="✅" title="Atanmış görev yok" />
      </div>
    </div>

    <IssueDetailModal :gorev-id="seciliGorevId" @close="seciliGorevId = null" />
  </div>
</template>
