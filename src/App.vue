<script setup>
import { watch } from 'vue'
import { useAuth } from './stores/auth.js'
import { useClub } from './stores/club.js'
import { useJira } from './stores/jira.js'
import PanelHeader from './components/PanelHeader.vue'
import ForcePasswordModal from './components/ForcePasswordModal.vue'

const { isLoggedIn } = useAuth()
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
    }
  },
  { immediate: true }
)
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <PanelHeader v-if="isLoggedIn" />
    <main class="flex-1 flex flex-col">
      <div v-if="isLoggedIn && (clubState.yukleniyor || jiraState.yukleniyor || clubState.hata || jiraState.hata)" class="container-page pt-6">
        <div
          v-if="clubState.yukleniyor || jiraState.yukleniyor"
          class="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900"
          role="status"
        >
          Panel verileri yükleniyor…
        </div>
        <div v-else class="space-y-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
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
    <ForcePasswordModal />
  </div>
</template>
