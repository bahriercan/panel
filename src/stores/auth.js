import { reactive, computed } from 'vue'
import { supabase, kullaniciAdiToEmail } from '../lib/supabase.js'

const state = reactive({
  user: null, // { id, kullanici_adi, ad_soyad, ekip, rol, aktif, must_change_password }
  ready: false,
  redirectTo: null
})

let initPromise = null

async function profilYukle(authUser) {
  if (!authUser) {
    state.user = null
    return null
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('id, kullanici_adi, ad_soyad, ekip, rol, aktif, must_change_password')
    .eq('id', authUser.id)
    .maybeSingle()

  if (error || !data) {
    state.user = null
    return null
  }

  if (!data.aktif) {
    await supabase.auth.signOut()
    state.user = null
    throw new Error('Bu üye hesabı pasifleştirilmiş.')
  }

  state.user = data
  return data
}

export function ensureAuthReady() {
  if (initPromise) return initPromise
  initPromise = (async () => {
    try {
      const { data } = await supabase.auth.getSession()
      if (data?.session?.user) {
        await profilYukle(data.session.user)
      }
    } catch {
      state.user = null
    } finally {
      state.ready = true
    }

    supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        state.user = null
      } else if (!state.user || state.user.id !== session.user.id) {
        profilYukle(session.user).catch(() => {
          state.user = null
        })
      }
    })
  })()
  return initPromise
}

export function rolEtiketi(rol) {
  if (rol === 'admin') return 'Admin'
  if (rol === 'kulup_uyesi') return 'Kulüp Üyesi'
  return 'TEKNOFEST Takımı'
}

export function useAuth() {
  const isLoggedIn = computed(() => !!state.user)
  const isAdmin = computed(() => state.user?.rol === 'admin')
  const isTeamMember = computed(() => state.user?.rol === 'admin' || state.user?.rol === 'uye')
  const isClubMember = computed(() => state.user?.rol === 'kulup_uyesi')
  const canWrite = computed(() => isTeamMember.value)

  async function login(kullaniciAdi, sifre) {
    const email = kullaniciAdiToEmail(kullaniciAdi)
    if (!email || !sifre) throw new Error('Kullanıcı adı ve şifre gerekli.')

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: sifre
    })

    if (error) {
      throw new Error('Kullanıcı adı veya şifre hatalı.')
    }

    const profil = await profilYukle(data.user)
    if (!profil) {
      await supabase.auth.signOut()
      throw new Error('Üye profili bulunamadı. Lütfen SQL kurulumunun çalıştırıldığından emin olun.')
    }
    return profil
  }

  async function logout() {
    await supabase.auth.signOut()
    state.user = null
  }

  async function changePassword(yeniSifre) {
    if (!yeniSifre || yeniSifre.length < 6) {
      throw new Error('Yeni şifre en az 6 karakter olmalıdır.')
    }
    const { error } = await supabase.auth.updateUser({ password: yeniSifre })
    if (error) throw new Error(error.message)

    if (state.user) {
      const { error: dbErr } = await supabase
        .from('profiles')
        .update({ must_change_password: false })
        .eq('id', state.user.id)
      if (!dbErr) {
        state.user.must_change_password = false
      }
    }
  }

  function setRedirect(path) {
    state.redirectTo = path
  }

  return {
    state,
    isLoggedIn,
    isAdmin,
    isTeamMember,
    isClubMember,
    canWrite,
    rolEtiketi,
    login,
    logout,
    changePassword,
    profilYukle,
    setRedirect
  }
}
