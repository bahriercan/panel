// Tarih ve renk yardımcıları
const tr = 'tr-TR'

export const tarih = (s) => new Date(s).toLocaleDateString(tr, { day: 'numeric', month: 'long', year: 'numeric' })
export const kisaTarih = (s) => new Date(s).toLocaleDateString(tr, { day: 'numeric', month: 'short' })
export const saat = (s) => new Date(s).toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' })
export const gunAy = (s) => {
  const d = new Date(s)
  return { gun: d.getDate(), ay: d.toLocaleDateString(tr, { month: 'short' }).toUpperCase(), haftaGunu: d.toLocaleDateString(tr, { weekday: 'long' }) }
}

// Tailwind'in derlemede sınıfları görebilmesi için tam sınıf adları
export const renkler = {
  blue: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500', solid: 'bg-blue-600' },
  teal: { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', dot: 'bg-teal-500', solid: 'bg-teal-600' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500', solid: 'bg-amber-600' },
  rose: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-500', solid: 'bg-rose-600' },
  violet: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200', dot: 'bg-violet-500', solid: 'bg-violet-600' },
  slate: { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200', dot: 'bg-slate-500', solid: 'bg-slate-600' }
}
export const renk = (r) => renkler[r] || renkler.slate

export const aksiyonDurum = {
  acik: { ad: 'Açık', cls: 'bg-slate-100 text-slate-700' },
  devam: { ad: 'Devam ediyor', cls: 'bg-amber-50 text-amber-700' },
  tamam: { ad: 'Tamamlandı', cls: 'bg-emerald-50 text-emerald-700' }
}

export const basHarfler = (ad) => ad.split(' ').map((p) => p[0]).slice(0, 2).join('')
