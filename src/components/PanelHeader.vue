<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { site, memberNav, adminNav } from '../config/site.js'
import { useAuth } from '../stores/auth.js'
import { useClub } from '../stores/club.js'
import DuotoneIcon from './DuotoneIcon.vue'
import ClubLogo from './ClubLogo.vue'

const { state, isAdmin, logout } = useAuth()
const { state: clubState, sifirla: clubSifirla } = useClub()
const route = useRoute()
const router = useRouter()
const base = import.meta.env.BASE_URL

const mobileOpen = ref(false)
const settingsOpen = ref(false)

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
    settingsOpen.value = false
  }
)

function isActiveRoute(to) {
  if (!to) return false
  if (to === '/') return route.path === '/'
  return route.path === to || route.path.startsWith(to + '/')
}

async function doLogout() {
  await logout()
  clubSifirla()
  router.push('/giris')
}
</script>

<template>
  <header class="sticky top-0 z-40 bg-[#13245B] text-white shadow-[0_4px_18px_rgba(19,36,91,0.16)]">
    <div class="container-page h-[68px] flex items-center justify-between gap-4">
      <!-- Sol: Kulüp amblemi + isim -->
      <RouterLink to="/" class="flex items-center gap-3 shrink-0 group">
        <ClubLogo
          variant="header"
          size-class="h-[42px] w-auto shrink-0 object-contain drop-shadow-[0_2px_8px_rgba(90,129,219,0.26)] transition-transform duration-200 group-hover:scale-105"
        />
        <span class="font-display font-bold text-white tracking-tight text-base sm:text-[17px]">
          {{ clubState.ayarlar.kulupAdi || site.kulupAdi }}
        </span>
      </RouterLink>

      <!-- Orta: Çift tonlu ikonlu yatay sekme menüsü -->
      <nav class="hidden lg:flex items-center gap-1.5" aria-label="Panel menüsü">
        <template v-for="item in memberNav" :key="item.label">
          <RouterLink
            v-if="item.to"
            :to="item.to"
            class="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] text-[13px] transition"
            :class="
              isActiveRoute(item.to)
                ? 'bg-[#5A81DB] text-white font-semibold shadow-sm'
                : 'text-white/85 hover:text-white hover:bg-white/10 font-medium'
            "
          >
            <DuotoneIcon :name="item.icon" class="w-4 h-4 shrink-0" />
            <span>{{ item.label }}</span>
          </RouterLink>

          <a
            v-else
            :href="base + item.href"
            class="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] text-[13px] font-medium text-white/85 hover:text-white hover:bg-white/10 transition"
          >
            <DuotoneIcon :name="item.icon" class="w-4 h-4 shrink-0" />
            <span>{{ item.label }}</span>
          </a>
        </template>
      </nav>

      <!-- Sağ: Ayarlar & Yönetim açılır menüsü -->
      <div class="flex items-center gap-2">
        <div v-if="state.user" class="relative">
          <button
            type="button"
            class="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] text-[13px] font-medium transition"
            :class="
              route.path.startsWith('/admin') || route.path === '/profil' || settingsOpen
                ? 'bg-[#5A81DB] text-white font-semibold'
                : 'text-white/90 hover:text-white hover:bg-white/10'
            "
            @click="settingsOpen = !settingsOpen"
          >
            <DuotoneIcon name="gear" class="w-4 h-4 shrink-0" />
            <span>Ayarlar</span>
            <DuotoneIcon name="chevron-down" class="w-3.5 h-3.5 opacity-80" />
          </button>

          <div
            v-if="settingsOpen"
            class="absolute right-0 mt-2 w-60 rounded-[10px] bg-white text-[#13245B] border border-[#E2E9F3] shadow-[0_12px_32px_rgba(19,36,91,0.14)] p-1.5 text-sm z-50"
          >
            <div class="px-3 py-2 border-b border-slate-100 mb-1">
              <div class="font-display font-bold text-[#13245B] truncate">{{ state.user.ad_soyad }}</div>
              <div class="text-xs text-slate-400 font-mono">@{{ state.user.kullanici_adi }} · {{ isAdmin ? 'Admin' : 'Üye' }}</div>
            </div>

            <RouterLink to="/profil" class="block px-3 py-2 rounded-md hover:bg-[#EEF2F7] text-[#13245B] font-medium">
              Profil &amp; Şifre
            </RouterLink>
            <a
              :href="site.vitrinUrl"
              target="_blank"
              rel="noopener"
              class="block px-3 py-2 rounded-md hover:bg-[#EEF2F7] text-slate-600"
            >
              Tanıtım Vitrini
            </a>

            <template v-if="isAdmin">
              <div class="mt-1 pt-1.5 border-t border-slate-100 px-3 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#5A81DB] font-semibold">
                Yönetim
              </div>
              <RouterLink
                v-for="a in adminNav"
                :key="a.to"
                :to="a.to"
                class="block px-3 py-2 rounded-md hover:bg-[#EEF2F7] text-[#13245B] font-medium"
              >
                {{ a.label }}
              </RouterLink>
            </template>

            <div class="mt-1 pt-1 border-t border-slate-100">
              <button
                type="button"
                class="w-full text-left px-3 py-2 rounded-md hover:bg-rose-50 text-rose-700 font-medium"
                @click="doLogout"
              >
                Çıkış yap
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="lg:hidden p-2 rounded-md text-white hover:bg-white/10"
          aria-label="Menü"
          @click="mobileOpen = !mobileOpen"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>
    </div>

    <!-- Mobil menü -->
    <nav v-if="mobileOpen" class="lg:hidden border-t border-white/10 bg-[#0F1E4D]">
      <div class="container-page py-3 flex flex-col gap-1 text-sm">
        <template v-for="item in memberNav" :key="item.label">
          <RouterLink
            v-if="item.to"
            :to="item.to"
            class="inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg font-medium"
            :class="isActiveRoute(item.to) ? 'bg-[#5A81DB] text-white font-semibold' : 'text-white/85 hover:bg-white/10'"
          >
            <DuotoneIcon :name="item.icon" class="w-4 h-4 shrink-0" />
            <span>{{ item.label }}</span>
          </RouterLink>
          <a v-else :href="base + item.href" class="inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg font-medium text-white/85 hover:bg-white/10">
            <DuotoneIcon :name="item.icon" class="w-4 h-4 shrink-0" />
            <span>{{ item.label }}</span>
          </a>
        </template>

        <template v-if="isAdmin">
          <div class="px-3.5 pt-3 pb-1 text-[11px] font-mono uppercase text-[#8FB0F7]">Yönetim</div>
          <RouterLink
            v-for="a in adminNav"
            :key="a.to"
            :to="a.to"
            class="px-3.5 py-2.5 rounded-lg font-medium text-white/85 hover:bg-white/10"
          >
            {{ a.label }}
          </RouterLink>
        </template>
      </div>
    </nav>
  </header>
</template>
