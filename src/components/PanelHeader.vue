<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { site, memberNav, adminNav } from '../config/site.js'
import { useAuth } from '../stores/auth.js'
import { useClub } from '../stores/club.js'

const { state, isAdmin, logout } = useAuth()
const { state: clubState, sifirla: clubSifirla } = useClub()
const route = useRoute()
const router = useRouter()
const base = import.meta.env.BASE_URL

const mobileOpen = ref(false)
const userMenuOpen = ref(false)
const adminMenuOpen = ref(false)

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
    userMenuOpen.value = false
    adminMenuOpen.value = false
  }
)

async function doLogout() {
  await logout()
  clubSifirla()
  router.push('/giris')
}
</script>

<template>
  <header class="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
    <div class="container-page h-16 flex items-center justify-between gap-4">
      <div class="flex items-center gap-6">
        <RouterLink to="/" class="flex items-center gap-2 shrink-0">
          <span class="font-display font-bold text-navy tracking-tight">{{ clubState.ayarlar.kulupAdi || site.kulupAdi }}</span>
          <span class="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-mono font-semibold uppercase text-slate-600">
            Panel
          </span>
        </RouterLink>

        <!-- Masaüstü menü -->
        <nav class="hidden lg:flex items-center gap-1" aria-label="Panel menüsü">
          <template v-for="item in memberNav" :key="item.label">
            <RouterLink
              v-if="item.to"
              :to="item.to"
              class="px-3 py-1.5 rounded-md text-sm font-medium text-slate-600 hover:text-navy hover:bg-slate-100 transition"
              active-class="!text-navy bg-slate-100 font-semibold"
              :exact-active-class="item.to === '/' ? '!text-navy bg-slate-100 font-semibold' : ''"
            >
              {{ item.label }}
            </RouterLink>
            <a
              v-else
              :href="base + item.href"
              class="px-3 py-1.5 rounded-md text-sm font-medium text-slate-600 hover:text-navy hover:bg-slate-100 transition"
            >
              {{ item.label }}
            </a>
          </template>

          <!-- Yönetim açılır menüsü -->
          <div v-if="isAdmin" class="relative ml-1">
            <button
              type="button"
              class="px-3 py-1.5 rounded-md text-sm font-medium text-violet-700 hover:bg-violet-50 inline-flex items-center gap-1 transition"
              @click="adminMenuOpen = !adminMenuOpen"
            >
              <span>Yönetim</span>
              <span class="text-xs">▾</span>
            </button>
            <div v-if="adminMenuOpen" class="absolute left-0 mt-1.5 w-48 card p-1.5 text-sm">
              <RouterLink
                v-for="a in adminNav"
                :key="a.to"
                :to="a.to"
                class="block px-3 py-2 rounded-md hover:bg-slate-100 text-slate-700"
              >
                {{ a.label }}
              </RouterLink>
            </div>
          </div>
        </nav>
      </div>

      <div class="flex items-center gap-2.5">
        <a
          :href="site.vitrinUrl"
          target="_blank"
          rel="noopener"
          class="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold text-slate-500 hover:text-navy hover:bg-slate-100 transition"
        >
          Vitrin ↗
        </a>

        <!-- Kullanıcı menüsü -->
        <div v-if="state.user" class="relative">
          <button
            type="button"
            class="inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border border-slate-300 hover:border-slate-400 transition"
            @click="userMenuOpen = !userMenuOpen"
          >
            <span class="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold grid place-items-center uppercase">
              {{ state.user.kullanici_adi.charAt(0) }}
            </span>
            <span class="text-sm font-medium text-navy hidden sm:inline">{{ state.user.ad_soyad }}</span>
          </button>

          <div v-if="userMenuOpen" class="absolute right-0 mt-2 w-52 card p-1.5 text-sm">
            <div class="px-3 py-1.5 border-b border-slate-100 mb-1">
              <div class="font-semibold text-navy truncate">{{ state.user.ad_soyad }}</div>
              <div class="text-xs text-slate-400 font-mono">@{{ state.user.kullanici_adi }} · {{ isAdmin ? 'Admin' : 'Üye' }}</div>
            </div>
            <RouterLink to="/profil" class="block px-3 py-2 rounded-md hover:bg-slate-100 text-slate-700">Profil</RouterLink>
            <button type="button" class="w-full text-left px-3 py-2 rounded-md hover:bg-rose-50 text-rose-700" @click="doLogout">
              Çıkış yap
            </button>
          </div>
        </div>

        <button
          type="button"
          class="lg:hidden p-2 rounded-md text-navy hover:bg-slate-100"
          aria-label="Menü"
          @click="mobileOpen = !mobileOpen"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>
      </div>
    </div>

    <!-- Mobil menü -->
    <nav v-if="mobileOpen" class="lg:hidden border-t border-slate-200 bg-white">
      <div class="container-page py-2 flex flex-col text-sm">
        <template v-for="item in memberNav" :key="item.label">
          <RouterLink v-if="item.to" :to="item.to" class="px-3 py-2 rounded-md font-medium text-slate-700 hover:bg-slate-100">
            {{ item.label }}
          </RouterLink>
          <a v-else :href="base + item.href" class="px-3 py-2 rounded-md font-medium text-slate-700 hover:bg-slate-100">
            {{ item.label }}
          </a>
        </template>
        <template v-if="isAdmin">
          <div class="px-3 pt-2.5 pb-1 text-[11px] font-mono uppercase text-slate-400">Yönetim</div>
          <RouterLink v-for="a in adminNav" :key="a.to" :to="a.to" class="px-3 py-2 rounded-md font-medium text-slate-700 hover:bg-slate-100">
            {{ a.label }}
          </RouterLink>
        </template>
        <a :href="site.vitrinUrl" target="_blank" rel="noopener" class="px-3 py-2 rounded-md text-slate-500 hover:bg-slate-100">
          Tanıtım sitesi ↗
        </a>
      </div>
    </nav>
  </header>
</template>
