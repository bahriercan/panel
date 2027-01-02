<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { site, memberNav, adminNav } from '../config/site.js'
import { useAuth, rolEtiketi } from '../stores/auth.js'
import { useClub } from '../stores/club.js'
import { useJira } from '../stores/jira.js'
import { useTheme } from '../stores/theme.js'
import { kisaTarih, saat } from '../lib/format.js'
import DuotoneIcon from './DuotoneIcon.vue'
import ClubLogo from './ClubLogo.vue'

const emit = defineEmits(['open-search'])

const { state, isAdmin, logout } = useAuth()
const { isDark, toggleTheme } = useTheme()
const {
  state: clubState,
  bolumGorebilirMi,
  uyeBul,
  sifirla: clubSifirla,
  bildirimOkunduIsaretle,
  tumBildirimleriOkunduYap,
  jsonYedekIndir
} = useClub()
const { state: jiraState, geciktiMi, tamamlandiMi } = useJira()

const gorunurMenu = computed(() =>
  memberNav.filter((item) => !item.perm || bolumGorebilirMi(item.perm))
)

const route = useRoute()
const router = useRouter()
const base = import.meta.env.BASE_URL

const mobileOpen = ref(false)
const settingsOpen = ref(false)
const bellOpen = ref(false)
const bellTab = ref('bildirimler') // 'bildirimler' | 'hareketler'

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
    settingsOpen.value = false
    bellOpen.value = false
  }
)

function isActiveRoute(to) {
  if (!to) return false
  if (to === '/') return route.path === '/'
  return route.path === to || route.path.startsWith(to + '/')
}

// Akıllı canlı hatırlatmalar (üzerindeki geciken görevler + 7 gün içindeki TEKNOFEST teslimleri)
const canliUyarilar = computed(() => {
  const uid = state.user?.id
  const liste = []
  if (uid) {
    const gecikenler = jiraState.gorevler.filter((g) => g.sorumlu === uid && !tamamlandiMi(g) && geciktiMi(g))
    for (const g of gecikenler.slice(0, 3)) {
      liste.push({
        id: 'due-' + g.id,
        baslik: `Son tarihi geçen görev: ${g.kod}`,
        detay: g.baslik,
        hedef_yol: '/gorevler',
        canli: true
      })
    }
  }
  const simdi = Date.now()
  for (const m of clubState.teslimler) {
    if (m.durum !== 'aktif') continue
    const kalanGun = Math.ceil((new Date(m.hedef_tarih).getTime() - simdi) / 86400000)
    if (kalanGun >= 0 && kalanGun <= 7) {
      liste.push({
        id: 'mil-' + m.id,
        baslik: `${m.asama_kodu} teslimine ${kalanGun === 0 ? 'bugün' : kalanGun + ' gün'} kaldı`,
        detay: m.baslik,
        hedef_yol: '/',
        canli: true
      })
    }
  }
  return liste
})

const okunmamisSayisi = computed(
  () => clubState.bildirimler.filter((b) => !b.okundu).length + canliUyarilar.value.length
)

async function bildirimAc(b) {
  bellOpen.value = false
  if (!b.canli && !b.okundu) {
    await bildirimOkunduIsaretle(b.id)
  }
  if (b.hedef_yol) {
    router.push(b.hedef_yol)
  }
}

function toggleBell() {
  settingsOpen.value = false
  bellOpen.value = !bellOpen.value
}

function toggleSettings() {
  bellOpen.value = false
  settingsOpen.value = !settingsOpen.value
}

async function yedekAl() {
  settingsOpen.value = false
  await jsonYedekIndir()
}

async function doLogout() {
  await logout()
  clubSifirla()
  router.push('/giris')
}
</script>

