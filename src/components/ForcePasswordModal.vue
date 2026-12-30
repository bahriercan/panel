<script setup>
import { ref } from 'vue'
import { useAuth } from '../stores/auth.js'

const { state, changePassword, logout } = useAuth()

const yeniSifre = ref('')
const yeniSifreTekrar = ref('')
const hata = ref('')
const kaydediliyor = ref(false)

async function kaydet() {
  hata.value = ''
  if (yeniSifre.value.length < 6) {
    hata.value = 'Şifre en az 6 karakter olmalıdır.'
    return
  }
  if (yeniSifre.value !== yeniSifreTekrar.value) {
    hata.value = 'Girilen şifreler eşleşmiyor.'
    return
  }
  kaydediliyor.value = true
  try {
    await changePassword(yeniSifre.value)
    yeniSifre.value = ''
    yeniSifreTekrar.value = ''
  } catch (e) {
    hata.value = e.message
  } finally {
    kaydediliyor.value = false
  }
}
</script>

<template>
  <div
    v-if="state.user?.must_change_password"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
  >
    <form class="card w-full max-w-md p-6 space-y-4" @submit.prevent="kaydet">
      <div>
        <span class="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-700">
          İlk Giriş Güvenliği
        </span>
        <h2 class="mt-2 font-display text-lg font-bold text-navy">Yeni Şifreni Belirle</h2>
        <p class="text-xs text-slate-500 mt-0.5">
          Devam etmeden önce geçici davet şifreni yalnızca senin bildiğin yeni bir şifreyle değiştirmelisin.
        </p>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Yeni şifre (en az 6 karakter)</label>
        <input v-model="yeniSifre" type="password" class="input mt-1" autocomplete="new-password" required />
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Yeni şifre (tekrar)</label>
        <input v-model="yeniSifreTekrar" type="password" class="input mt-1" autocomplete="new-password" required />
      </div>

      <p v-if="hata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
        {{ hata }}
      </p>

      <div class="flex items-center justify-between pt-2">
        <button type="button" class="text-xs text-slate-500 hover:text-navy" @click="logout">Çıkış yap</button>
        <button type="submit" class="btn-primary" :disabled="kaydediliyor">
          {{ kaydediliyor ? 'Kaydediliyor…' : 'Şifreyi kaydet ve devam et' }}
        </button>
      </div>
    </form>
  </div>
</template>
