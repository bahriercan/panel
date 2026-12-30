<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import DuotoneIcon from './DuotoneIcon.vue'
import { useClub } from '../stores/club.js'
import { useJira } from '../stores/jira.js'
import { useAuth } from '../stores/auth.js'
import { kisaTarih } from '../lib/format.js'

const props = defineProps({
  open: { type: Boolean, default: false }
})
const emit = defineEmits(['close', 'toggle'])

const router = useRouter()
const { isAdmin, isLoggedIn } = useAuth()
const { state: clubState, jsonYedekIndir } = useClub()
const { state: jiraState, sutunBul } = useJira()

const sorgu = ref('')
const seciliIndex = ref(0)
const aramaInput = ref(null)

const sayfaKisayollari = computed(() => {
  const temel = [
    { id: 'nav-panel', grup: 'Sayfalar', ikon: 'user-plus', baslik: 'Üye Paneli (Ana Ekran)', alt: 'Gündem, hızlı görev ve yaklaşan toplantılar', yol: '/' },
    { id: 'nav-gorevler', grup: 'Sayfalar', ikon: 'kanban', baslik: 'Görevler & Kanban Panosu', alt: 'Sprintler, yol haritası ve iş yükü', yol: '/gorevler' },
    { id: 'nav-projeler', grup: 'Sayfalar', ikon: 'network', baslik: 'Projeler', alt: 'TEKNOFEST takımları ve proje bölümleri', yol: '/projeler' },
    { id: 'nav-takvim', grup: 'Sayfalar', ikon: 'calendar', baslik: 'Takvim & Toplantı Tutanakları', alt: 'Yoklama, kararlar ve .ics dışa aktarma', yol: '/takvim' },
    { id: 'nav-envanter', grup: 'Sayfalar', ikon: 'box', baslik: 'Envanter & Bütçe Takibi', alt: 'Atölye malzemeleri, zimmet ve kasa', yol: '/envanter' },
    { id: 'nav-genel', grup: 'Sayfalar', ikon: 'doc', baslik: 'Genel / Kulüp Dokümanları', alt: 'Paylaşılan dosyalar ve şablonlar', yol: '/genel' },
    { id: 'nav-profil', grup: 'Sayfalar', ikon: 'user', baslik: 'Profil & Şifre Değiştir', alt: 'Hesap ayarları', yol: '/profil' }
  ]
  if (isAdmin.value) {
    temel.push(
      { id: 'nav-icerik', grup: 'Yönetim', ikon: 'megaphone', baslik: 'Vitrin İçeriği & Site Ayarları', alt: 'Duyuru, galeri ve kulüp bilgileri', yol: '/admin/icerik' },
      { id: 'nav-uyeler', grup: 'Yönetim', ikon: 'users', baslik: 'Üye Yönetimi', alt: 'Yeni üye daveti ve şifre sıfırlama', yol: '/admin/uyeler' },
      { id: 'nav-loglar', grup: 'Yönetim', ikon: 'trash', baslik: 'Çöp Kutusu & Değişiklik Günlüğü', alt: 'Silinenleri geri yükle ve tüm logları incele', yol: '/admin/loglar' },
      { id: 'act-backup', grup: 'Yönetim', ikon: 'download', baslik: 'Veritabanı Yedeğini İndir (.json)', alt: 'Tüm tabloları tek dosyada yedekle', aksiyon: 'backup' }
    )
  }
  return temel
})

const sonuclar = computed(() => {
  const q = sorgu.value.trim().toLowerCase()
  const liste = []

  // 1. Sayfa & Aksiyonlar
  for (const s of sayfaKisayollari.value) {
    if (!q || `${s.baslik} ${s.alt}`.toLowerCase().includes(q)) {
      liste.push(s)
    }
  }

  // 2. Jira Görevleri
  for (const g of jiraState.gorevler) {
    const metin = `${g.kod} ${g.baslik} ${(g.etiketler || []).join(' ')}`.toLowerCase()
    if (q ? metin.includes(q) : liste.length < 10) {
      liste.push({
        id: 'iss-' + g.id,
        grup: 'Görevler',
        ikon: 'task',
        baslik: `${g.kod} — ${g.baslik}`,
        alt: sutunBul(g.durum)?.ad || 'Görev',
        yol: '/gorevler'
      })
    }
  }

  if (q) {
    // 3. Projeler
    for (const p of clubState.projeler) {
      if (`${p.kod} ${p.ad} ${p.alan}`.toLowerCase().includes(q)) {
        liste.push({
          id: 'prj-' + p.id,
          grup: 'Projeler',
          ikon: 'rocket',
          baslik: `${p.kod} · ${p.ad}`,
          alt: `${p.alan} (${p.sezon})`,
          yol: `/projeler?p=${encodeURIComponent(p.slug)}`
        })
      }
    }

    // 4. Toplantılar
    for (const e of clubState.etkinlikler) {
      if (`${e.baslik} ${e.yer || ''}`.toLowerCase().includes(q)) {
        liste.push({
          id: 'ev-' + e.id,
          grup: 'Takvim',
          ikon: 'calendar',
          baslik: e.baslik,
          alt: `${kisaTarih(e.baslangic)}${e.yer ? ' · ' + e.yer : ''}`,
          yol: '/takvim'
        })
      }
    }

    // 5. Dokümanlar
    for (const d of clubState.dokumanlar) {
      if (`${d.baslik} ${d.ozet || ''}`.toLowerCase().includes(q)) {
        liste.push({
          id: 'doc-' + d.id,
          grup: 'Dokümanlar',
          ikon: 'doc',
          baslik: d.baslik,
          alt: d.ozet || 'Doküman',
          yol: d.proje ? '/projeler' : '/genel'
        })
      }
    }

    // 6. Envanter
    for (const inv of clubState.envanter) {
      if (`${inv.ad} ${inv.kategori} ${inv.konum_not || ''}`.toLowerCase().includes(q)) {
        liste.push({
          id: 'inv-' + inv.id,
          grup: 'Envanter',
          ikon: 'box',
          baslik: inv.ad,
          alt: `${inv.adet} adet · ${inv.kategori}`,
          yol: '/envanter'
        })
      }
    }
  }

  return liste.slice(0, 14)
})

