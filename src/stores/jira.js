import { reactive, computed } from 'vue'
import {
  projeler,
  panoSutunlari as baslangicSutunlar,
  gorevTurleri,
  gorevOncelikleri,
  sprintler as baslangicSprintler,
  epicler as baslangicEpicler,
  gorevler as baslangicGorevler,
  BUGUN
} from '../data/ornek.js'
import { useAuth } from './auth.js'

// Merkezi reaktif Jira / Görev store'u.
// Supabase bağlandığında bu fonksiyonlar doğrudan tablolara (`issues`, `sprints`, `epics`, `board_columns`) yazacak.
const state = reactive({
  sutunlar: baslangicSutunlar.map((s) => ({ ...s })),
  sprintler: baslangicSprintler.map((s) => ({ ...s })),
  epicler: baslangicEpicler.map((e) => ({ ...e })),
  gorevler: baslangicGorevler.map((g) => ({
    ...g,
    etiketler: [...(g.etiketler || [])],
    alt_gorevler: (g.alt_gorevler || []).map((sg) => ({ ...sg })),
    yorumlar: (g.yorumlar || []).map((y) => ({ ...y }))
  }))
})

export function useJira() {
  const { state: authState, isAdmin } = useAuth()

  const sutunBul = (id) => state.sutunlar.find((s) => s.id === id)
  const turBul = (id) => gorevTurleri.find((t) => t.id === id) || gorevTurleri[0]
  const oncelikBul = (id) => gorevOncelikleri.find((o) => o.id === id) || gorevOncelikleri[2]
  const sprintBul = (id) => state.sprintler.find((s) => s.id === id)
  const epicBul = (id) => state.epicler.find((e) => e.id === id)
  const gorevBul = (id) => state.gorevler.find((g) => g.id === id)

  const sonSutunId = computed(() => state.sutunlar[state.sutunlar.length - 1]?.id || 'done')

  function tamamlandiMi(gorev) {
    return gorev.durum === 'done' || gorev.durum === sonSutunId.value
  }

  function geciktiMi(gorev) {
    if (!gorev.son_tarih || tamamlandiMi(gorev)) return false
    const bugunStr = BUGUN.toISOString().slice(0, 10)
    return gorev.son_tarih < bugunStr
  }

  function yeniGorevKoduUret(projeId) {
    const proje = projeler.find((p) => p.id === projeId)
    const prefix = proje?.kod || 'KLP'
    const mevcutSayilar = state.gorevler
      .filter((g) => g.kod.startsWith(prefix + '-'))
      .map((g) => parseInt(g.kod.split('-')[1], 10))
      .filter((n) => !Number.isNaN(n))
    const sonraki = mevcutSayilar.length ? Math.max(...mevcutSayilar) + 1 : 1
    return `${prefix}-${sonraki}`
  }

  // ---- Üyelerin yapabileceği işlemler ----
  function gorevOlustur(veri) {
    const olusturanId = authState.user?.id || 'u1'
    const yeni = {
      id: 'g-' + Date.now(),
      kod: yeniGorevKoduUret(veri.proje || null),
      proje: veri.proje || null,
      epic: veri.epic || null,
      sprint: veri.sprint || null,
      baslik: veri.baslik.trim(),
      aciklama: (veri.aciklama || '').trim(),
      tur: veri.tur || 'gorev',
      durum: veri.durum || state.sutunlar[0]?.id || 'todo',
      oncelik: veri.oncelik || 'orta',
      sorumlu: veri.sorumlu || null,
      olusturan: olusturanId,
      son_tarih: veri.son_tarih || '',
      puan: Number(veri.puan) || 3,
      etiketler: Array.isArray(veri.etiketler) ? veri.etiketler : [],
      alt_gorevler: [],
      yorumlar: []
    }
    state.gorevler.unshift(yeni)
    return yeni
  }

  function gorevGuncelle(id, yama) {
    const g = gorevBul(id)
    if (!g) return
    Object.assign(g, yama)
  }

  function gorevTasi(id, yeniDurum, yeniSprint) {
    const g = gorevBul(id)
    if (!g) return
    if (yeniDurum !== undefined) g.durum = yeniDurum
    if (yeniSprint !== undefined) g.sprint = yeniSprint
  }

  function altGorevEkle(gorevId, baslik) {
    const g = gorevBul(gorevId)
    if (!g || !baslik.trim()) return
    g.alt_gorevler.push({
      id: 'sg-' + Date.now(),
      baslik: baslik.trim(),
      tamam: false
    })
  }

  function altGorevDegistir(gorevId, altId) {
    const g = gorevBul(gorevId)
    const sg = g?.alt_gorevler.find((x) => x.id === altId)
    if (sg) sg.tamam = !sg.tamam
  }

  function altGorevSil(gorevId, altId) {
    const g = gorevBul(gorevId)
    if (!g) return
    g.alt_gorevler = g.alt_gorevler.filter((x) => x.id !== altId)
  }

  function yorumEkle(gorevId, metin) {
    const g = gorevBul(gorevId)
    if (!g || !metin.trim()) return
    g.yorumlar.push({
      id: 'c-' + Date.now(),
      yazar: authState.user?.id || 'u1',
      yazar_ad: authState.user?.ad_soyad || 'Üye',
      tarih: new Date().toISOString(),
      metin: metin.trim()
    })
  }

  // ---- Yalnızca Admin işlemleri ----
  function yetkiKontrol() {
    if (!isAdmin.value) {
      throw new Error('Bu işlem için Admin yetkisi gerekiyor.')
    }
  }

  function gorevSil(id) {
    yetkiKontrol()
    state.gorevler = state.gorevler.filter((g) => g.id !== id)
  }

  function sutunEkle(ad, renk = 'slate') {
    yetkiKontrol()
    if (!ad.trim()) return
    const slug = 'col-' + Date.now()
    state.sutunlar.push({ id: slug, ad: ad.trim(), renk })
  }

  function sutunYenidenAdlandir(id, yeniAd) {
    yetkiKontrol()
    const s = sutunBul(id)
    if (s && yeniAd.trim()) s.ad = yeniAd.trim()
  }

  function sutunSirala(idx, yon) {
    yetkiKontrol()
    const hedef = idx + yon
    if (hedef < 0 || hedef >= state.sutunlar.length) return
    const kopya = [...state.sutunlar]
    ;[kopya[idx], kopya[hedef]] = [kopya[hedef], kopya[idx]]
    state.sutunlar = kopya
  }

  function sutunSil(id) {
    yetkiKontrol()
    if (state.sutunlar.length <= 1) return
    const yedekId = state.sutunlar.find((s) => s.id !== id)?.id
    state.gorevler.forEach((g) => {
      if (g.durum === id) g.durum = yedekId
    })
    state.sutunlar = state.sutunlar.filter((s) => s.id !== id)
  }

  function sprintOlustur(veri) {
    yetkiKontrol()
    const yeni = {
      id: 'sp-' + Date.now(),
      proje: veri.proje || 'p1',
      ad: veri.ad.trim(),
      hedef: (veri.hedef || '').trim(),
      baslangic: veri.baslangic,
      bitis: veri.bitis,
      durum: 'planlandi'
    }
    state.sprintler.push(yeni)
    return yeni
  }

  function sprintDurumGuncelle(id, yeniDurum) {
    yetkiKontrol()
    const sp = sprintBul(id)
    if (!sp) return
    sp.durum = yeniDurum
    if (yeniDurum === 'tamamlandi') {
      // Tamamlanmamış görevleri Backlog'a geri taşı
      state.gorevler.forEach((g) => {
        if (g.sprint === id && !tamamlandiMi(g)) {
          g.sprint = null
        }
      })
    }
  }

  function sprintSil(id) {
    yetkiKontrol()
    state.gorevler.forEach((g) => {
      if (g.sprint === id) g.sprint = null
    })
    state.sprintler = state.sprintler.filter((s) => s.id !== id)
  }

  function epicOlustur(veri) {
    yetkiKontrol()
    const proje = projeler.find((p) => p.id === veri.proje)
    const prefix = proje?.kod || 'KLP'
    const sayi = state.epicler.filter((e) => e.proje === veri.proje).length + 1
    const yeni = {
      id: 'ep-' + Date.now(),
      kod: `${prefix}-E${sayi}`,
      proje: veri.proje || 'p1',
      baslik: veri.baslik.trim(),
      renk: veri.renk || 'blue',
      baslangic: veri.baslangic,
      bitis: veri.bitis
    }
    state.epicler.push(yeni)
    return yeni
  }

  function epicSil(id) {
    yetkiKontrol()
    state.gorevler.forEach((g) => {
      if (g.epic === id) g.epic = null
    })
    state.epicler = state.epicler.filter((e) => e.id !== id)
  }

  return {
    state,
    gorevTurleri,
    gorevOncelikleri,
    sutunBul,
    turBul,
    oncelikBul,
    sprintBul,
    epicBul,
    gorevBul,
    tamamlandiMi,
    geciktiMi,
    gorevOlustur,
    gorevGuncelle,
    gorevTasi,
    gorevSil,
    altGorevEkle,
    altGorevDegistir,
    altGorevSil,
    yorumEkle,
    sutunEkle,
    sutunYenidenAdlandir,
    sutunSirala,
    sutunSil,
    sprintOlustur,
    sprintDurumGuncelle,
    sprintSil,
    epicOlustur,
    epicSil
  }
}
