import { reactive, computed } from 'vue'
import { supabase } from '../lib/supabase.js'
import { useAuth } from './auth.js'

export const gorevTurleri = [
  { id: 'gorev', ad: 'Görev', ikon: 'task', renk: 'blue' },
  { id: 'donanim', ad: 'Donanım / Üretim', ikon: 'cpu', renk: 'teal' },
  { id: 'arastirma', ad: 'Araştırma', ikon: 'flask', renk: 'violet' },
  { id: 'rapor', ad: 'Rapor', ikon: 'doc', renk: 'amber' },
  { id: 'hata', ad: 'Hata / Bug', ikon: 'bug', renk: 'rose' }
]

export const gorevOncelikleri = [
  { id: 'acil', ad: 'Acil', ikon: 'prio-urgent', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  { id: 'yuksek', ad: 'Yüksek', ikon: 'prio-high', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'orta', ad: 'Orta', ikon: 'prio-medium', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'dusuk', ad: 'Düşük', ikon: 'prio-low', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
]

const varsayilanSutunlar = () => [
  { id: 'todo', ad: 'Yapılacak', renk: 'slate', sira: 0, is_done: false },
  { id: 'in_progress', ad: 'Devam Ediyor', renk: 'blue', sira: 1, is_done: false },
  { id: 'review', ad: 'İnceleme / Test', renk: 'amber', sira: 2, is_done: false },
  { id: 'done', ad: 'Tamamlandı', renk: 'teal', sira: 3, is_done: true }
]

const state = reactive({
  yukleniyor: false,
  hata: '',
  sutunlar: varsayilanSutunlar(),
  sprintler: [],
  epicler: [],
  gorevler: []
})

function issueSatirDonustur(row, altGorevler = [], yorumlar = []) {
  return {
    id: row.id,
    kod: row.kod,
    proje: row.project_id,
    epic: row.epic_id,
    sprint: row.sprint_id,
    durum: row.column_id,
    baslik: row.baslik,
    aciklama: row.aciklama || '',
    tur: row.tur || 'gorev',
    oncelik: row.oncelik || 'orta',
    sorumlu: row.sorumlu,
    olusturan: row.olusturan,
    son_tarih: row.son_tarih || '',
    puan: Number(row.puan) || 3,
    etiketler: Array.isArray(row.etiketler) ? row.etiketler : [],
    alt_gorevler: altGorevler,
    yorumlar
  }
}

export function useJira() {
  const { state: authState, isAdmin, canWrite } = useAuth()

  function yazmaYetkiKontrol() {
    if (!canWrite.value) throw new Error('Kulüp Üyesi hesabı salt-okunurdur; değişiklik yapılamaz.')
  }

  const sutunBul = (id) => state.sutunlar.find((s) => s.id === id)
  const turBul = (id) => gorevTurleri.find((t) => t.id === id) || gorevTurleri[0]
  const oncelikBul = (id) => gorevOncelikleri.find((o) => o.id === id) || gorevOncelikleri[2]
  const sprintBul = (id) => state.sprintler.find((s) => s.id === id)
  const epicBul = (id) => state.epicler.find((e) => e.id === id)
  const gorevBul = (id) => state.gorevler.find((g) => g.id === id)

  const sonSutunId = computed(() => {
    const bitis = state.sutunlar.find((s) => s.is_done)
    return bitis?.id || state.sutunlar[state.sutunlar.length - 1]?.id || 'done'
  })

  function tamamlandiMi(gorev) {
    return gorev.durum === 'done' || gorev.durum === sonSutunId.value
  }

  function geciktiMi(gorev) {
    if (!gorev.son_tarih || tamamlandiMi(gorev)) return false
    const bugunStr = new Date().toISOString().slice(0, 10)
    return gorev.son_tarih < bugunStr
  }

  async function yukle() {
    state.yukleniyor = true
    state.hata = ''
    try {
      const [colRes, spRes, epRes, issRes, subRes, comRes] = await Promise.all([
        supabase.from('board_columns').select('*').order('sira', { ascending: true }),
        supabase.from('sprints').select('*').order('baslangic', { ascending: true }),
        supabase.from('epics').select('*').order('baslangic', { ascending: true }),
        supabase.from('issues').select('*').order('created_at', { ascending: false }),
        supabase.from('issue_subtasks').select('*').order('sira', { ascending: true }),
        supabase.from('issue_comments').select('*').order('created_at', { ascending: true })
      ])

      const [columns, sprints, epics, issues, subtasks, comments] = [
        colRes,
        spRes,
        epRes,
        issRes,
        subRes,
        comRes
      ].map((result) => {
        if (result.error) throw new Error(result.error.message)
        return result.data
      })

      if (columns?.length) {
        state.sutunlar = columns
      } else {
        state.sutunlar = varsayilanSutunlar()
      }

      state.sprintler = (sprints || []).map((s) => ({ ...s, proje: s.project_id }))
      state.epicler = (epics || []).map((e) => ({ ...e, proje: e.project_id }))

      const subList = (subtasks || []).map((sg) => ({
        ...sg,
        sorumlular: Array.isArray(sg.sorumlular)
          ? sg.sorumlular
          : sg.sorumlu
            ? [sg.sorumlu]
            : [],
        tamamlayanlar: Array.isArray(sg.tamamlayanlar) ? sg.tamamlayanlar : []
      }))
      const comList = (comments || []).map((c) => ({
        ...c,
        tarih: c.created_at,
        subtask_id: c.subtask_id || null,
        harici_link: c.harici_link || '',
        dosyalar: Array.isArray(c.dosyalar) ? c.dosyalar : []
      }))

      state.gorevler = (issues || []).map((row) =>
        issueSatirDonustur(
          row,
          subList.filter((sg) => sg.issue_id === row.id),
          comList.filter((cm) => cm.issue_id === row.id)
        )
      )
    } catch (error) {
      state.hata = error instanceof Error ? error.message : 'Görev verileri yüklenemedi.'
    } finally {
      state.yukleniyor = false
    }
  }

  function sifirla() {
    state.hata = ''
    state.sutunlar = varsayilanSutunlar()
    state.sprintler = []
    state.epicler = []
    state.gorevler = []
  }

  // ---- Üye işlemleri (yalnızca TEKNOFEST Takımı ve Admin) ----
  async function gorevOlustur(veri) {
    yazmaYetkiKontrol()
    const olusturanId = authState.user?.id || null
    const { data, error } = await supabase
      .from('issues')
      .insert({
        kod: '',
        project_id: veri.proje || null,
        sprint_id: veri.sprint || null,
        epic_id: veri.epic || null,
        column_id: veri.durum || state.sutunlar[0]?.id || 'todo',
        baslik: veri.baslik.trim(),
        aciklama: (veri.aciklama || '').trim(),
        tur: veri.tur || 'gorev',
        oncelik: veri.oncelik || 'orta',
        sorumlu: veri.sorumlu || null,
        olusturan: olusturanId,
        son_tarih: veri.son_tarih || null,
        puan: Number(veri.puan) || 3,
        etiketler: Array.isArray(veri.etiketler) ? veri.etiketler : []
      })
      .select('*')
      .single()

    if (error) throw new Error(error.message)
    const yeni = issueSatirDonustur(data, [], [])
    state.gorevler.unshift(yeni)
    return yeni
  }

  async function gorevGuncelle(id, yama) {
    yazmaYetkiKontrol()
    const g = gorevBul(id)
    if (!g) return

    const dbYama = { updated_at: new Date().toISOString() }
    if ('proje' in yama) dbYama.project_id = yama.proje || null
    if ('sprint' in yama) dbYama.sprint_id = yama.sprint || null
    if ('epic' in yama) dbYama.epic_id = yama.epic || null
    if ('durum' in yama) dbYama.column_id = yama.durum
    if ('baslik' in yama) dbYama.baslik = yama.baslik
    if ('aciklama' in yama) dbYama.aciklama = yama.aciklama
    if ('tur' in yama) dbYama.tur = yama.tur
    if ('oncelik' in yama) dbYama.oncelik = yama.oncelik
    if ('sorumlu' in yama) dbYama.sorumlu = yama.sorumlu || null
    if ('son_tarih' in yama) dbYama.son_tarih = yama.son_tarih || null
    if ('puan' in yama) dbYama.puan = Number(yama.puan) || 0
    if ('etiketler' in yama) dbYama.etiketler = yama.etiketler

    Object.assign(g, yama)
    const { error } = await supabase.from('issues').update(dbYama).eq('id', id)
    if (error) await yukle()
  }

  async function gorevTasi(id, yeniDurum, yeniSprint) {
    if (!canWrite.value) return
    const yama = {}
    if (yeniDurum !== undefined) yama.durum = yeniDurum
    if (yeniSprint !== undefined) yama.sprint = yeniSprint
    await gorevGuncelle(id, yama)
  }

  function altGorevKolonEksikMi(error) {
    const code = error?.code || ''
    const msg = (error?.message || '').toLowerCase()
    return (
      code === '42703' ||
      code === 'PGRST204' ||
      ((msg.includes('sorumlular') || msg.includes('sorumlu')) &&
        (msg.includes('column') || msg.includes('schema cache')))
    )
  }

  async function altGorevEkle(gorevId, baslik, sorumlular = []) {
    yazmaYetkiKontrol()
    const g = gorevBul(gorevId)
    if (!g || !baslik.trim()) return
    const temiz = [...new Set((Array.isArray(sorumlular) ? sorumlular : [sorumlular]).filter(Boolean))]
    const payload = {
      issue_id: gorevId,
      baslik: baslik.trim(),
      tamam: false,
      sira: g.alt_gorevler.length
    }
    if (temiz.length) payload.sorumlular = temiz

    const { data, error } = await supabase
      .from('issue_subtasks')
      .insert(payload)
      .select('*')
      .single()

    if (error) {
      if (temiz.length && altGorevKolonEksikMi(error)) {
        throw new Error(
          'Alt göreve kişi etiketlemek için önce güncel 004_subtask_assignee.sql dosyasını Supabase SQL Editor içinde çalıştırın.'
        )
      }
      throw new Error(error.message)
    }
    if (data) {
      g.alt_gorevler.push({
        ...data,
        sorumlular: Array.isArray(data.sorumlular) ? data.sorumlular : temiz,
        tamamlayanlar: Array.isArray(data.tamamlayanlar) ? data.tamamlayanlar : []
      })
    }
  }

  async function altGorevSorumlularGuncelle(gorevId, altId, sorumlular = []) {
    yazmaYetkiKontrol()
    const g = gorevBul(gorevId)
    const sg = g?.alt_gorevler.find((x) => x.id === altId)
    if (!sg) return
    const eski = Array.isArray(sg.sorumlular) ? [...sg.sorumlular] : []
    const yeni = [...new Set((Array.isArray(sorumlular) ? sorumlular : []).filter(Boolean))]
    sg.sorumlular = yeni

    const { error } = await supabase
      .from('issue_subtasks')
      .update({ sorumlular: yeni })
      .eq('id', altId)

    if (error) {
      sg.sorumlular = eski
      if (altGorevKolonEksikMi(error)) {
        throw new Error(
          'Alt göreve kişi etiketlemek için önce güncel 004_subtask_assignee.sql dosyasını Supabase SQL Editor içinde çalıştırın.'
        )
      }
      throw new Error(error.message)
    }
  }

  async function altGorevKisiTamamDegistir(gorevId, altId, uyeId, zorlaTamam = null) {
    yazmaYetkiKontrol()
    const g = gorevBul(gorevId)
    const sg = g?.alt_gorevler.find((x) => x.id === altId)
    if (!sg || !uyeId) return

    const eskiTamamlayanlar = Array.isArray(sg.tamamlayanlar) ? [...sg.tamamlayanlar] : []
    const eskiTamam = Boolean(sg.tamam)
    const varMi = eskiTamamlayanlar.includes(uyeId)
    const hedefTamam = zorlaTamam !== null ? Boolean(zorlaTamam) : !varMi

    if (hedefTamam === varMi) return

    const yeniTamamlayanlar = hedefTamam
      ? [...eskiTamamlayanlar, uyeId]
      : eskiTamamlayanlar.filter((id) => id !== uyeId)

    const sorumlular = Array.isArray(sg.sorumlular) ? sg.sorumlular : []
    const hepsiTamam =
      sorumlular.length > 0
        ? sorumlular.every((id) => yeniTamamlayanlar.includes(id))
        : eskiTamam

    sg.tamamlayanlar = yeniTamamlayanlar
    sg.tamam = hepsiTamam

    const { error } = await supabase
      .from('issue_subtasks')
      .update({ tamamlayanlar: yeniTamamlayanlar, tamam: hepsiTamam })
      .eq('id', altId)

    if (error) {
      sg.tamamlayanlar = eskiTamamlayanlar
      sg.tamam = eskiTamam
      const code = error?.code || ''
      const msg = (error?.message || '').toLowerCase()
      if (code === '42703' || code === 'PGRST204' || msg.includes('tamamlayanlar')) {
        throw new Error(
          'Kişi bazlı teslim takibi için önce 005_task_collaboration.sql dosyasını Supabase SQL Editor içinde çalıştırın.'
        )
      }
      throw new Error(error.message)
    }
  }

  async function altGorevDegistir(gorevId, altId) {
    yazmaYetkiKontrol()
    const g = gorevBul(gorevId)
    const sg = g?.alt_gorevler.find((x) => x.id === altId)
    if (!sg) return
    const eski = sg.tamam
    sg.tamam = !eski
    const { error } = await supabase.from('issue_subtasks').update({ tamam: sg.tamam }).eq('id', altId)
    if (error) {
      sg.tamam = eski
      throw new Error(error.message)
    }
  }

  async function altGorevSil(gorevId, altId) {
    yazmaYetkiKontrol()
    const g = gorevBul(gorevId)
    if (!g) return
    const eskiListe = [...g.alt_gorevler]
    g.alt_gorevler = g.alt_gorevler.filter((x) => x.id !== altId)
    const { error } = await supabase.from('issue_subtasks').delete().eq('id', altId)
    if (error) {
      g.alt_gorevler = eskiListe
      throw new Error(error.message)
    }
  }

  async function yorumEkle(gorevId, veri) {
    yazmaYetkiKontrol()
    const g = gorevBul(gorevId)
    if (!g) return

    const opts = typeof veri === 'string' ? { metin: veri } : (veri || {})
    const metin = (opts.metin || '').trim()
    const hamLink = (opts.harici_link || '').trim()
    const secilenDosyalar = Array.isArray(opts.dosyalar) ? opts.dosyalar : []
    const subtaskId = opts.subtask_id || null

    if (!metin && !hamLink && !secilenDosyalar.length) return

    if (hamLink && /^(javascript|data|vbscript):/i.test(hamLink)) {
      throw new Error('Geçersiz bağlantı adresi.')
    }
    const hariciLink = hamLink
      ? /^(https?:\/\/|mailto:)/i.test(hamLink)
        ? hamLink
        : `https://${hamLink}`
      : ''

    const uid = authState.user?.id || null
    const yuklenenDosyalar = []
    for (const file of secilenDosyalar) {
      const temizAd = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const storagePath = `issues/${gorevId}/${Date.now()}_${temizAd}`
      const { error: upErr } = await supabase.storage.from('club-files').upload(storagePath, file)
      if (upErr) throw new Error(`Dosya yüklenemedi (${file.name}): ${upErr.message}`)
      yuklenenDosyalar.push({
        storage_path: storagePath,
        dosya_adi: file.name,
        boyut_bytes: file.size || 0
      })
    }

    const payload = {
      issue_id: gorevId,
      yazar: uid,
      metin: metin || (yuklenenDosyalar.length ? 'Dosya paylaşıldı.' : 'Bağlantı paylaşıldı.')
    }
    if (subtaskId) payload.subtask_id = subtaskId
    if (hariciLink) payload.harici_link = hariciLink
    if (yuklenenDosyalar.length) payload.dosyalar = yuklenenDosyalar

    const { data, error } = await supabase
      .from('issue_comments')
      .insert(payload)
      .select('*')
      .single()

    if (error) {
      const code = error?.code || ''
      const msg = (error?.message || '').toLowerCase()
      if (
        code === '42703' ||
        code === 'PGRST204' ||
        msg.includes('subtask_id') ||
        msg.includes('harici_link') ||
        msg.includes('dosyalar')
      ) {
        throw new Error(
          'Paylaşımlara dosya, link ve alt görev bağlantısı eklemek için önce 005_task_collaboration.sql dosyasını Supabase SQL Editor içinde çalıştırın.'
        )
      }
      throw new Error(error.message)
    }

    if (data) {
      g.yorumlar.push({
        ...data,
        tarih: data.created_at,
        yazar_ad: authState.user?.ad_soyad,
        subtask_id: data.subtask_id || subtaskId || null,
        harici_link: data.harici_link || hariciLink || '',
        dosyalar: Array.isArray(data.dosyalar) ? data.dosyalar : yuklenenDosyalar
      })
    }

    // Üye kendi etiketlendiği alt görev için paylaşım yaptıysa teslim durumunu otomatik işaretle
    if (subtaskId && uid) {
      const sg = g.alt_gorevler.find((x) => x.id === subtaskId)
      if (sg && (sg.sorumlular || []).includes(uid) && !(sg.tamamlayanlar || []).includes(uid)) {
        try {
          await altGorevKisiTamamDegistir(gorevId, subtaskId, uid, true)
        } catch {
          // Migration henüz uygulanmadıysa paylaşım yine de kayıtlı kalsın
        }
      }
    }
  }

  async function yorumSil(gorevId, yorumId) {
    yazmaYetkiKontrol()
    const g = gorevBul(gorevId)
    if (!g) return
    const silinen = g.yorumlar.find((y) => y.id === yorumId)
    const { error } = await supabase.from('issue_comments').delete().eq('id', yorumId)
    if (error) throw new Error(error.message)
    g.yorumlar = g.yorumlar.filter((y) => y.id !== yorumId)

    // Eğer silinen paylaşım bir alt göreve bağlıysa ve yazarın o alt görevde başka paylaşımı kalmadıysa teslim onayını geri al
    if (silinen?.subtask_id && silinen?.yazar) {
      const baskaVarMi = g.yorumlar.some(
        (y) => y.subtask_id === silinen.subtask_id && y.yazar === silinen.yazar
      )
      if (!baskaVarMi) {
        const sg = g.alt_gorevler.find((x) => x.id === silinen.subtask_id)
        if (sg && (sg.tamamlayanlar || []).includes(silinen.yazar)) {
          try {
            await altGorevKisiTamamDegistir(gorevId, silinen.subtask_id, silinen.yazar, false)
          } catch {
            // Sessizce devam et
          }
        }
      }
    }
  }

  async function gorevDosyaIndirmeLinki(storagePath) {
    const { data, error } = await supabase.storage.from('club-files').createSignedUrl(storagePath, 300)
    if (error) throw new Error(error.message)
    return data.signedUrl
  }

  // ---- Admin işlemleri ----
  function yetkiKontrol() {
    if (!isAdmin.value) throw new Error('Bu işlem için Admin yetkisi gerekiyor.')
  }

  async function gorevSil(id) {
    yetkiKontrol()
    const { error } = await supabase.from('issues').delete().eq('id', id)
    if (error) throw new Error(error.message)
    state.gorevler = state.gorevler.filter((g) => g.id !== id)
  }

  async function sutunEkle(ad, renk = 'slate') {
    yetkiKontrol()
    if (!ad.trim()) return
    const slug = 'col_' + Date.now()
    const sira = state.sutunlar.length
    const { data, error } = await supabase
      .from('board_columns')
      .insert({ id: slug, ad: ad.trim(), renk, sira, is_done: false })
      .select('*')
      .single()
    if (!error && data) state.sutunlar.push(data)
  }

  async function sutunYenidenAdlandir(id, yeniAd) {
    yetkiKontrol()
    const s = sutunBul(id)
    if (!s || !yeniAd.trim()) return
    s.ad = yeniAd.trim()
    await supabase.from('board_columns').update({ ad: s.ad }).eq('id', id)
  }

  async function sutunSirala(idx, yon) {
    yetkiKontrol()
    const hedef = idx + yon
    if (hedef < 0 || hedef >= state.sutunlar.length) return
    const kopya = [...state.sutunlar]
    ;[kopya[idx], kopya[hedef]] = [kopya[hedef], kopya[idx]]
    kopya.forEach((s, i) => {
      s.sira = i
    })
    state.sutunlar = kopya
    await Promise.all(
      kopya.map((s) => supabase.from('board_columns').update({ sira: s.sira }).eq('id', s.id))
    )
  }

  async function sutunSil(id) {
    yetkiKontrol()
    if (state.sutunlar.length <= 1) return
    const yedekId = state.sutunlar.find((s) => s.id !== id)?.id
    await supabase.from('issues').update({ column_id: yedekId }).eq('column_id', id)
    const { error } = await supabase.from('board_columns').delete().eq('id', id)
    if (!error) {
      state.gorevler.forEach((g) => {
        if (g.durum === id) g.durum = yedekId
      })
      state.sutunlar = state.sutunlar.filter((s) => s.id !== id)
    }
  }

  async function sprintOlustur(veri) {
    yetkiKontrol()
    if (!veri.proje) throw new Error('Sprint oluşturmak için önce bir proje seçmelisin.')
    const { data, error } = await supabase
      .from('sprints')
      .insert({
        project_id: veri.proje,
        ad: veri.ad.trim(),
        hedef: (veri.hedef || '').trim(),
        baslangic: veri.baslangic,
        bitis: veri.bitis,
        durum: 'planlandi'
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    const yeni = { ...data, proje: data.project_id }
    state.sprintler.push(yeni)
    return yeni
  }

  async function sprintDurumGuncelle(id, yeniDurum) {
    yetkiKontrol()
    const sp = sprintBul(id)
    if (!sp) return
    const { error } = await supabase.from('sprints').update({ durum: yeniDurum }).eq('id', id)
    if (error) throw new Error(error.message)
    sp.durum = yeniDurum

    if (yeniDurum === 'tamamlandi') {
      const acikIdler = state.gorevler
        .filter((g) => g.sprint === id && !tamamlandiMi(g))
        .map((g) => g.id)
      if (acikIdler.length) {
        await supabase.from('issues').update({ sprint_id: null }).in('id', acikIdler)
        state.gorevler.forEach((g) => {
          if (acikIdler.includes(g.id)) g.sprint = null
        })
      }
    }
  }

  async function sprintSil(id) {
    yetkiKontrol()
    const { error } = await supabase.from('sprints').delete().eq('id', id)
    if (error) throw new Error(error.message)
    state.gorevler.forEach((g) => {
      if (g.sprint === id) g.sprint = null
    })
    state.sprintler = state.sprintler.filter((s) => s.id !== id)
  }

  async function epicOlustur(veri) {
    yetkiKontrol()
    if (!veri.proje) throw new Error('Ana hedef (Epic) oluşturmak için önce bir proje seçmelisin.')
    const { data, error } = await supabase
      .from('epics')
      .insert({
        kod: '',
        project_id: veri.proje,
        baslik: veri.baslik.trim(),
        renk: veri.renk || 'blue',
        baslangic: veri.baslangic,
        bitis: veri.bitis
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    const yeni = { ...data, proje: data.project_id }
    state.epicler.push(yeni)
    return yeni
  }

  async function epicSil(id) {
    yetkiKontrol()
    const { error } = await supabase.from('epics').delete().eq('id', id)
    if (error) throw new Error(error.message)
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
    yukle,
    sifirla,
    gorevOlustur,
    gorevGuncelle,
    gorevTasi,
    gorevSil,
    altGorevEkle,
    altGorevSorumlularGuncelle,
    altGorevKisiTamamDegistir,
    altGorevDegistir,
    altGorevSil,
    yorumEkle,
    yorumSil,
    gorevDosyaIndirmeLinki,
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
