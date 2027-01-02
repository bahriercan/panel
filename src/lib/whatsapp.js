// Tek tıkla WhatsApp paylaşım şablonları (sıfır maliyet, sıfır hesap riski)

const PANEL_URL = 'https://panel.gauteknolojikulubu.me'
const VITRIN_URL = 'https://gauteknolojikulubu.me'

export function whatsappAc(metin) {
  const url = `https://wa.me/?text=${encodeURIComponent(metin)}`
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function gorevWhatsappMetni(gorev, { projeAd = '', sorumluAd = '', uyeBul = null, tarihStr = '' } = {}) {
  const satirlar = [
    '*GAÜ Teknoloji Kulübü — Görev*',
    `*[${gorev.kod}]* ${gorev.baslik}`
  ]

  if (projeAd) satirlar.push(`Proje: ${projeAd}`)
  if (sorumluAd) satirlar.push(`Sorumlu: ${sorumluAd}`)
  if (tarihStr) satirlar.push(`Son Tarih: ${tarihStr}`)

  const altlar = gorev.alt_gorevler || []
  if (altlar.length) {
    satirlar.push('', '*Alt Görevler:*')
    for (const sg of altlar) {
      const kisiler = (sg.sorumlular || [])
        .map((id) => uyeBul?.(id)?.ad_soyad)
        .filter(Boolean)
      const kisiMetni = kisiler.length ? ` (${kisiler.join(', ')})` : ''
      satirlar.push(`- ${sg.baslik}${kisiMetni}`)
    }
  }

  satirlar.push('', `Panel: ${PANEL_URL}/gorevler`)
  return satirlar.join('\n')
}

export function etkinlikWhatsappMetni(etkinlik, { turAd = '', projeAd = '', tarihStr = '', saatStr = '' } = {}) {
  const baslikEtiket = etkinlik.durum === 'yapildi' ? 'Toplantı Özeti' : 'Toplantı / Etkinlik'
  const satirlar = [
    `*GAÜ Teknoloji Kulübü — ${baslikEtiket}*`,
    `*${etkinlik.baslik}*`
  ]

  if (tarihStr || saatStr) {
    satirlar.push(`Tarih: ${[tarihStr, saatStr].filter(Boolean).join(', ')}`)
  }
  if (etkinlik.yer) satirlar.push(`Yer: ${etkinlik.yer}`)
  if (projeAd) satirlar.push(`Proje: ${projeAd}`)
  if (turAd) satirlar.push(`Tür: ${turAd}`)

  if (etkinlik.durum === 'yapildi' && etkinlik.kararlar?.length) {
    satirlar.push('', '*Alınan Kararlar:*')
    for (const k of etkinlik.kararlar) {
      satirlar.push(`- ${k}`)
    }
  }

  satirlar.push('', `Takvim: ${PANEL_URL}/takvim`)
  return satirlar.join('\n')
}

export function duyuruWhatsappMetni(duyuru, { kategoriAd = 'Duyuru', baglantiUrl = '' } = {}) {
  const satirlar = [
    `*GAÜ Teknoloji Kulübü — ${kategoriAd}*`,
    `*${duyuru.baslik}*`
  ]
  if (duyuru.ozet) satirlar.push('', duyuru.ozet.trim())
  satirlar.push('', baglantiUrl || `${VITRIN_URL}/duyurular`)
  return satirlar.join('\n')
}
