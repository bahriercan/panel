// Standart iCalendar (.ics) dışa aktarma yardımcısı (Google Takvim, Apple Takvim ve Outlook uyumlu)

function icsTarihFormatla(isoStr) {
  const d = new Date(isoStr)
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function icsMetinTemizle(metin) {
  return String(metin || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

export function icsOlustur(etkinlikler, takvimAdi = 'GAÜ Teknoloji Kulübü') {
  const damga = icsTarihFormatla(new Date().toISOString())
  const satirlar = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GAU Teknoloji Kulubu//Panel//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsMetinTemizle(takvimAdi)}`
  ]

  for (const e of etkinlikler) {
    if (!e?.baslangic) continue
    const basMs = new Date(e.baslangic).getTime()
    if (Number.isNaN(basMs)) continue
    const bitIso = e.bitis ? e.bitis : new Date(basMs + 60 * 60 * 1000).toISOString()

    const aciklamaParcalari = []
    if (e.public_ozet) aciklamaParcalari.push(e.public_ozet)
    if (e.notlar) aciklamaParcalari.push(e.notlar)
    if (e.kararlar?.length) aciklamaParcalari.push('Kararlar: ' + e.kararlar.join(' | '))

    satirlar.push('BEGIN:VEVENT')
    satirlar.push(`UID:${e.id || basMs}@panel.gauteknolojikulubu.me`)
    satirlar.push(`DTSTAMP:${damga}`)
    satirlar.push(`DTSTART:${icsTarihFormatla(e.baslangic)}`)
    satirlar.push(`DTEND:${icsTarihFormatla(bitIso)}`)
    satirlar.push(`SUMMARY:${icsMetinTemizle(e.baslik)}`)
    if (e.yer) satirlar.push(`LOCATION:${icsMetinTemizle(e.yer)}`)
    if (aciklamaParcalari.length) {
      satirlar.push(`DESCRIPTION:${icsMetinTemizle(aciklamaParcalari.join('\n\n'))}`)
    }
    satirlar.push('END:VEVENT')
  }

  satirlar.push('END:VCALENDAR')
  return satirlar.join('\r\n')
}

export function icsIndir(etkinlikVeyaListe, dosyaAdi = 'gau-teknoloji-takvim.ics') {
  const liste = Array.isArray(etkinlikVeyaListe) ? etkinlikVeyaListe : [etkinlikVeyaListe]
  const icerik = icsOlustur(liste)
  const blob = new Blob([icerik], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = dosyaAdi.endsWith('.ics') ? dosyaAdi : `${dosyaAdi}.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
