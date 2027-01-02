<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { site } from '../config/site.js'
import { useAuth } from '../stores/auth.js'
import { useTheme } from '../stores/theme.js'
import DuotoneIcon from '../components/DuotoneIcon.vue'
import ClubLogo from '../components/ClubLogo.vue'

const { state, login } = useAuth()
const { isDark, toggleTheme } = useTheme()
const router = useRouter()

const kullaniciAdi = ref('')
const sifre = ref('')
const hata = ref('')
const yukleniyor = ref(false)

async function girisYap() {
  hata.value = ''
  yukleniyor.value = true
  try {
    await login(kullaniciAdi.value.trim(), sifre.value)
    sifre.value = ''
    router.push(state.redirectTo || '/')
  } catch (e) {
    hata.value = e.message
  } finally {
    yukleniyor.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#EEF2F7] flex flex-col">
    <!-- Üst lacivert marka şeridi -->
    <header class="bg-[#13245B] text-white shadow-[0_4px_18px_rgba(19,36,91,0.16)]">
      <div class="container-page h-[68px] flex items-center justify-between">
        <div class="flex items-center gap-3">
          <ClubLogo
            variant="header"
            size-class="h-[42px] w-auto shrink-0 object-contain drop-shadow-[0_2px_8px_rgba(90,129,219,0.26)]"
          />
          <span class="font-display font-bold text-white tracking-tight text-base sm:text-[17px]">
            {{ site.kulupAdi }}
          </span>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            :aria-label="isDark ? 'Aydınlık moda geç' : 'Karanlık moda geç'"
            :title="isDark ? 'Aydınlık mod' : 'Karanlık mod'"
            class="p-2 rounded-[8px] text-white/90 hover:text-white hover:bg-white/10 transition"
            @click="toggleTheme"
          >
            <DuotoneIcon :name="isDark ? 'sun' : 'moon'" class="w-4 h-4" />
          </button>
          <a
            :href="site.vitrinUrl"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#5A81DB] hover:bg-[#486EC8] text-white text-xs font-semibold transition"
          >
            <span>Tanıtım Vitrini</span>
            <span>↗</span>
          </a>
        </div>
      </div>
    </header>

    <!-- Ortalanmış beyaz giriş kartı -->
    <div class="flex-1 flex flex-col justify-center items-center p-4">
      <div class="w-full max-w-md space-y-5">
        <div class="card px-7 py-6 flex items-center gap-4">
          <ClubLogo :variant="isDark ? 'header' : 'navy'" size-class="h-12 w-auto shrink-0 object-contain" />
          <div>
            <h1 class="font-display text-lg sm:text-xl font-bold text-[#13245B]">Üye &amp; Görev Paneli</h1>
            <p class="text-xs text-slate-500 mt-0.5">Jira görev panosu, toplantı arşivi ve kulüp dokümanları</p>
          </div>
        </div>

        <form class="card p-7 space-y-4" @submit.prevent="girisYap">
          <div>
            <label for="login-user" class="block text-xs font-semibold text-[#13245B]">Kullanıcı adı</label>
            <input
              id="login-user"
              v-model="kullaniciAdi"
              class="input mt-1.5"
              placeholder="kullanici.adi"
              autocomplete="username"
              required
            />
          </div>

          <div>
            <label for="login-pass" class="block text-xs font-semibold text-[#13245B]">Şifre</label>
            <input
              id="login-pass"
              v-model="sifre"
              type="password"
              class="input mt-1.5"
              placeholder="••••••••"
              autocomplete="current-password"
              required
            />
          </div>

          <p v-if="hata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
            {{ hata }}
          </p>

          <button type="submit" class="btn-primary w-full justify-center !py-3" :disabled="yukleniyor">
            <span>{{ yukleniyor ? 'Giriş yapılıyor…' : 'Panele giriş yap' }}</span>
            <span v-if="!yukleniyor" aria-hidden="true">→</span>
          </button>

          <p class="text-[11px] text-slate-400 text-center pt-1">
            Hesaplar yalnızca davetle oluşturulur. Şifre sıfırlama için kulüp yöneticisine başvur.
          </p>
        </form>
      </div>
    </div>
  </div>
</template>
