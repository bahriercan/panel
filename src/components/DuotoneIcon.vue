<script setup>
defineProps({
  name: { type: String, required: true }
})
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.85"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <!-- Kanban Panosu -->
    <template v-if="name === 'kanban'">
      <rect x="3" y="4" width="5" height="16" rx="1.5" fill="currentColor" fill-opacity="0.2" stroke="none" />
      <rect x="10" y="4" width="5" height="11" rx="1.5" fill="currentColor" fill-opacity="0.2" stroke="none" />
      <rect x="3" y="4" width="5" height="16" rx="1.5" />
      <rect x="10" y="4" width="5" height="11" rx="1.5" />
      <rect x="17" y="4" width="4" height="14" rx="1.5" />
    </template>

    <!-- Backlog & Sprint Listesi -->
    <template v-else-if="name === 'backlog'">
      <rect x="3" y="4" width="18" height="5" rx="1.5" fill="currentColor" fill-opacity="0.22" />
      <rect x="3" y="12" width="18" height="3.5" rx="1" />
      <rect x="3" y="18" width="13" height="2.5" rx="1" />
    </template>

    <!-- Yol Haritası (Katlanmış Harita / Gantt) -->
    <template v-else-if="name === 'roadmap'">
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" fill="currentColor" fill-opacity="0.14" stroke="none" />
      <polygon points="9 3 15 6 15 21 9 18" fill="currentColor" fill-opacity="0.22" stroke="none" />
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
      <line x1="9" y1="3" x2="9" y2="18" />
      <line x1="15" y1="6" x2="15" y2="21" />
    </template>

    <!-- İş Yükü & İstatistik Grafiği -->
    <template v-else-if="name === 'chart'">
      <rect x="4" y="12" width="4" height="8" rx="1" fill="currentColor" fill-opacity="0.18" />
      <rect x="10" y="6" width="4" height="14" rx="1" fill="currentColor" fill-opacity="0.26" />
      <rect x="16" y="9" width="4" height="11" rx="1" fill="currentColor" fill-opacity="0.18" />
      <line x1="2.5" y1="20" x2="21.5" y2="20" />
    </template>

    <!-- Görev / Onay Kutusu -->
    <template v-else-if="name === 'task'">
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="currentColor" fill-opacity="0.18" />
      <path d="M8.5 12.3l2.4 2.4 4.8-5" />
    </template>

    <!-- Onaylı Daire -->
    <template v-else-if="name === 'check-circle'">
      <circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.18" />
      <path d="M8.5 12.3l2.4 2.4 4.8-5" />
    </template>

    <!-- Donanım / Mikroçip -->
    <template v-else-if="name === 'cpu'">
      <rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" fill-opacity="0.18" />
      <rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor" fill-opacity="0.22" />
      <path d="M9 2v3M15 2v3M9 19v3M15 19v3M19 9h3M19 15h3M2 9h3M2 15h3" />
    </template>

    <!-- Yazılım / Kod Penceresi -->
    <template v-else-if="name === 'code'">
      <rect x="3" y="4" width="18" height="16" rx="2.5" fill="currentColor" fill-opacity="0.18" />
      <path d="M9.5 9.5L7 12l2.5 2.5M14.5 9.5L17 12l-2.5 2.5" />
    </template>

    <!-- Araştırma / Deney Kabı -->
    <template v-else-if="name === 'flask'">
      <path d="M7.2 14h9.6l2.3 4.3A2 2 0 0 1 17.3 21H6.7a2 2 0 0 1-1.8-2.7L7.2 14z" fill="currentColor" fill-opacity="0.24" stroke="none" />
      <path d="M9 3h6M10 3v5.4L5 18.3A2 2 0 0 0 6.8 21h10.4A2 2 0 0 0 19 18.3L14 8.4V3" />
      <line x1="7.3" y1="14" x2="16.7" y2="14" />
    </template>

    <!-- Doküman / Rapor -->
    <template v-else-if="name === 'doc'">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="currentColor" fill-opacity="0.16" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="13" y2="17" />
    </template>

    <!-- Hata / Bug -->
    <template v-else-if="name === 'bug'">
      <rect x="7" y="8" width="10" height="12" rx="5" fill="currentColor" fill-opacity="0.2" />
      <path d="M9.5 8V6.5a2.5 2.5 0 0 1 5 0V8" />
      <path d="M3 13h4M17 13h4M4 8.5l3.2 1.8M19.8 8.5l-3.2 1.8M4 18.5l3.2-1.8M19.8 18.5l-3.2-1.8M12 8v12" />
    </template>

    <!-- Öncelik Sembolleri -->
    <template v-else-if="name === 'prio-urgent'">
      <circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.16" stroke="none" />
      <polyline points="7.5 12.5 12 8 16.5 12.5" />
      <polyline points="7.5 17 12 12.5 16.5 17" />
    </template>
    <template v-else-if="name === 'prio-high'">
      <polyline points="6.5 15 12 9.5 17.5 15" />
    </template>
    <template v-else-if="name === 'prio-medium'">
      <line x1="6" y1="10" x2="18" y2="10" />
      <line x1="6" y1="14" x2="18" y2="14" />
    </template>
    <template v-else-if="name === 'prio-low'">
      <polyline points="6.5 9.5 12 15 17.5 9.5" />
    </template>

    <!-- Kullanıcı / Üye Paneli -->
    <template v-else-if="name === 'user'">
      <circle cx="12" cy="8" r="4" fill="currentColor" fill-opacity="0.2" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </template>
    <template v-else-if="name === 'user-plus'">
      <circle cx="9.5" cy="8" r="3.8" fill="currentColor" fill-opacity="0.22" />
      <path d="M3 20a6.8 6.8 0 0 1 13 0" />
      <path d="M19 8v6M22 11h-6" />
    </template>

    <!-- Çoklu Üye / Ekip -->
    <template v-else-if="name === 'users'">
      <circle cx="9" cy="8" r="3.5" fill="currentColor" fill-opacity="0.22" />
      <path d="M2.5 19.5a6.5 6.5 0 0 1 13 0" fill="currentColor" fill-opacity="0.12" />
      <path d="M16 5.2a3.2 3.2 0 0 1 0 5.8M21.5 19.5a5.5 5.5 0 0 0-4.5-5.3" />
    </template>

    <!-- Projeler / Ağ Düğümleri -->
    <template v-else-if="name === 'network'">
      <circle cx="12" cy="5.5" r="2.6" fill="currentColor" fill-opacity="0.25" />
      <circle cx="6" cy="18" r="2.6" fill="currentColor" fill-opacity="0.25" />
      <circle cx="18" cy="18" r="2.6" fill="currentColor" fill-opacity="0.25" />
      <path d="M10.5 7.7L7.3 15.6M13.5 7.7l3.2 7.9M8.6 18h6.8" />
    </template>

    <!-- Roket (Projeler Boş Durum) -->
    <template v-else-if="name === 'rocket'">
      <path d="M14.5 4.5c3-1 5 0 5 0s1 2 0 5l-5.5 5.5-5-5L14.5 4.5z" fill="currentColor" fill-opacity="0.2" />
      <path d="M9 10l-3.5 1L4 14l3 1M14 15l-1 3.5L10 20l-1-3" />
      <circle cx="14.5" cy="9.5" r="1.3" />
      <path d="M5.5 18.5c1-1.8 2.5-2 2.5-2s-.2 1.5-2 2.5" />
    </template>

    <!-- Takvim -->
    <template v-else-if="name === 'calendar'">
      <rect x="3" y="4.5" width="18" height="16.5" rx="2" fill="currentColor" fill-opacity="0.14" />
      <rect x="3" y="4.5" width="18" height="5" rx="1.5" fill="currentColor" fill-opacity="0.24" stroke="none" />
      <path d="M16 2.5v4M8 2.5v4M3 9.5h18" />
    </template>

    <!-- Konum İğnesi -->
    <template v-else-if="name === 'pin'">
      <path d="M12 21s7-5.7 7-11.2A7 7 0 0 0 5 9.8C5 15.3 12 21 12 21z" fill="currentColor" fill-opacity="0.22" />
      <circle cx="12" cy="9.8" r="2.3" />
    </template>

    <!-- Klasör -->
    <template v-else-if="name === 'folder'">
      <path d="M3 7a2 2 0 0 1 2-2h4.2l2 2.2H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" fill="currentColor" fill-opacity="0.2" />
    </template>

    <!-- Ataç (Dosya Eki) -->
    <template v-else-if="name === 'paperclip'">
      <path d="M21.4 11.1l-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8" />
    </template>

    <!-- Analiz / Kitap -->
    <template v-else-if="name === 'book'">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14z" fill="currentColor" fill-opacity="0.18" />
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M8.5 11l2.2-2.2 2.2 2.2 2.8-2.8" />
    </template>

    <!-- Duyuru / Megafon -->
    <template v-else-if="name === 'megaphone'">
      <polygon points="18 4 8 8.5 4 8.5 4 14.5 8 14.5 18 19 18 4" fill="currentColor" fill-opacity="0.2" />
      <path d="M8 14.5l1.3 4.5h2.4L10.6 15.6M21 9.5a3.5 3.5 0 0 1 0 4" />
    </template>

    <!-- Galeri / Görsel -->
    <template v-else-if="name === 'image'">
      <rect x="3" y="4" width="18" height="16" rx="2" fill="currentColor" fill-opacity="0.15" />
      <circle cx="8.5" cy="9" r="1.6" fill="currentColor" fill-opacity="0.3" />
      <path d="M21 15.5l-4.8-4.8L6 20" />
    </template>

    <!-- Kategori Etiketi -->
    <template v-else-if="name === 'tag'">
      <path d="M20.4 13.4l-7 7a2 2 0 0 1-2.8 0L3 12.8V4h8.8l8.6 8.6a2 2 0 0 1 0 2.8z" fill="currentColor" fill-opacity="0.2" />
      <circle cx="7.5" cy="8.5" r="1.2" />
    </template>

    <!-- Uyarı Üçgeni -->
    <template v-else-if="name === 'warning'">
      <path d="M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" fill="currentColor" fill-opacity="0.2" />
      <line x1="12" y1="9" x2="12" y2="13.5" />
      <circle cx="12" cy="17" r="0.6" fill="currentColor" />
    </template>

    <!-- Yorum Balonu -->
    <template v-else-if="name === 'comment'">
      <path d="M21 12a8 8 0 0 1-8.5 8 8.4 8.4 0 0 1-3.6-.8L4 20.5l1.4-4.4A7.9 7.9 0 0 1 4 12a8 8 0 0 1 8.5-8A8 8 0 0 1 21 12z" fill="currentColor" fill-opacity="0.2" />
    </template>

    <!-- Ayarlar / Dişli / Sütun Yönetimi -->
    <template v-else-if="name === 'gear' || name === 'sliders'">
      <circle cx="12" cy="12" r="3.2" fill="currentColor" fill-opacity="0.25" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </template>

    <!-- Bildirim Zili -->
    <template v-else-if="name === 'bell'">
      <path d="M18 9A6 6 0 0 0 6 9c0 6-2.5 8-2.5 8h17S18 15 18 9z" fill="currentColor" fill-opacity="0.22" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </template>

    <!-- Arama Büyüteci (Cmd+K) -->
    <template v-else-if="name === 'search'">
      <circle cx="11" cy="11" r="7" fill="currentColor" fill-opacity="0.18" />
      <line x1="20.5" y1="20.5" x2="16.2" y2="16.2" />
    </template>

    <!-- Envanter Kutusu (3B Kutu) -->
    <template v-else-if="name === 'box'">
      <polygon points="12 2.5 20.5 7.2 12 12 3.5 7.2" fill="currentColor" fill-opacity="0.24" stroke="none" />
      <polygon points="12 12 20.5 7.2 20.5 16.8 12 21.5" fill="currentColor" fill-opacity="0.14" stroke="none" />
      <path d="M20.5 7.2L12 2.5 3.5 7.2v9.6L12 21.5l8.5-4.7V7.2z" />
      <polyline points="3.5 7.2 12 12 20.5 7.2" />
      <line x1="12" y1="21.5" x2="12" y2="12" />
    </template>

    <!-- Bütçe / Cüzdan -->
    <template v-else-if="name === 'wallet'">
      <rect x="3" y="6" width="18" height="14" rx="2.2" fill="currentColor" fill-opacity="0.18" />
      <path d="M16 13h5v3h-5a1.5 1.5 0 0 1 0-3z" fill="currentColor" fill-opacity="0.28" />
      <path d="M6 6l10-2.5v2.5" />
    </template>

    <!-- Geri Sayım / Bayrak / Hedef -->
    <template v-else-if="name === 'timer'">
      <circle cx="12" cy="13" r="8" fill="currentColor" fill-opacity="0.18" />
      <polyline points="12 9 12 13 15 14.5" />
      <line x1="9.5" y1="2.5" x2="14.5" y2="2.5" />
    </template>

    <!-- İndir (.ics / .json yedek) -->
    <template v-else-if="name === 'download'">
      <rect x="4" y="15" width="16" height="5" rx="1.5" fill="currentColor" fill-opacity="0.18" stroke="none" />
      <path d="M21 15v4a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19v-4" />
      <polyline points="7.5 10.5 12 15 16.5 10.5" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </template>

    <!-- Aktivite Akışı -->
    <template v-else-if="name === 'activity'">
      <circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.14" stroke="none" />
      <polyline points="22 12 18 12 15 20 9 4 6 12 2 12" />
    </template>

    <!-- Çöp Kutusu -->
    <template v-else-if="name === 'trash'">
      <path d="M5 7h14l-1 12.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5L5 7z" fill="currentColor" fill-opacity="0.18" />
      <line x1="3.5" y1="7" x2="20.5" y2="7" />
      <path d="M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </template>

    <!-- Geri Yükle (Restore) -->
    <template v-else-if="name === 'restore'">
      <circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.12" stroke="none" />
      <polyline points="4 10 4 5 9 5" />
      <path d="M4.6 10a8 8 0 1 1-.6 4" />
    </template>

    <!-- Harici Bağlantı -->
    <template v-else-if="name === 'link'">
      <path d="M10 13a5 5 0 0 0 7.54.54l2-2a5 5 0 0 0-7.07-7.07l-1.15 1.15" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-2 2a5 5 0 0 0 7.07 7.07l1.15-1.15" />
    </template>

    <!-- Yardım / Kullanım Kılavuzu -->
    <template v-else-if="name === 'help'">
      <circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.18" />
      <path d="M9.4 9.3a2.7 2.7 0 0 1 5.1 1.1c0 1.8-2.5 2.2-2.5 3.6" />
      <circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none" />
    </template>

    <!-- Karanlık / Aydınlık Mod -->
    <template v-else-if="name === 'moon'">
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" fill="currentColor" fill-opacity="0.2" />
    </template>
    <template v-else-if="name === 'sun'">
      <circle cx="12" cy="12" r="4.5" fill="currentColor" fill-opacity="0.22" />
      <path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </template>

    <!-- Kontroller: Kapat & Yön Okları -->
    <template v-else-if="name === 'close'">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </template>
    <template v-else-if="name === 'check'">
      <polyline points="20 6 9 17 4 12" />
    </template>
    <template v-else-if="name === 'chevron-down'">
      <polyline points="6 9 12 15 18 9" />
    </template>
    <template v-else-if="name === 'chevron-right'">
      <polyline points="9 6 15 12 9 18" />
    </template>
    <template v-else-if="name === 'chevron-left'">
      <polyline points="15 6 9 12 15 18" />
    </template>

    <!-- Varsayılan -->
    <template v-else>
      <rect x="4" y="4" width="16" height="16" rx="3" fill="currentColor" fill-opacity="0.2" />
    </template>
  </svg>
</template>
