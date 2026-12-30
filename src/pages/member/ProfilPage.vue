<script setup>
import { ref, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import DuotoneIcon from '../../components/DuotoneIcon.vue'
import IssueDetailModal from '../../components/jira/IssueDetailModal.vue'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { useJira } from '../../stores/jira.js'
import { kisaTarih, basHarfler, renk } from '../../lib/format.js'

const { state, changePassword } = useAuth()
const { state: clubState } = useClub()
const { state: jiraState, sutunBul, oncelikBul, tamamlandiMi } = useJira()

const seciliGorevId = ref(null)

const sifreModal = ref(false)
const yeniSifre = ref('')
const yeniSifreTekrar = ref('')
const sifreYukleniyor = ref(false)
const sifreHata = ref('')
const sifreBasari = ref(false)

const kullaniciProjeleri = computed(() => {
  const uid = state.user?.id
  return uid ? clubState.projeler.filter((p) => p.uyeler.includes(uid)) : []
})

const kullaniciGorevleri = computed(() => {
  const uid = state.user?.id
  return uid ? jiraState.gorevler.filter((g) => g.sorumlu === uid) : []
})

function modalAc() {
  yeniSifre.value = ''
  yeniSifreTekrar.value = ''
  sifreHata.value = ''
  sifreModal.value = true
}

async function sifreGuncelle() {
  sifreHata.value = ''
  if (yeniSifre.value.length < 6) {
    sifreHata.value = 'Yeni şifre en az 6 karakter olmalıdır.'
    return
  }
  if (yeniSifre.value !== yeniSifreTekrar.value) {
    sifreHata.value = 'Şifreler birbiriyle eşleşmiyor.'
    return
  }
  sifreYukleniyor.value = true
  try {
    await changePassword(yeniSifre.value)
    sifreModal.value = false
    sifreBasari.value = true
    setTimeout(() => {
      sifreBasari.value = false
    }, 3000)
  } catch (e) {
    sifreHata.value = e.message || 'Şifre güncellenemedi.'
  } finally {
    sifreYukleniyor.value = false
  }
}
</script>

<template>
  <PageHeader
    eyebrow="Hesap"
    title="Profil"
    description="Hesap bilgilerin, dahil olduğun projeler ve üzerine atanan görevler."
  />
  <div class="container-page pb-12 grid gap-6 lg:grid-cols-12 items-start">
    <div class="lg:col-span-4 card p-6 space-y-4">
      <div class="flex items-center gap-3.5">
        <span class="w-12 h-12 rounded-full bg-navy text-white font-display font-bold grid place-items-center text-base">
          {{ basHarfler(state.user?.ad_soyad) }}
        </span>
        <div>
          <div class="font-display font-bold text-navy">{{ state.user?.ad_soyad }}</div>
          <div class="text-xs text-slate-500">@{{ state.user?.kullanici_adi }}</div>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-100 space-y-2.5 text-sm">
        <div class="flex justify-between">
          <span class="text-slate-500">Rol</span>
          <span class="font-semibold text-navy">{{ state.user?.rol === 'admin' ? 'Admin' : 'Üye' }}</span>
        </div>
        <div v-if="state.user?.ekip" class="flex justify-between">
          <span class="text-slate-500">Ekip</span>
          <span class="font-semibold text-navy">{{ state.user.ekip }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-slate-500">Durum</span>
          <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">Aktif</span>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-200 space-y-2">
        <button type="button" class="btn-outline w-full justify-center" @click="modalAc">
          Şifre değiştir
        </button>
        <p v-if="sifreBasari" class="text-xs font-semibold text-emerald-700 text-center inline-flex items-center justify-center gap-1.5 w-full">
          <DuotoneIcon name="check-circle" class="w-4 h-4 shrink-0" />
          <span>Şifren başarıyla güncellendi.</span>
        </p>
      </div>
    </div>

    <div class="lg:col-span-8 space-y-6">
      <div>
        <h2 class="font-display font-bold text-navy mb-3">Dahil olduğun projeler ({{ kullaniciProjeleri.length }})</h2>
        <div v-if="kullaniciProjeleri.length" class="grid gap-3 sm:grid-cols-2">
          <RouterLink
            v-for="p in kullaniciProjeleri"
            :key="p.id"
            :to="{ path: '/projeler', query: { p: p.slug } }"
            class="card p-4 hover:border-blue-300 transition block"
          >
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
          </RouterLink>
        </div>
        <EmptyState v-else icon="rocket" title="Proje kaydı yok" description="Bir projeye eklendiğinde burada görünecek." />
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
        <EmptyState v-else icon="check-circle" title="Atanmış görev yok" />
      </div>
    </div>

    <IssueDetailModal :gorev-id="seciliGorevId" @close="seciliGorevId = null" />
  </div>

  <!-- Şifre değiştirme penceresi -->
  <div
    v-if="sifreModal"
    class="fixed inset-0 z-50 grid place-items-center bg-slate-900/55 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    @click.self="sifreModal = false"
  >
    <form class="card w-full max-w-md p-6 space-y-4" @submit.prevent="sifreGuncelle">
      <div class="flex items-start justify-between">
        <div>
          <h2 class="font-display text-lg font-bold text-navy">Şifre Değiştir</h2>
          <p class="text-xs text-slate-500 mt-0.5">Yeni şifren en az 6 karakter olmalıdır.</p>
        </div>
        <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="sifreModal = false">
          <DuotoneIcon name="close" class="w-4 h-4" />
        </button>
      </div>

      <div>
        <label class="text-xs font-semibold text-slate-600">Yeni şifre</label>
        <input v-model="yeniSifre" type="password" class="input mt-1" minlength="6" required />
      </div>

      <div>
        <label class="text-xs font-semibold text-slate-600">Yeni şifre (tekrar)</label>
        <input v-model="yeniSifreTekrar" type="password" class="input mt-1" minlength="6" required />
      </div>

      <p v-if="sifreHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
        {{ sifreHata }}
      </p>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="btn-ghost" @click="sifreModal = false">İptal</button>
        <button type="submit" class="btn-primary" :disabled="sifreYukleniyor">
          {{ sifreYukleniyor ? 'Kaydediliyor…' : 'Şifreyi Güncelle' }}
        </button>
      </div>
    </form>
  </div>
</template>