watch(sorgu, () => {
  seciliIndex.value = 0
})

watch(
  () => props.open,
  async (acik) => {
    if (acik) {
      sorgu.value = ''
      seciliIndex.value = 0
      await nextTick()
      aramaInput.value?.focus()
    }
  }
)

async function secimiCalistir(item) {
  if (!item) return
  emit('close')
  if (item.aksiyon === 'backup') {
    await jsonYedekIndir()
    return
  }
  if (item.yol) {
    router.push(item.yol)
  }
}

function tusYonet(e) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    if (!isLoggedIn.value) return
    e.preventDefault()
    emit('toggle')
    return
  }
  if (!props.open) return
  if (e.key === 'Escape') {
    e.preventDefault()
    emit('close')
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (sonuclar.value.length) {
      seciliIndex.value = (seciliIndex.value + 1) % sonuclar.value.length
    }
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (sonuclar.value.length) {
      seciliIndex.value = (seciliIndex.value - 1 + sonuclar.value.length) % sonuclar.value.length
    }
  } else if (e.key === 'Enter') {
    e.preventDefault()
    secimiCalistir(sonuclar.value[seciliIndex.value])
  }
}

onMounted(() => {
  window.addEventListener('keydown', tusYonet)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', tusYonet)
})
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 backdrop-blur-xs pt-16 sm:pt-24 p-4"
    role="dialog"
    aria-modal="true"
    aria-label="Hızlı Arama"
    @click.self="emit('close')"
  >
    <div class="card w-full max-w-xl overflow-hidden shadow-[0_20px_50px_rgba(19,36,91,0.22)]">
      <div class="px-4 py-3.5 border-b border-slate-100 flex items-center gap-3">
        <DuotoneIcon name="search" class="w-5 h-5 text-[#5A81DB] shrink-0" />
        <input
          ref="aramaInput"
          v-model="sorgu"
          class="flex-1 bg-transparent text-sm text-[#13245B] placeholder:text-slate-400 focus:outline-none"
          placeholder="Görev kodu (IHA-1), proje, toplantı, doküman veya malzeme ara…"
        />
        <kbd class="px-2 py-0.5 rounded bg-[#EEF2F7] text-[11px] font-mono text-slate-500">ESC</kbd>
      </div>

      <div v-if="sonuclar.length" class="max-h-[380px] overflow-y-auto p-2 space-y-0.5">
        <button
          v-for="(item, idx) in sonuclar"
          :key="item.id"
          type="button"
          class="w-full px-3 py-2.5 rounded-[8px] flex items-center gap-3 text-left transition"
          :class="idx === seciliIndex ? 'bg-[#13245B] text-white' : 'hover:bg-[#EEF2F7] text-[#13245B]'"
          @mouseenter="seciliIndex = idx"
          @click="secimiCalistir(item)"
        >
          <DuotoneIcon
            :name="item.ikon"
            class="w-4 h-4 shrink-0"
            :class="idx === seciliIndex ? 'text-[#9CC0FF]' : 'text-[#5A81DB]'"
          />
          <div class="min-w-0 flex-1">
            <div class="text-sm font-semibold truncate">{{ item.baslik }}</div>
            <div class="text-xs truncate" :class="idx === seciliIndex ? 'text-white/75' : 'text-slate-400'">
              {{ item.alt }}
            </div>
          </div>
          <span
            class="px-2 py-0.5 rounded text-[10px] font-mono shrink-0"
            :class="idx === seciliIndex ? 'bg-white/15 text-white' : 'bg-[#EEF2F7] text-slate-500'"
          >
            {{ item.grup }}
          </span>
        </button>
      </div>

      <div v-else class="py-10 text-center text-xs text-slate-400">
        "{{ sorgu }}" ile eşleşen sonuç bulunamadı.
      </div>

      <div class="px-4 py-2.5 bg-[#F8FAFE] border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
        <span>↑↓ ile gezin · Enter ile aç</span>
        <span class="font-mono">⌘K / Ctrl+K</span>
      </div>
    </div>
  </div>
</template>
