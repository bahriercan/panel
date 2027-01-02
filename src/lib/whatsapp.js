// Tek tıkla WhatsApp paylaşım şablonları (sıfır maliyet, sıfır hesap riski)
// Not: macOS WhatsApp masaüstü uygulaması bazen link yönlendirmesinde metni kırpabildiği için
// mesaj aynı anda panoya da kopyalanır ve sağ altta bilgi bildirimi gösterilir.

const PANEL_URL = 'https://panel.gauteknolojikulubu.me'
const VITRIN_URL = 'https://gauteknolojikulubu.me'

function bildirimGoster(mesaj) {
  if (typeof document === 'undefined') return
  const eski = document.getElementById('gautech-wa-toast')
  if (eski) eski.remove()

  const el = document.createElement('div')
  el.id = 'gautech-wa-toast'
  el.style.cssText = [
    'position:fixed',
    'right:20px',
    'bottom:20px',
    'z-index:9999',
    'max-width:360px',
    'background:#13245B',
    'color:#ffffff',
    'padding:12px 16px',
    'border-radius:10px',
    'box-shadow:0 12px 30px rgba(19,36,91,0.28)',
    'font-size:12px',
    'line-height:1.45',
    'font-family:system-ui,-apple-system,sans-serif'
  ].join(';')
  el.textContent = mesaj
  document.body.appendChild(el)
  setTimeout(() => {
    el.remove()
  }, 5500)
}

export function whatsappAc(metin) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(metin).catch(() => {})
  }
  bildirimGoster("WhatsApp şablonu panoya kopyalandı. Masaüstü uygulamasında eksik görünürse Cmd+V / Ctrl+V ile yapıştırabilirsin.")
  const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(metin)}`
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function gorevWhatsappMetni(gorev, { projeAd = '', sorumluAd = '', uyeBul = null, tarihStr = '' } = {}) {
  const satirlar = [
    '*GAÜ Teknoloji Kulübü | Görev Bildirimi*',
    `*[${gorev.kod}]* ${gorev.baslik}`
  ]

  if (projeAd) satirlar.push(`Proje: ${projeAd}`)
  if (sorumluAd) satirlar.push(`Sorumlu: ${sorumluAd}`)
  if (tarihStr) satirlar.push(`Son Tarih: ${tarihStr}`)

  const altlar = gorev.alt_gorevler || []
  if (altlar.length) {
    satirlar.push('---', '*Alt Görevler:*')
    for (const sg of altlar) {
      const kisiler = (sg.sorumlular || [])
        .map((id) => uyeBul?.(id)?.ad_soyad)
        .filter(Boolean)
      const kisiMetni = kisiler.length ? ` -> ${kisiler.join(', ')}` : ''
      satirlar.push(`• ${sg.baslik}${kisiMetni}`)
    }
  }

  satirlar.push('---', `Detay ve çalışma yükleme: ${PANEL_URL}/gorevler`)
  return satirlar.join('\n')
}

export function etkinlikWhatsappMetni(etkinlik, { turAd = '', projeAd = '', tarihStr = '', saatStr = '' } = {}) {
  const baslikEtiket = etkinlik.durum === 'yapildi' ? 'Toplantı Özeti' : 'Toplantı / Etkinlik Duyurusu'
  const satirlar = [
    `*GAÜ Teknoloji Kulübü | ${baslikEtiket}*`,
    `*${etkinlik.baslik}*`
  ]

  if (tarihStr || saatStr) {
    satirlar.push(`Tarih & Saat: ${[tarihStr, saatStr].filter(Boolean).join(', ')}`)
  }
  if (etkinlik.yer) satirlar.push(`Yer: ${etkinlik.yer}`)
  if (projeAd) satirlar.push(`Proje: ${projeAd}`)
  if (turAd) satirlar.push(`Tür: ${turAd}`)

  if (etkinlik.durum === 'yapildi' && etkinlik.kararlar?.length) {
    satirlar.push('---', '*Alınan Kararlar:*')
    for (const k of etkinlik.kararlar) {
      satirlar.push(`• ${k}`)
    }
  }

  satirlar.push('---', `Takvim ve tutanak: ${PANEL_URL}/takvim`)
  return satirlar.join('\n')
}

export function duyuruWhatsappMetni(duyuru, { kategoriAd = 'Duyuru', baglantiUrl = '' } = {}) {
  const satirlar = [
    `*GAÜ Teknoloji Kulübü | ${kategoriAd}*`,
    `*${duyuru.baslik}*`
  ]
  if (duyuru.ozet) satirlar.push('---', duyuru.ozet.trim())
  satirlar.push('---', baglantiUrl || `${VITRIN_URL}/duyurular`)
  return satirlar.join('\n')
}
