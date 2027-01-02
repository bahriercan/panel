<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from './stores/auth.js'
import { useClub } from './stores/club.js'
import { useJira } from './stores/jira.js'
import PanelHeader from './components/PanelHeader.vue'
import ForcePasswordModal from './components/ForcePasswordModal.vue'
import CommandPaletteModal from './components/CommandPaletteModal.vue'

const aramaAcik = ref(false)

const route = useRoute()
const router = useRouter()
const { state: authState, isLoggedIn, logout } = useAuth()
const {
  state: clubState,
  yukle: kulupVerisiYukle,
  sifirla: kulupSifirla
} = useClub()
const {
  state: jiraState,
  yukle: jiraVerisiYukle,
  sifirla: jiraSifirla
} = useJira()

watch(
  isLoggedIn,
  (girisli) => {
    if (girisli) {
      void kulupVerisiYukle()
      void jiraVerisiYukle()
    } else {
      kulupSifirla()
      jiraSifirla()
      if (authState.ready && route.name !== 'login') {
        void router.replace('/giris')
      }
    }
  },
  { immediate: true }
)

async function hizliCikis() {
  await logout()
  kulupSifirla()
  jiraSifirla()
  await router.replace('/giris')
}
</script>

<template>
  <div class="min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-[#EEF2F7]">
    <PanelHeader v-if="isLoggedIn" @open-search="aramaAcik = true" />
    <main class="flex-1 flex flex-col w-full min-w-0">
      <div v-if="isLoggedIn && (clubState.yukleniyor || jiraState.yukleniyor || clubState.hata || jiraState.hata)" class="container-page pt-6">
        <div
          v-if="clubState.yukleniyor || jiraState.yukleniyor"
          class="card px-4 py-3 text-sm text-[#244379]"
          role="status"
        >
          Panel verileri yükleniyor…
        </div>
        <div v-else class="space-y-2 rounded-[10px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          <div v-if="clubState.hata">
            <span>Kulüp verileri yüklenemedi: {{ clubState.hata }}</span>
            <button type="button" class="ml-3 font-semibold underline" @click="kulupVerisiYukle">
              Tekrar dene
            </button>
          </div>
          <div v-if="jiraState.hata">
            <span>Görev verileri yüklenemedi: {{ jiraState.hata }}</span>
            <button type="button" class="ml-3 font-semibold underline" @click="jiraVerisiYukle">
              Tekrar dene
            </button>
          </div>
        </div>
      </div>
      <RouterView />
    </main>

    <!-- Sağ alt köşe hızlı çıkış düğmesi -->
    <button
      v-if="isLoggedIn"
      type="button"
      title="Oturumu kapat"
      aria-label="Oturumu kapat"
      class="fixed bottom-6 right-6 z-30 w-11 h-11 rounded-full bg-white text-[#5A81DB] hover:bg-[#5A81DB] hover:text-white border border-[#E2E9F3] shadow-[0_8px_24px_rgba(19,36,91,0.14)] grid place-items-center transition"
      @click="hizliCikis"
    >
      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <polyline points="16 17 21 12 16 7" />
        <line x1="21" y1="12" x2="9" y2="12" />
      </svg>
    </button>

    <CommandPaletteModal
      :open="aramaAcik"
      @close="aramaAcik = false"
      @toggle="aramaAcik = !aramaAcik"
    />
    <ForcePasswordModal />
  </div>
</template>
