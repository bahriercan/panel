<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { site } from '../config/site.js'
import { useAuth } from '../stores/auth.js'

const { state, login } = useAuth()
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

function hizliDoldur(kAdi) {
  kullaniciAdi.value = kAdi
  sifre.value = 'onizleme'
  girisYap()
}
</script>

<template>
  <div class="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4">
    <div class="w-full max-w-md space-y-6">
      <div class="text-center">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-[11px] font-mono uppercase tracking-wider text-blue-300">
          Çalışma &amp; Görev Paneli
        </div>
        <h1 class="mt-4 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
          {{ site.kulupAdi }}
        </h1>
        <p class="mt-1.5 text-sm text-slate-400">
          Jira görev panosu, toplantı tutanakları ve doküman arşivi.
        </p>
      </div>

      <form class="card p-6 sm:p-7 space-y-4" @submit.prevent="girisYap">
        <div>
          <label for="login-user" class="block text-xs font-semibold text-slate-600">Kullanıcı adı</label>
          <input
            id="login-user"
            v-model="kullaniciAdi"
            class="input mt-1"
            placeholder="kullanici.adi"
            autocomplete="username"
            required
          />
        </div>

        <div>
          <label for="login-pass" class="block text-xs font-semibold text-slate-600">Şifre</label>
          <input
            id="login-pass"
            v-model="sifre"
            type="password"
            class="input mt-1"
            placeholder="••••••••"
            autocomplete="current-password"
            required
          />
        </div>

        <p v-if="hata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
          {{ hata }}
        </p>

        <button type="submit" class="btn-primary w-full justify-center" :disabled="yukleniyor">
          {{ yukleniyor ? 'Giriş yapılıyor…' : 'Panele giriş yap' }}
        </button>

        <div class="pt-4 border-t border-slate-200 space-y-2">
          <div class="text-[11px] font-mono uppercase tracking-wider text-amber-700 text-center">
            Önizleme Modu (Örnek Veri)
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              class="btn-ghost !py-1.5 !px-2.5 !text-xs justify-center"
              @click="hizliDoldur('admin')"
            >
              Admin önizle
            </button>
            <button
              type="button"
              class="btn-ghost !py-1.5 !px-2.5 !text-xs justify-center"
              @click="hizliDoldur('zeynep.k')"
            >
              Üye önizle (zeynep.k)
            </button>
          </div>
        </div>
      </form>

      <div class="text-center">
        <a :href="site.vitrinUrl" class="text-xs text-slate-400 hover:text-white transition">
          ← Tanıtım sitesine git ({{ site.vitrinUrl.replace('https://', '') }})
        </a>
      </div>
    </div>
  </div>
</template>
