<script setup>
import { useAuth } from './stores/auth.js'
import PanelHeader from './components/PanelHeader.vue'

const { isLoggedIn } = useAuth()
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <PanelHeader v-if="isLoggedIn" />
    <main class="flex-1 flex flex-col">
      <RouterView />
    </main>
  </div>
</template>
