import { createRouter, createWebHistory } from 'vue-router'
import { useAuth, ensureAuthReady } from './stores/auth.js'
import { useClub } from './stores/club.js'
import LoginPage from './pages/LoginPage.vue'

const routes = [
  { path: '/giris', name: 'login', component: LoginPage },
  { path: '/', name: 'panel', component: () => import('./pages/member/PanelPage.vue'), meta: { auth: true } },
  { path: '/panel', redirect: '/' },
  { path: '/gorevler', component: () => import('./pages/member/GorevlerPage.vue'), meta: { auth: true, perm: 'gorevler' } },
  { path: '/projeler', component: () => import('./pages/member/ProjelerPage.vue'), meta: { auth: true, perm: 'projeler' } },
  { path: '/takvim', component: () => import('./pages/member/TakvimPage.vue'), meta: { auth: true, perm: 'takvim' } },
  { path: '/envanter', component: () => import('./pages/member/EnvanterButcePage.vue'), meta: { auth: true, perm: 'envanter_butce' } },
  { path: '/genel', component: () => import('./pages/member/GenelPage.vue'), meta: { auth: true, perm: 'dokumanlar' } },
  { path: '/kilavuz', component: () => import('./pages/member/KilavuzPage.vue'), meta: { auth: true } },
  { path: '/profil', component: () => import('./pages/member/ProfilPage.vue'), meta: { auth: true } },

  // Yönetim
  { path: '/admin/icerik', component: () => import('./pages/admin/IcerikPage.vue'), meta: { auth: true, admin: true } },
  { path: '/admin/kategoriler', component: () => import('./pages/admin/KategorilerPage.vue'), meta: { auth: true, admin: true } },
  { path: '/admin/uyeler', component: () => import('./pages/admin/UyelerPage.vue'), meta: { auth: true, admin: true } },
  { path: '/admin/loglar', component: () => import('./pages/admin/LoglarTrashPage.vue'), meta: { auth: true, admin: true } },

  { path: '/:pathMatch(.*)*', component: () => import('./pages/NotFoundPage.vue'), meta: { auth: true } }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

router.beforeEach(async (to) => {
  await ensureAuthReady()
  const { isLoggedIn, isAdmin, isClubMember, setRedirect } = useAuth()
  if (to.name === 'login' && isLoggedIn.value) {
    return '/'
  }
  if (to.meta.auth && !isLoggedIn.value) {
    setRedirect(to.fullPath)
    return { name: 'login' }
  }
  if (to.meta.admin && !isAdmin.value) {
    return '/'
  }
  if (to.meta.perm && isClubMember.value) {
    const { state: clubState, yukle, bolumGorebilirMi } = useClub()
    if (!clubState.yuklendi) {
      await yukle()
    }
    if (!bolumGorebilirMi(to.meta.perm)) {
      return '/'
    }
  }
})

// Yeni sürüm yayınlandığında eski sekmede kalan JS parçası 404 verirse sayfayı otomatik yenile
router.onError((err, to) => {
  const msg = String(err?.message || '')
  if (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed')
  ) {
    window.location.assign(to.fullPath)
  }
})

export default router
