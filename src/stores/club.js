import { reactive, computed } from 'vue'
import { supabase } from '../lib/supabase.js'
import { useAuth } from './auth.js'

const varsayilanKulupIzinleri = () => ({
  gorevler: false,
  projeler: false,
  takvim: false,
  dokumanlar: false,
  analiz: false,
  envanter_butce: false,
  dokuman_kategorileri: [],
  etkinlik_turleri: []
})

const varsayilanAyarlar = () => ({
  kulupAdi: 'GAÜ Teknoloji Kulübü',
  kisaAd: 'GAÜ',
  slogan: 'Okulumuzun teknoloji kulübü ve TEKNOFEST takımı',
  aciklama:
    'Birlikte tasarlıyor, kodluyor ve üretiyoruz. TEKNOFEST yolculuğumuzu, toplantılarımızı ve çalışmalarımızı burada takip edebilirsiniz.',
  hedefSezon: '2027',
  sosyal: {
    github: 'https://github.com/bahriercan',
    instagram: 'https://instagram.com/gauteknolojikulubu',
    eposta: 'gauteknolojikulubu@gmail.com'
  }
})

function assertSuccess(result) {
  if (result.error) throw new Error(result.error.message)
  return result.data
}

const state = reactive({
  yukleniyor: false,
  yuklendi: false,
  hata: '',
  uyeler: [],
  projeler: [], // [{ ...project, uyeler: [uuid, ...] }]
  kategoriler: [],
  etkinlikler: [], // [{ ...event, katilanlar: [uuid, ...] }]
  dokumanlar: [], // [{ ...doc, dosyalar: [...] }]
  duyurular: [],
  galeri: [],
  ayarlar: varsayilanAyarlar(),
  kulupIzinleri: varsayilanKulupIzinleri(),
  envanter: [],
  butce: [],
  teslimler: [],
  aktiviteler: [],
  bildirimler: [],
  faz2Hazir: true,
  copKutusu: [],
  denetimLoglari: [],
  faz3Hazir: true
})