<template>
  <header class="sticky top-0 z-40 bg-[#13245B] text-white shadow-[0_4px_18px_rgba(19,36,91,0.16)] print:hidden">
    <div class="container-page h-[68px] flex items-center justify-between gap-3">
      <!-- Sol: Kulüp amblemi + isim -->
      <RouterLink to="/" class="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink group">
        <ClubLogo
          variant="header"
          size-class="h-[36px] sm:h-[42px] w-auto shrink-0 object-contain drop-shadow-[0_2px_8px_rgba(90,129,219,0.26)] transition-transform duration-200 group-hover:scale-105"
        />
        <span class="font-display font-bold text-white tracking-tight text-sm sm:text-[16px] truncate">
          {{ clubState.ayarlar.kulupAdi || site.kulupAdi }}
        </span>
      </RouterLink>

      <!-- Orta: Çift tonlu ikonlu yatay sekme menüsü -->
      <nav class="hidden xl:flex items-center gap-1" aria-label="Panel menüsü">
        <template v-for="item in gorunurMenu" :key="item.label">
          <RouterLink
            v-if="item.to"
            :to="item.to"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] text-[13px] transition"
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
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] text-[13px] font-medium text-white/85 hover:text-white hover:bg-white/10 transition"
          >
            <DuotoneIcon :name="item.icon" class="w-4 h-4 shrink-0" />
            <span>{{ item.label }}</span>
          </a>
        </template>
      </nav>

      <!-- Sağ: Hızlı Arama (Cmd+K) + Bildirim Zili + Ayarlar -->
      <div class="flex items-center gap-1.5">
        <!-- Cmd+K Hızlı Arama -->
        <button
          type="button"
          title="Hızlı Arama (⌘K / Ctrl+K)"
          class="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] bg-white/10 hover:bg-white/15 text-white/90 text-xs transition"
          @click="emit('open-search')"
        >
          <DuotoneIcon name="search" class="w-4 h-4 shrink-0" />
          <span class="hidden md:inline text-white/75">Ara…</span>
          <kbd class="hidden sm:inline px-1.5 py-0.5 rounded bg-white/10 font-mono text-[10px] text-white/80">⌘K</kbd>
        </button>

        <!-- Karanlık / Aydınlık Mod Değiştirici -->
        <button
          v-if="state.user"
          type="button"
          :aria-label="isDark ? 'Aydınlık moda geç' : 'Karanlık moda geç'"
          :title="isDark ? 'Aydınlık mod' : 'Karanlık mod'"
          class="p-2 rounded-[8px] text-white/90 hover:text-white hover:bg-white/10 transition"
          @click="toggleTheme"
        >
          <DuotoneIcon :name="isDark ? 'sun' : 'moon'" class="w-4 h-4" />
        </button>

        <!-- Kullanım Kılavuzu kısayolu -->
        <RouterLink
          v-if="state.user"
          to="/kilavuz"
          aria-label="Kullanım Kılavuzu"
          title="Panel Kullanım Kılavuzu"
          class="p-2 rounded-[8px] transition"
          :class="isActiveRoute('/kilavuz') ? 'bg-[#5A81DB] text-white' : 'text-white/90 hover:text-white hover:bg-white/10'"
        >
          <DuotoneIcon name="help" class="w-4 h-4" />
        </RouterLink>

        <!-- Bildirim Zili & Aktivite Akışı -->
        <div v-if="state.user" class="relative">
          <button
            type="button"
            aria-label="Bildirimler"
            class="relative p-2 rounded-[8px] transition"
            :class="bellOpen ? 'bg-[#5A81DB] text-white' : 'text-white/90 hover:text-white hover:bg-white/10'"
            @click="toggleBell"
          >
            <DuotoneIcon name="bell" class="w-4 h-4" />
            <span
              v-if="okunmamisSayisi > 0"
              class="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white font-mono text-[10px] font-bold grid place-items-center ring-2 ring-[#13245B]"
            >
              {{ okunmamisSayisi > 9 ? '9+' : okunmamisSayisi }}
            </span>
          </button>

          <div
            v-if="bellOpen"
            class="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[74px] sm:top-auto sm:mt-2 sm:w-96 rounded-[10px] bg-white text-[#13245B] border border-[#E2E9F3] shadow-[0_14px_36px_rgba(19,36,91,0.16)] overflow-hidden z-50"
          >
            <div class="px-3.5 py-2.5 bg-[#F8FAFE] border-b border-slate-100 flex items-center justify-between gap-2">
              <div class="inline-flex rounded-md bg-[#EEF2F7] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  class="px-2.5 py-1 rounded transition"
                  :class="bellTab === 'bildirimler' ? 'bg-white text-[#13245B] shadow-2xs' : 'text-slate-500'"
                  @click="bellTab = 'bildirimler'"
                >
                  Bildirimler ({{ okunmamisSayisi }})
                </button>
                <button
                  type="button"
                  class="px-2.5 py-1 rounded transition"
                  :class="bellTab === 'hareketler' ? 'bg-white text-[#13245B] shadow-2xs' : 'text-slate-500'"
                  @click="bellTab = 'hareketler'"
                >
                  Son Hareketler
                </button>
              </div>

              <button
                v-if="bellTab === 'bildirimler' && clubState.bildirimler.some((b) => !b.okundu)"
                type="button"
                class="text-[11px] font-semibold text-[#5A81DB] hover:underline"
                @click="tumBildirimleriOkunduYap"
              >
                Okundu yap
              </button>
            </div>

            <!-- Bildirimler sekmesi -->
            <div v-if="bellTab === 'bildirimler'" class="max-h-80 overflow-y-auto divide-y divide-slate-100">
              <button
                v-for="u in canliUyarilar"
                :key="u.id"
                type="button"
                class="w-full px-4 py-3 text-left bg-amber-50/50 hover:bg-amber-50 flex items-start gap-2.5 transition"
                @click="bildirimAc(u)"
              >
                <DuotoneIcon name="timer" class="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-bold text-[#13245B]">{{ u.baslik }}</div>
                  <div class="text-xs text-slate-500 truncate mt-0.5">{{ u.detay }}</div>
                </div>
              </button>

              <button
                v-for="b in clubState.bildirimler"
                :key="b.id"
                type="button"
                class="w-full px-4 py-3 text-left hover:bg-[#F3F6FC] flex items-start gap-2.5 transition"
                :class="!b.okundu ? 'bg-[#EEF2F7]/60' : ''"
                @click="bildirimAc(b)"
              >
                <span
                  class="mt-1.5 w-2 h-2 rounded-full shrink-0"
                  :class="!b.okundu ? 'bg-[#5A81DB]' : 'bg-slate-300'"
                ></span>
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-semibold text-[#13245B]">{{ b.baslik }}</div>
                  <div v-if="b.detay" class="text-xs text-slate-500 truncate mt-0.5">{{ b.detay }}</div>
                  <div class="text-[10px] font-mono text-slate-400 mt-1">
                    {{ kisaTarih(b.created_at) }} {{ saat(b.created_at) }}
                  </div>
                </div>
              </button>

              <div v-if="!canliUyarilar.length && !clubState.bildirimler.length" class="py-10 text-center text-xs text-slate-400">
                Yeni bildirimin yok.
              </div>
            </div>

            <!-- Son Hareketler sekmesi -->
            <div v-else class="max-h-80 overflow-y-auto divide-y divide-slate-100">
              <button
                v-for="a in clubState.aktiviteler"
                :key="a.id"
                type="button"
                class="w-full px-4 py-3 text-left hover:bg-[#F3F6FC] flex items-start gap-2.5 transition"
                @click="bellOpen = false; router.push(a.hedef_yol || '/')"
              >
                <DuotoneIcon name="activity" class="w-4 h-4 text-[#5A81DB] shrink-0 mt-0.5" />
                <div class="min-w-0 flex-1">
                  <div class="text-xs text-[#13245B]">
                    <strong v-if="a.actor_id && uyeBul(a.actor_id)" class="font-bold">
                      {{ uyeBul(a.actor_id).ad_soyad }}:
                    </strong>
                    {{ a.ozet }}
                  </div>
                  <div class="text-[10px] font-mono text-slate-400 mt-0.5">
                    {{ kisaTarih(a.created_at) }} {{ saat(a.created_at) }}
                  </div>
                </div>
              </button>

              <div v-if="!clubState.aktiviteler.length" class="py-10 text-center text-xs text-slate-400">
                Henüz kayıtlı hareket bulunmuyor.
              </div>
            </div>
          </div>
        </div>

        <!-- Ayarlar & Yönetim -->
        <div v-if="state.user" class="relative">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] text-[13px] font-medium transition"
            :class="
              route.path.startsWith('/admin') || route.path === '/profil' || settingsOpen
                ? 'bg-[#5A81DB] text-white font-semibold'
                : 'text-white/90 hover:text-white hover:bg-white/10'
            "
            @click="toggleSettings"
          >
            <DuotoneIcon name="gear" class="w-4 h-4 shrink-0" />
            <span class="hidden sm:inline">Ayarlar</span>
            <DuotoneIcon name="chevron-down" class="w-3.5 h-3.5 opacity-80" />
          </button>

          <div
            v-if="settingsOpen"
            class="absolute right-0 mt-2 w-60 rounded-[10px] bg-white text-[#13245B] border border-[#E2E9F3] shadow-[0_12px_32px_rgba(19,36,91,0.14)] p-1.5 text-sm z-50"
          >
            <div class="px-3 py-2 border-b border-slate-100 mb-1">
              <div class="font-display font-bold text-[#13245B] truncate">{{ state.user.ad_soyad }}</div>
              <div class="text-xs text-slate-400 font-mono">@{{ state.user.kullanici_adi }} · {{ rolEtiketi(state.user.rol) }}</div>
            </div>

            <RouterLink to="/profil" class="block px-3 py-2 rounded-md hover:bg-[#EEF2F7] text-[#13245B] font-medium">
              Profil &amp; Şifre
            </RouterLink>
            <RouterLink to="/kilavuz" class="block px-3 py-2 rounded-md hover:bg-[#EEF2F7] text-[#13245B] font-medium">
              Kullanım Kılavuzu
            </RouterLink>
            <button
              type="button"
              class="w-full text-left px-3 py-2 rounded-md hover:bg-[#EEF2F7] text-[#13245B] font-medium inline-flex items-center justify-between"
              @click="toggleTheme"
            >
              <span>{{ isDark ? 'Aydınlık Mod' : 'Karanlık Mod' }}</span>
              <DuotoneIcon :name="isDark ? 'sun' : 'moon'" class="w-4 h-4 text-[#5A81DB]" />
            </button>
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
              <button
                type="button"
                class="w-full text-left px-3 py-2 rounded-md hover:bg-[#EEF2F7] text-[#13245B] font-medium inline-flex items-center justify-between"
                @click="yedekAl"
              >
                <span>Veritabanı Yedeği (.json)</span>
                <DuotoneIcon name="download" class="w-3.5 h-3.5 text-[#5A81DB]" />
              </button>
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
          class="xl:hidden p-2 rounded-md text-white hover:bg-white/10"
          aria-label="Menü"
          @click="mobileOpen = !mobileOpen"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>
    </div>

    <!-- Mobil / Tablet menü -->
    <nav v-if="mobileOpen" class="xl:hidden border-t border-white/10 bg-[#0F1E4D]">
      <div class="container-page py-3 flex flex-col gap-1 text-sm">
        <template v-for="item in gorunurMenu" :key="item.label">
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
