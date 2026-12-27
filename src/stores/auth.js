import { reactive, computed } from 'vue'
import { uyeler } from '../data/ornek.js'

// Oturum durumu. Supabase bağlandığında (`VITE_SUPABASE_URL`) gerçek kimlik doğrulama devreye girer.
// Supabase bağlanana kadar önizleme oturumu açıktır (içeride yalnızca örnek veri bulunur).
const state = reactive({
  user: null, // { id, kullanici_adi, ad_soyad, rol: 'admin' | 'uye' }
  redirectTo: null
})

const DEMO_KEY = 'gau-panel-onizleme-oturum'
try {
  const saved = sessionStorage.getItem(DEMO_KEY)
  if (saved) state.user = JSON.parse(saved)
} catch {
  // sessionStorage kapalıysa yoksay
}

export function useAuth() {
  const isLoggedIn = computed(() => !!state.user)
  const isAdmin = computed(() => state.user?.rol === 'admin')

  async function login(kullaniciAdi, sifre) {
    if (!kullaniciAdi || !sifre) throw new Error('Kullanıcı adı ve şifre gerekli.')
    const eslesen = uyeler.find((u) => u.kullanici_adi.toLowerCase() === kullaniciAdi.toLowerCase())
    if (eslesen && !eslesen.aktif) {
      throw new Error('Bu üye hesabı pasifleştirilmiş.')
    }
    state.user = eslesen
      ? { id: eslesen.id, kullanici_adi: eslesen.kullanici_adi, ad_soyad: eslesen.ad_soyad, rol: eslesen.rol }
      : {
          id: kullaniciAdi === 'admin' ? 'u1' : 'u-demo',
          kullanici_adi: kullaniciAdi,
          ad_soyad: kullaniciAdi === 'admin' ? 'Bahri Ercan' : kullaniciAdi,
          rol: kullaniciAdi === 'admin' ? 'admin' : 'uye'
        }
    try {
      sessionStorage.setItem(DEMO_KEY, JSON.stringify(state.user))
    } catch {
      // yoksay
    }
  }

  function logout() {
    state.user = null
    try {
      sessionStorage.removeItem(DEMO_KEY)
    } catch {
      // yoksay
    }
  }

  function setRedirect(path) {
    state.redirectTo = path
  }

  return { state, isLoggedIn, isAdmin, login, logout, setRedirect }
}