function slugUret(metin) {
  return String(metin || '')
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function useClub() {
  const { state: authState, isAdmin, isTeamMember, canWrite } = useAuth()

  function yazmaYetkiKontrol() {
    if (!canWrite.value) throw new Error('Kulüp Üyesi hesabı salt-okunurdur; değişiklik yapılamaz.')
  }

  function bolumGorebilirMi(bolum) {
    if (!bolum) return true
    if (isTeamMember.value) return true
    return Boolean(state.kulupIzinleri?.[bolum])
  }

  function kategoriGorebilirMi(bolum, diziAnahtari, slug) {
    if (isTeamMember.value) return true
    if (!bolumGorebilirMi(bolum)) return false
    const liste = state.kulupIzinleri?.[diziAnahtari]
    return Array.isArray(liste) && liste.includes(slug)
  }

  const etkinlikTurleri = computed(() =>
    state.kategoriler.filter((k) => k.kapsam === 'etkinlik' && !k.arsiv).sort((a, b) => a.sira - b.sira)
  )
  const dokumanKlasorleri = computed(() =>
    state.kategoriler.filter((k) => k.kapsam === 'dokuman' && !k.arsiv).sort((a, b) => a.sira - b.sira)
  )
  const duyuruKategorileri = computed(() =>
    state.kategoriler.filter((k) => k.kapsam === 'duyuru' && !k.arsiv).sort((a, b) => a.sira - b.sira)
  )

  const uyeBul = (id) => state.uyeler.find((u) => u.id === id)
  const projeBul = (id) => state.projeler.find((p) => p.id === id)
  const turBul = (slug) => etkinlikTurleri.value.find((t) => t.slug === slug) || { ad: slug, renk: 'blue' }
  const klasorBul = (slug) => dokumanKlasorleri.value.find((k) => k.slug === slug) || { ad: slug, renk: 'slate' }
  const duyuruKategoriBul = (slug) => duyuruKategorileri.value.find((k) => k.slug === slug) || { ad: slug, renk: 'blue' }

  async function yukle() {
    state.yukleniyor = true
    state.hata = ''
    try {
      const [
        profRes,
        projRes,
        pmRes,
        katRes,
        evRes,
        attRes,
        docRes,
        fileRes,
        duyRes,
        galRes,
        setRes,
        invRes,
        budRes,
        milRes,
        actRes,
        notRes
      ] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: true }),
        supabase.from('projects').select('*').order('created_at', { ascending: false }),
        supabase.from('project_members').select('*'),
        supabase.from('categories').select('*').order('sira', { ascending: true }),
        supabase.from('events').select('*').order('baslangic', { ascending: false }),
        supabase.from('event_attendance').select('*'),
        supabase.from('documents').select('*').order('created_at', { ascending: false }),
        supabase.from('document_files').select('*').order('created_at', { ascending: true }),
        supabase.from('announcements').select('*').order('tarih', { ascending: false }),
        supabase.from('gallery').select('*').order('tarih', { ascending: false }),
        supabase.from('site_settings').select('anahtar, deger').in('anahtar', ['genel', 'kulup_izinleri']),
        supabase.from('inventory_items').select('*').order('created_at', { ascending: false }),
        supabase.from('budget_entries').select('*').order('tarih', { ascending: false }),
        supabase.from('milestones').select('*').order('hedef_tarih', { ascending: true }),
        supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(25),
        supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(30)
      ])

      const [
        profiles,
        projects,
        projectMembers,
        categories,
        events,
        attendance,
        documents,
        documentFiles,
        announcements,
        gallery,
        settings
      ] = [profRes, projRes, pmRes, katRes, evRes, attRes, docRes, fileRes, duyRes, galRes, setRes]
        .map(assertSuccess)

      state.uyeler = profiles || []
      const pmList = projectMembers || []
      state.projeler = (projects || []).map((p) => ({
        ...p,
        uyeler: pmList.filter((m) => m.project_id === p.id).map((m) => m.user_id)
      }))

      state.kategoriler = categories || []

      const attList = attendance || []
      state.etkinlikler = (events || []).map((e) => ({
        ...e,
        proje: e.project_id,
        tur: e.tur_slug,
        katilanlar: attList.filter((a) => a.event_id === e.id).map((a) => a.user_id)
      }))

      const fileList = documentFiles || []
      state.dokumanlar = (documents || []).map((d) => ({
        ...d,
        proje: d.project_id,
        klasor: d.klasor_slug,
        tarih: d.created_at,
        link: d.harici_link,
        dosyalar: fileList.filter((f) => f.document_id === d.id)
      }))

      state.duyurular = announcements || []
      state.galeri = gallery || []
      state.envanter = invRes?.data || []
      state.butce = budRes?.data || []
      state.teslimler = milRes?.data || []
      state.aktiviteler = actRes?.data || []
      state.bildirimler = notRes?.data || []
      state.faz2Hazir = !invRes?.error || invRes.error.code !== 'PGRST205'

      const settingsRows = Array.isArray(settings) ? settings : settings ? [settings] : []
      const genelRow = settingsRows.find((r) => r.anahtar === 'genel')
      const izinRow = settingsRows.find((r) => r.anahtar === 'kulup_izinleri')

      if (genelRow?.deger) {
        state.ayarlar = {
          ...varsayilanAyarlar(),
          ...genelRow.deger,
          sosyal: { ...varsayilanAyarlar().sosyal, ...(genelRow.deger.sosyal || {}) }
        }
      }
      if (izinRow?.deger) {
        state.kulupIzinleri = {
          ...varsayilanKulupIzinleri(),
          ...izinRow.deger,
          dokuman_kategorileri: Array.isArray(izinRow.deger.dokuman_kategorileri)
            ? izinRow.deger.dokuman_kategorileri
            : [],
          etkinlik_turleri: Array.isArray(izinRow.deger.etkinlik_turleri)
            ? izinRow.deger.etkinlik_turleri
            : []
        }
      } else {
        state.kulupIzinleri = varsayilanKulupIzinleri()
      }
      state.yuklendi = true
    } catch (e) {
      state.hata = e instanceof Error ? e.message : 'Veriler yüklenemedi.'
    } finally {
      state.yukleniyor = false
    }
  }

  function sifirla() {
    state.hata = ''
    state.ayarlar = varsayilanAyarlar()
    state.kulupIzinleri = varsayilanKulupIzinleri()
    state.uyeler = []
    state.projeler = []
    state.kategoriler = []
    state.etkinlikler = []
    state.dokumanlar = []
    state.duyurular = []
    state.galeri = []
    state.envanter = []
    state.butce = []
    state.teslimler = []
    state.aktiviteler = []
    state.bildirimler = []
    state.copKutusu = []
    state.denetimLoglari = []
    state.yuklendi = false
  }

  // ---- Projeler (Admin) ----
  async function projeOlustur(veri) {
    if (!isAdmin.value) throw new Error('Yalnızca Admin proje oluşturabilir.')
    const kod = String(veri.kod || '').trim().toUpperCase()
    const ad = String(veri.ad || '').trim()
    const slug = slugUret(ad) + '-' + Date.now().toString().slice(-4)
    const { data, error } = await supabase
      .from('projects')
      .insert({
        kod,
        slug,
        ad,
        alan: veri.alan || 'Genel',
        sezon: Number(veri.sezon) || 2027,
        durum: veri.durum || 'Aktif',
        renk: veri.renk || 'blue',
        ozet: (veri.ozet || '').trim(),
        public: Boolean(veri.public),
        created_by: authState.user?.id || null
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)

    const uyeIdleri = Array.isArray(veri.uyeler) ? veri.uyeler : []
    if (uyeIdleri.length) {
      await supabase.from('project_members').insert(
        uyeIdleri.map((uid) => ({ project_id: data.id, user_id: uid }))
      )
    }
    const yeni = { ...data, uyeler: uyeIdleri }
    state.projeler.unshift(yeni)
    return yeni
  }

  async function projeGuncelle(id, yama) {
    if (!isAdmin.value) throw new Error('Yalnızca Admin projeyi düzenleyebilir.')
    const { uyeler: yeniUyeler, ...dbYama } = yama
    if (Object.keys(dbYama).length) {
      const { error } = await supabase.from('projects').update(dbYama).eq('id', id)
      if (error) throw new Error(error.message)
    }
    if (Array.isArray(yeniUyeler)) {
      await supabase.from('project_members').delete().eq('project_id', id)
      if (yeniUyeler.length) {
        await supabase
          .from('project_members')
          .insert(yeniUyeler.map((uid) => ({ project_id: id, user_id: uid })))
      }
    }
    const idx = state.projeler.findIndex((p) => p.id === id)
    if (idx !== -1) {
      state.projeler[idx] = {
        ...state.projeler[idx],
        ...dbYama,
        ...(Array.isArray(yeniUyeler) ? { uyeler: yeniUyeler } : {})
      }
    }
  }

  async function projeSil(id) {
    if (!isAdmin.value) throw new Error('Yalnızca Admin proje silebilir.')
    const { error } = await supabase.from('projects').delete().eq('id', id)
    if (error) throw new Error(error.message)
    state.projeler = state.projeler.filter((p) => p.id !== id)
  }

  // ---- Takvim & Tutanaklar (Tüm üyeler) ----
  async function etkinlikOlustur(veri) {
    yazmaYetkiKontrol()
    const { data, error } = await supabase
      .from('events')
      .insert({
        project_id: veri.proje || null,
        tur_slug: veri.tur || 'toplanti',
        baslik: veri.baslik.trim(),
        baslangic: new Date(veri.baslangic).toISOString(),
        bitis: veri.bitis ? new Date(veri.bitis).toISOString() : null,
        yer: (veri.yer || '').trim(),
        gorunurluk: veri.gorunurluk || 'ekip_ici',
        durum: veri.durum || 'planlandi',
        created_by: authState.user?.id || null
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)

    const yeni = { ...data, proje: data.project_id, tur: data.tur_slug, katilanlar: [] }
    state.etkinlikler.unshift(yeni)
    return yeni
  }

  async function tutanakKaydet(eventId, veri) {
    yazmaYetkiKontrol()
    const kararlar = Array.isArray(veri.kararlar) ? veri.kararlar : []
    const katilanlar = Array.isArray(veri.katilanlar) ? veri.katilanlar : []

    const { error } = await supabase
      .from('events')
      .update({
        durum: veri.durum || 'yapildi',
        gorunurluk: veri.gorunurluk,
        notlar: (veri.notlar || '').trim(),
        kararlar,
        public_ozet: (veri.public_ozet || '').trim(),
        katilimci_sayisi: katilanlar.length
      })
      .eq('id', eventId)
    if (error) throw new Error(error.message)

    await supabase.from('event_attendance').delete().eq('event_id', eventId)
    if (katilanlar.length) {
      const { error: attErr } = await supabase
        .from('event_attendance')
        .insert(katilanlar.map((uid) => ({ event_id: eventId, user_id: uid })))
      if (attErr) throw new Error(attErr.message)
    }

    const idx = state.etkinlikler.findIndex((e) => e.id === eventId)
    if (idx !== -1) {
      state.etkinlikler[idx] = {
        ...state.etkinlikler[idx],
        durum: veri.durum || 'yapildi',
        gorunurluk: veri.gorunurluk,
        notlar: (veri.notlar || '').trim(),
        kararlar,
        public_ozet: (veri.public_ozet || '').trim(),
        katilimci_sayisi: katilanlar.length,
        katilanlar
      }
    }
  }

  async function etkinlikSil(eventId) {
    yazmaYetkiKontrol()
    const { error } = await supabase.from('events').delete().eq('id', eventId)
    if (error) throw new Error(error.message)
    state.etkinlikler = state.etkinlikler.filter((e) => e.id !== eventId)
  }

  // ---- Dokümanlar & Storage Dosyaları ----
  async function dokumanOlustur(veri, secilenDosyalar = []) {
    yazmaYetkiKontrol()
    const uid = authState.user?.id
    const { data: doc, error } = await supabase
      .from('documents')
      .insert({
        project_id: veri.proje || null,
        klasor_slug: veri.klasor || 'raporlar',
        baslik: veri.baslik.trim(),
        ozet: (veri.ozet || '').trim(),
        icerik_md: (veri.icerik_md || '').trim(),
        harici_link: (veri.link || '').trim(),
        yazar: uid
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)

    const yuklenenler = []
    for (const file of secilenDosyalar) {
      const temizAd = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const storagePath = `${doc.id}/${Date.now()}_${temizAd}`
      const { error: upErr } = await supabase.storage.from('club-files').upload(storagePath, file)
      if (upErr) throw new Error(`Dosya yüklenemedi (${file.name}): ${upErr.message}`)

      const { data: fRow, error: fErr } = await supabase
        .from('document_files')
        .insert({
          document_id: doc.id,
          storage_path: storagePath,
          dosya_adi: file.name,
          boyut_bytes: file.size,
          yukleyen: uid
        })
        .select('*')
        .single()
      if (!fErr && fRow) yuklenenler.push(fRow)
    }

    const yeni = {
      ...doc,
      proje: doc.project_id,
      klasor: doc.klasor_slug,
      tarih: doc.created_at,
      link: doc.harici_link,
      dosyalar: yuklenenler
    }
    state.dokumanlar.unshift(yeni)
    return yeni
  }

  async function dosyaIndirmeLinki(storagePath) {
    const { data, error } = await supabase.storage.from('club-files').createSignedUrl(storagePath, 300)
    if (error) throw new Error(error.message)
    return data.signedUrl
  }

  async function dokumanSil(docId) {
    yazmaYetkiKontrol()
    // Storage dosyaları çöpten geri yüklenebilsin diye burada silinmez;
    // yalnızca Admin Çöp Kutusu'ndan "Kalıcı Sil" dediğinde temizlenir.
    const { error } = await supabase.from('documents').delete().eq('id', docId)
    if (error) throw new Error(error.message)
    state.dokumanlar = state.dokumanlar.filter((d) => d.id !== docId)
  }

  // ---- Admin: Kategoriler, Duyurular, Galeri, Site Ayarları ----
  async function kategoriEkle(kapsam, ad, renk) {
    const slug = slugUret(ad) || 'kat-' + Date.now()
    const sira = state.kategoriler.filter((k) => k.kapsam === kapsam).length
    const { data, error } = await supabase
      .from('categories')
      .insert({ kapsam, slug, ad: ad.trim(), renk: renk || 'blue', sira })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    state.kategoriler.push(data)
  }

  async function kategoriSil(id) {
    const { error } = await supabase.from('categories').delete().eq('id', id)
    if (error) throw new Error(error.message)
    state.kategoriler = state.kategoriler.filter((k) => k.id !== id)
  }

  function duyuruBaglantiKodla(url, etiket = '') {
    const ham = (url || '').trim()
    if (!ham) return ''
    if (/^(javascript|data|vbscript):/i.test(ham)) {
      throw new Error('Geçersiz bağlantı adresi.')
    }
    const temizUrl = /^(https?:\/\/|mailto:|\/)/i.test(ham) ? ham : `https://${ham}`
    const temizEtiket = (etiket || '').trim()
    if (temizEtiket) {
      return JSON.stringify({ url: temizUrl, etiket: temizEtiket })
    }
    return temizUrl
  }

  async function duyuruEkle(veri) {
    const icerikMd = duyuruBaglantiKodla(veri.baglanti_url, veri.baglanti_etiket)
    const { data, error } = await supabase
      .from('announcements')
      .insert({
        kategori_slug: veri.kategori || 'duyuru',
        baslik: veri.baslik.trim(),
        ozet: (veri.ozet || '').trim(),
        icerik_md: icerikMd,
        tarih: veri.tarih || new Date().toISOString().slice(0, 10),
        public: true,
        yazar: authState.user?.id || null
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    state.duyurular.unshift(data)
  }

  async function duyuruGuncelle(id, veri) {
    const icerikMd = duyuruBaglantiKodla(veri.baglanti_url, veri.baglanti_etiket)
    const { data, error } = await supabase
      .from('announcements')
      .update({
        kategori_slug: veri.kategori || 'duyuru',
        baslik: veri.baslik.trim(),
        ozet: (veri.ozet || '').trim(),
        icerik_md: icerikMd,
        tarih: veri.tarih || new Date().toISOString().slice(0, 10)
      })
      .eq('id', id)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    const idx = state.duyurular.findIndex((d) => d.id === id)
    if (idx !== -1) state.duyurular[idx] = data
  }

  async function duyuruSil(id) {
    const { error } = await supabase.from('announcements').delete().eq('id', id)
    if (error) throw new Error(error.message)
    state.duyurular = state.duyurular.filter((d) => d.id !== id)
  }

  async function galeriFotografYukle(baslik, tarih, file) {
    const temizAd = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const storagePath = `galeri/${Date.now()}_${temizAd}`
    const { error: upErr } = await supabase.storage.from('public-media').upload(storagePath, file)
    if (upErr) throw new Error(upErr.message)

    const { data: pub } = supabase.storage.from('public-media').getPublicUrl(storagePath)
    const { data, error } = await supabase
      .from('gallery')
      .insert({
        baslik: baslik.trim(),
        tarih: tarih || new Date().toISOString().slice(0, 10),
        gorsel_url: pub.publicUrl,
        storage_path: storagePath,
        public: true,
        yukleyen: authState.user?.id || null
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    state.galeri.unshift(data)
  }

  async function galeriSil(item) {
    if (item.storage_path) {
      await supabase.storage.from('public-media').remove([item.storage_path])
    }
    const { error } = await supabase.from('gallery').delete().eq('id', item.id)
    if (error) throw new Error(error.message)
    state.galeri = state.galeri.filter((g) => g.id !== item.id)
  }

  async function siteAyarlariKaydet(yeniAyarlar) {
    const { error } = await supabase
      .from('site_settings')
      .upsert({ anahtar: 'genel', deger: yeniAyarlar, updated_at: new Date().toISOString() })
    if (error) throw new Error(error.message)
    state.ayarlar = { ...yeniAyarlar }
  }

  // ---- Envanter & Zimmet ----
  async function envanterEkle(veri) {
    yazmaYetkiKontrol()
    const { data, error } = await supabase
      .from('inventory_items')
      .insert({
        ad: veri.ad.trim(),
        kategori: veri.kategori || 'Elektronik',
        adet: Math.max(0, Number(veri.adet) || 1),
        durum: veri.durum || 'atolyede',
        project_id: veri.proje || null,
        zimmetli_uye: veri.zimmetli_uye || null,
        konum_not: (veri.konum_not || '').trim(),
        birim_fiyat: Math.max(0, Number(veri.birim_fiyat) || 0),
        created_by: authState.user?.id || null
      })
      .select('*')
      .single()
    if (error) {
      throw new Error(
        error.code === 'PGRST205'
          ? 'Lütfen 002_pro_features.sql dosyasını Supabase SQL Editor içinde çalıştırın.'
          : error.message
      )
    }
    state.envanter.unshift(data)
    return data
  }

  async function envanterGuncelle(id, yama) {
    yazmaYetkiKontrol()
    const { data, error } = await supabase
      .from('inventory_items')
      .update({ ...yama, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    const idx = state.envanter.findIndex((x) => x.id === id)
    if (idx !== -1 && data) state.envanter[idx] = data
  }

  async function envanterSil(id) {
    yazmaYetkiKontrol()
    const { error } = await supabase.from('inventory_items').delete().eq('id', id)
    if (error) throw new Error(error.message)
    state.envanter = state.envanter.filter((x) => x.id !== id)
  }

  // ---- Bütçe & Harcamalar ----
  async function butceKaydiEkle(veri) {
    yazmaYetkiKontrol()
    const { data, error } = await supabase
      .from('budget_entries')
      .insert({
        tur: veri.tur === 'gelir' ? 'gelir' : 'gider',
        baslik: veri.baslik.trim(),
        kategori: veri.kategori || 'Malzeme',
        tutar: Math.max(0, Number(veri.tutar) || 0),
        tarih: veri.tarih || new Date().toISOString().slice(0, 10),
        project_id: veri.proje || null,
        notlar: (veri.notlar || '').trim(),
        created_by: authState.user?.id || null
      })
      .select('*')
      .single()
    if (error) {
      throw new Error(
        error.code === 'PGRST205'
          ? 'Lütfen 002_pro_features.sql dosyasını Supabase SQL Editor içinde çalıştırın.'
          : error.message
      )
    }
    state.butce.unshift(data)
    return data
  }

  async function butceKaydiSil(id) {
    yazmaYetkiKontrol()
    const { error } = await supabase.from('budget_entries').delete().eq('id', id)
    if (error) throw new Error(error.message)
    state.butce = state.butce.filter((x) => x.id !== id)
  }

  // ---- TEKNOFEST Kritik Teslimler (ÖTR / KTR / Video / Final) ----
  async function teslimEkle(veri) {
    if (!isAdmin.value) throw new Error('Yalnızca Admin yeni teslim hedefi ekleyebilir.')
    const { data, error } = await supabase
      .from('milestones')
      .insert({
        baslik: veri.baslik.trim(),
        asama_kodu: (veri.asama_kodu || 'OTR').trim().toUpperCase(),
        project_id: veri.proje || null,
        hedef_tarih: new Date(veri.hedef_tarih).toISOString(),
        ilerleme: Math.min(100, Math.max(0, Number(veri.ilerleme) || 0)),
        durum: 'aktif',
        notlar: (veri.notlar || '').trim(),
        created_by: authState.user?.id || null
      })
      .select('*')
      .single()
    if (error) {
      throw new Error(
        error.code === 'PGRST205'
          ? 'Lütfen 002_pro_features.sql dosyasını Supabase SQL Editor içinde çalıştırın.'
          : error.message
      )
    }
    state.teslimler.push(data)
    state.teslimler.sort((a, b) => new Date(a.hedef_tarih) - new Date(b.hedef_tarih))
    return data
  }

  async function teslimGuncelle(id, yama) {
    yazmaYetkiKontrol()
    const { data, error } = await supabase
      .from('milestones')
      .update(yama)
      .eq('id', id)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    const idx = state.teslimler.findIndex((x) => x.id === id)
    if (idx !== -1 && data) state.teslimler[idx] = data
  }

  async function teslimSil(id) {
    if (!isAdmin.value) throw new Error('Yalnızca Admin teslim hedefini silebilir.')
    const { error } = await supabase.from('milestones').delete().eq('id', id)
    if (error) throw new Error(error.message)
    state.teslimler = state.teslimler.filter((x) => x.id !== id)
  }

  // ---- Bildirimler ----
  async function bildirimOkunduIsaretle(id) {
    const item = state.bildirimler.find((b) => b.id === id)
    if (item) item.okundu = true
    await supabase.from('notifications').update({ okundu: true }).eq('id', id)
  }

  async function tumBildirimleriOkunduYap() {
    const okunmamisIds = state.bildirimler.filter((b) => !b.okundu).map((b) => b.id)
    state.bildirimler.forEach((b) => {
      b.okundu = true
    })
    if (okunmamisIds.length) {
      await supabase.from('notifications').update({ okundu: true }).in('id', okunmamisIds)
    }
  }

  // ---- Admin: Veritabanı Tam JSON Yedeği ----
  async function jsonYedekIndir() {
    if (!isAdmin.value) throw new Error('Yalnızca Admin veritabanı yedeği indirebilir.')
    const tablolar = [
      'site_settings',
      'categories',
      'profiles',
      'projects',
      'project_members',
      'board_columns',
      'sprints',
      'epics',
      'issues',
      'issue_subtasks',
      'issue_comments',
      'events',
      'event_attendance',
      'documents',
      'document_files',
      'announcements',
      'gallery',
      'inventory_items',
      'budget_entries',
      'milestones'
    ]
    const sonuclar = await Promise.all(tablolar.map((t) => supabase.from(t).select('*')))
    const veri = {}
    tablolar.forEach((t, idx) => {
      veri[t] = sonuclar[idx]?.data || []
    })
    const paket = {
      kulup: state.ayarlar.kulupAdi,
      alinma_zamani: new Date().toISOString(),
      tablolar: veri
    }
    const blob = new Blob([JSON.stringify(paket, null, 2)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `gautech-yedek-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // ---- Admin: Çöp Kutusu & Denetim Günlüğü ----
  async function adminLoglariYukle() {
    if (!isAdmin.value) return
    const [trashRes, auditRes] = await Promise.all([
      supabase
        .from('trash_items')
        .select('*')
        .is('geri_yuklendi_at', null)
        .order('silinme_zamani', { ascending: false }),
      supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150)
    ])

    const tabloEksik =
      trashRes?.error?.code === 'PGRST205' || auditRes?.error?.code === 'PGRST205'
    state.faz3Hazir = !tabloEksik
    if (!tabloEksik) {
      if (!trashRes.error) state.copKutusu = trashRes.data || []
      if (!auditRes.error) state.denetimLoglari = auditRes.data || []
    }
  }

  async function copKutusundanGeriYukle(trashId) {
    if (!isAdmin.value) throw new Error('Yalnızca Admin kayıt geri yükleyebilir.')
    const { data, error } = await supabase.rpc('restore_trash_item', {
      p_trash_id: trashId
    })
    if (error) throw new Error(error.message)
    state.copKutusu = state.copKutusu.filter((x) => x.id !== trashId)
    await Promise.all([adminLoglariYukle(), yukle()])
    return data
  }

  async function copKutusundanKaliciSil(item) {
    if (!isAdmin.value) throw new Error('Yalnızca Admin kalıcı silme yapabilir.')
    if (item.tablo === 'documents' && item.iliskili_veri?.files?.length) {
      const yollar = item.iliskili_veri.files
        .map((f) => f.storage_path)
        .filter(Boolean)
      if (yollar.length) {
        await supabase.storage.from('club-files').remove(yollar)
      }
    }
    const { error } = await supabase.from('trash_items').delete().eq('id', item.id)
    if (error) throw new Error(error.message)
    state.copKutusu = state.copKutusu.filter((x) => x.id !== item.id)
  }

  async function copKutusunuBosalt() {
    if (!isAdmin.value) throw new Error('Yalnızca Admin çöp kutusunu boşaltabilir.')
    const tumu = [...state.copKutusu]
    const dosyaYollari = []
    for (const item of tumu) {
      if (item.tablo === 'documents' && item.iliskili_veri?.files?.length) {
        for (const f of item.iliskili_veri.files) {
          if (f.storage_path) dosyaYollari.push(f.storage_path)
        }
      }
    }
    if (dosyaYollari.length) {
      await supabase.storage.from('club-files').remove(dosyaYollari)
    }
    const idler = tumu.map((x) => x.id)
    if (idler.length) {
      const { error } = await supabase.from('trash_items').delete().in('id', idler)
      if (error) throw new Error(error.message)
    }
    state.copKutusu = []
  }

  // ---- Admin: Üye Yönetimi (manage-member Edge Function) ----
  async function uyeYonetimCagir(govde) {
    const { data, error } = await supabase.functions.invoke('manage-member', {
      body: govde
    })
    if (error) {
      throw new Error(
        error.message?.includes('Failed to send a request')
          ? 'manage-member Edge Function henüz yayınlanmamış. Supabase Dashboard -> Edge Functions bölümünden yayınlayabilirsin.'
          : error.message
      )
    }
    if (data?.error) throw new Error(data.error)
    await yukle()
    return data
  }

  async function kulupIzinleriKaydet(yeniIzinler) {
    if (!isAdmin.value) throw new Error('Bu işlem için Admin yetkisi gerekiyor.')
    const temiz = {
      ...varsayilanKulupIzinleri(),
      ...yeniIzinler,
      dokuman_kategorileri: Array.isArray(yeniIzinler?.dokuman_kategorileri)
        ? [...new Set(yeniIzinler.dokuman_kategorileri)]
        : [],
      etkinlik_turleri: Array.isArray(yeniIzinler?.etkinlik_turleri)
        ? [...new Set(yeniIzinler.etkinlik_turleri)]
        : []
    }
    const { error } = await supabase
      .from('site_settings')
      .upsert(
        { anahtar: 'kulup_izinleri', deger: temiz, updated_at: new Date().toISOString() },
        { onConflict: 'anahtar' }
      )
    if (error) throw new Error(error.message)
    state.kulupIzinleri = temiz
  }

  async function uyeRolGuncelle(userId, yeniRol) {
    if (!isAdmin.value) throw new Error('Bu işlem için Admin yetkisi gerekiyor.')
    try {
      await uyeYonetimCagir({ action: 'set_role', user_id: userId, rol: yeniRol })
    } catch {
      // manage-member Edge Function henüz güncellenmediyse veya yayınlanmadıysa doğrudan profiles güncelle
      const { error } = await supabase
        .from('profiles')
        .update({ rol: yeniRol })
        .eq('id', userId)
      if (error) throw new Error(error.message)
      const u = state.uyeler.find((x) => x.id === userId)
      if (u) u.rol = yeniRol
    }
  }

  async function uyeDurumGuncelle(userId, aktif) {
    if (!isAdmin.value) throw new Error('Bu işlem için Admin yetkisi gerekiyor.')
    try {
      await uyeYonetimCagir({ action: 'set_active', user_id: userId, aktif })
    } catch {
      // Edge Function hata verirse doğrudan profiles.aktif güncelle (RLS + giriş anında engeller)
      const { error } = await supabase
        .from('profiles')
        .update({ aktif })
        .eq('id', userId)
      if (error) throw new Error(error.message)
      const u = state.uyeler.find((x) => x.id === userId)
      if (u) u.aktif = aktif
    }
  }

  return {
    state,
    bolumGorebilirMi,
    kategoriGorebilirMi,
    kulupIzinleriKaydet,
    uyeRolGuncelle,
    uyeDurumGuncelle,
    etkinlikTurleri,
    dokumanKlasorleri,
    duyuruKategorileri,
    uyeBul,
    projeBul,
    turBul,
    klasorBul,
    duyuruKategoriBul,
    yukle,
    sifirla,
    projeOlustur,
    projeGuncelle,
    projeSil,
    etkinlikOlustur,
    tutanakKaydet,
    etkinlikSil,
    dokumanOlustur,
    dosyaIndirmeLinki,
    dokumanSil,
    kategoriEkle,
    kategoriSil,
    duyuruEkle,
    duyuruGuncelle,
    duyuruSil,
    galeriFotografYukle,
    galeriSil,
    siteAyarlariKaydet,
    uyeYonetimCagir,
    envanterEkle,
    envanterGuncelle,
    envanterSil,
    butceKaydiEkle,
    butceKaydiSil,
    teslimEkle,
    teslimGuncelle,
    teslimSil,
    bildirimOkunduIsaretle,
    tumBildirimleriOkunduYap,
    jsonYedekIndir,
    adminLoglariYukle,
    copKutusundanGeriYukle,
    copKutusundanKaliciSil,
    copKutusunuBosalt
  }
}
