export const site = {
  kulupAdi: 'GAÜ Teknoloji Kulübü',
  kisaAd: 'GAÜ',
  slogan: 'Üye, Görev (Jira) ve Doküman Yönetim Paneli',
  aciklama:
    'Birlikte tasarlıyor, kodluyor ve üretiyoruz. TEKNOFEST yolculuğumuzu, toplantılarımızı ve çalışmalarımızı burada takip edebilirsiniz.',
  vitrinUrl: 'https://gauteknolojikulubu.me'
}

export const memberNav = [
  { to: '/', label: 'Üye Paneli', icon: 'user-plus' },
  { to: '/gorevler', label: 'Görevler', icon: 'kanban' },
  { to: '/projeler', label: 'Projeler', icon: 'network' },
  { to: '/takvim', label: 'Takvim', icon: 'calendar' },
  { to: '/envanter', label: 'Envanter', icon: 'box' },
  { to: '/genel', label: 'Dokümanlar', icon: 'doc' },
  { href: 'analiz/', label: 'Analiz', icon: 'book' }
]

export const adminNav = [
  { to: '/admin/icerik', label: 'Vitrin İçeriği & Ayarlar' },
  { to: '/admin/kategoriler', label: 'Kategoriler' },
  { to: '/admin/uyeler', label: 'Üyeler' },
  { to: '/admin/loglar', label: 'Çöp Kutusu & Loglar' }
]
