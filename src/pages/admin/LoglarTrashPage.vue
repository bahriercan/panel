<script setup>
import { ref, computed, onMounted } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import DuotoneIcon from '../../components/DuotoneIcon.vue'
import { useClub } from '../../stores/club.js'
import { useJira } from '../../stores/jira.js'
import { kisaTarih, saat, basHarfler } from '../../lib/format.js'

const {
  state: clubState,
  uyeBul,
  adminLoglariYukle,
  copKutusundanGeriYukle,
  copKutusundanKaliciSil,
  copKutusunuBosalt
} = useClub()
const { yukle: jiraYukle } = useJira()

const sekme = ref('cop') // 'cop' | 'loglar'
const yukleniyor = ref(false)
const hata = ref('')
const mesaj = ref('')

// Çöp kutusu filtreleri
const copTabloFiltre = ref('hepsi')
const copArama = ref('')
const acikCopDetay = ref(null)
const bosaltOnay = ref(false)

// Log filtreleri
const logIslemFiltre = ref('hepsi')
const logTabloFiltre = ref('hepsi')
const logArama = ref('')
const acikLogDetay = ref(null)

const tabloEtiketleri = {
  events: 'Toplantı',
  issues: 'Görev',
  projects: 'Proje',
  documents: 'Doküman',
  inventory_items: 'Envanter',
  budget_entries: 'Bütçe',
  milestones: 'Teslim Hedefi',
  announcements: 'Duyuru',
  sprints: 'Sprint',
  epics: 'Ana Hedef'
}

const islemRozetleri = {
  INSERT: { ad: 'Eklendi', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  UPDATE: { ad: 'Güncellendi', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  DELETE: { ad: 'Silindi', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  RESTORE: { ad: 'Geri Yüklendi', cls: 'bg-violet-50 text-violet-700 border-violet-200' }
}

const filtrelenmisCop = computed(() => {
  const q = copArama.value.trim().toLowerCase()
  return clubState.copKutusu.filter((item) => {
    if (copTabloFiltre.value !== 'hepsi' && item.tablo !== copTabloFiltre.value) return false
    if (q) {
      const hedef = `${item.ozet} ${tabloEtiketleri[item.tablo] || item.tablo}`.toLowerCase()
      if (!hedef.includes(q)) return false
    }
    return true
  })
})

const filtrelenmisLoglar = computed(() => {
  const q = logArama.value.trim().toLowerCase()
  return clubState.denetimLoglari.filter((log) => {
    if (logIslemFiltre.value !== 'hepsi' && log.islem !== logIslemFiltre.value) return false
    if (logTabloFiltre.value !== 'hepsi' && log.tablo !== logTabloFiltre.value) return false
    if (q) {
      const kisi = log.actor_id ? (uyeBul(log.actor_id)?.ad_soyad || '') : ''
      const hedef = `${log.ozet} ${kisi} ${tabloEtiketleri[log.tablo] || log.tablo}`.toLowerCase()
      if (!hedef.includes(q)) return false
    }
    return true
  })
})

function degerFormatla(val) {
  if (val === null || val === undefined || val === '') return '—'
  if (typeof val === 'boolean') return val ? 'Evet' : 'Hayır'
  if (typeof val === 'object') return JSON.stringify(val)
  return String(val)
}

const gizliAlanlar = new Set(['updated_at', 'created_at', 'id'])

function degisiklikFarklari(log) {
  const eski = log.eski_veri || {}
  const yeni = log.yeni_veri || {}

  if (log.islem === 'UPDATE') {
    const anahtarlar = [...new Set([...Object.keys(eski), ...Object.keys(yeni)])]
    const farklar = []
    for (const k of anahtarlar) {
      if (gizliAlanlar.has(k)) continue
      const eStr = JSON.stringify(eski[k] ?? null)
      const yStr = JSON.stringify(yeni[k] ?? null)
      if (eStr !== yStr) {
        farklar.push({
          alan: k,
          eski: degerFormatla(eski[k]),
          yeni: degerFormatla(yeni[k])
        })
      }
    }
    return farklar
  }

  const kaynak = log.islem === 'DELETE' ? eski : yeni
  return Object.keys(kaynak)
    .filter((k) => !gizliAlanlar.has(k) && kaynak[k] !== null && kaynak[k] !== '')
    .map((k) => ({
      alan: k,
      deger: degerFormatla(kaynak[k])
    }))
}

async function yenile() {
  yukleniyor.value = true
  hata.value = ''
  try {
    await adminLoglariYukle()
  } catch (e) {
    hata.value = e.message || 'Kayıtlar yüklenemedi.'
  } finally {
    yukleniyor.value = false
  }
}

async function geriYukle(item) {
  hata.value = ''
  mesaj.value = ''
  yukleniyor.value = true
  try {
    await copKutusundanGeriYukle(item.id)
    await jiraYukle()
    mesaj.value = `"${item.ozet}" başarıyla geri yüklendi.`
    setTimeout(() => {
      mesaj.value = ''
    }, 4500)
  } catch (e) {
    hata.value = e.message
  } finally {
    yukleniyor.value = false
  }
}

async function kaliciSil(item) {
  hata.value = ''
  mesaj.value = ''
  yukleniyor.value = true
  try {
    await copKutusundanKaliciSil(item)
    mesaj.value = `"${item.ozet}" kalıcı olarak silindi.`
    setTimeout(() => {
      mesaj.value = ''
    }, 3500)
  } catch (e) {
    hata.value = e.message
  } finally {
    yukleniyor.value = false
  }
}

async function tumunuBosalt() {
  hata.value = ''
  mesaj.value = ''
  yukleniyor.value = true
  try {
    await copKutusunuBosalt()
    bosaltOnay.value = false
    mesaj.value = 'Çöp kutusu boşaltıldı.'
    setTimeout(() => {
      mesaj.value = ''
    }, 3500)
  } catch (e) {
    hata.value = e.message
  } finally {
    yukleniyor.value = false
  }
}

onMounted(() => {
  void yenile()
})
</script>

<template>
  <PageHeader
    eyebrow="Yönetim"
    title="Çöp Kutusu & Değişiklik Günlüğü"
    description="Silinen kayıtları tek tıkla geri yükle; tüm ekleme, güncelleme ve silme işlemlerinin geçmişini (eski → yeni farklarıyla) incele."
  >
    <template #actions>
      <button type="button" class="btn-outline" :disabled="yukleniyor" @click="yenile">
        <DuotoneIcon name="restore" class="w-4 h-4" />
        <span>{{ yukleniyor ? 'Yenileniyor…' : 'Yenile' }}</span>
      </button>
    </template>
  </PageHeader>

  <div class="container-page pb-14 space-y-6">
    <!-- SQL Kurulum Uyarısı (003_trash_and_audit.sql henüz çalıştırılmadıysa) -->
    <div
      v-if="!clubState.faz3Hazir"
      class="card border-amber-200 bg-amber-50/70 px-5 py-3.5 text-xs text-amber-900 flex items-center gap-2.5"
    >
      <DuotoneIcon name="warning" class="w-4 h-4 shrink-0 text-amber-700" />
      <span>
        Çöp kutusu ve değişiklik günlüğünü aktifleştirmek için
        <code class="font-mono font-semibold">panel/supabase/migrations/003_trash_and_audit.sql</code>
        dosyasını Supabase SQL Editor içinde bir kez çalıştırman yeterli.
      </span>
    </div>

    <div
      v-if="mesaj"
      class="rounded-[10px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 inline-flex items-center gap-2 w-full"
      role="status"
    >
      <DuotoneIcon name="check-circle" class="w-4 h-4 shrink-0 text-emerald-600" />
      <span>{{ mesaj }}</span>
    </div>

    <div
      v-if="hata"
      class="rounded-[10px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
      role="alert"
    >
      {{ hata }}
    </div>

    <!-- Sekme Seçici -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="inline-flex rounded-[10px] border border-[#E2E9F3] bg-white p-1 gap-1 shadow-[0_4px_14px_rgba(19,36,91,0.04)]">
        <button
          type="button"
          class="px-4 py-2 rounded-[7px] text-xs font-semibold inline-flex items-center gap-2 transition"
          :class="sekme === 'cop' ? 'bg-[#13245B] text-white shadow-sm' : 'text-[#4E6188] hover:text-[#13245B] hover:bg-[#EEF2F7]'"
          @click="sekme = 'cop'"
        >
          <DuotoneIcon name="trash" class="w-4 h-4" />
          <span>Çöp Kutusu ({{ clubState.copKutusu.length }})</span>
        </button>
        <button
          type="button"
          class="px-4 py-2 rounded-[7px] text-xs font-semibold inline-flex items-center gap-2 transition"
          :class="sekme === 'loglar' ? 'bg-[#13245B] text-white shadow-sm' : 'text-[#4E6188] hover:text-[#13245B] hover:bg-[#EEF2F7]'"
          @click="sekme = 'loglar'"
        >
          <DuotoneIcon name="activity" class="w-4 h-4" />
          <span>Değişiklik Günlüğü ({{ clubState.denetimLoglari.length }})</span>
        </button>
      </div>

      <template v-if="sekme === 'cop' && clubState.copKutusu.length">
        <button
          v-if="!bosaltOnay"
          type="button"
          class="px-3.5 py-2 rounded-[6px] text-xs font-semibold border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 transition"
          @click="bosaltOnay = true"
        >
          Çöp Kutusunu Boşalt
        </button>
        <div v-else class="flex items-center gap-2 rounded-[6px] border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs">
          <span class="font-semibold text-rose-800">Tüm silinenler kalıcı olarak silinsin mi?</span>
          <button
            type="button"
            class="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold hover:bg-rose-500"
            :disabled="yukleniyor"
            @click="tumunuBosalt"
          >
            Evet, Boşalt
          </button>
          <button type="button" class="px-2 py-1 text-slate-600 hover:text-[#13245B]" @click="bosaltOnay = false">
            Vazgeç
          </button>
        </div>
      </template>
    </div>

    <!-- ==================== 1. ÇÖP KUTUSU ==================== -->
    <template v-if="sekme === 'cop'">
      <div class="card p-3.5 flex flex-wrap items-center gap-2.5 text-xs">
        <input
          v-model="copArama"
          class="input !py-1.5 !px-3 !text-xs !w-56"
          placeholder="Silinen kayıt ara..."
        />
        <select v-model="copTabloFiltre" class="input !py-1.5 !px-2.5 !w-auto !text-xs">
          <option value="hepsi">Tüm modüller</option>
          <option v-for="(etiket, key) in tabloEtiketleri" :key="key" :value="key">{{ etiket }}</option>
        </select>
        <span class="ml-auto font-mono text-slate-400">{{ filtrelenmisCop.length }} kayıt</span>
      </div>

      <div v-if="filtrelenmisCop.length" class="space-y-3">
        <article
          v-for="item in filtrelenmisCop"
          :key="item.id"
          class="card p-4 sm:p-5 space-y-3"
        >
          <div class="flex flex-wrap items-start justify-between gap-4">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2 text-[11px]">
                <span class="px-2 py-0.5 rounded bg-[#DCE3F0] text-[#13245B] font-semibold">
                  {{ tabloEtiketleri[item.tablo] || item.tablo }}
                </span>
                <span class="text-slate-500">
                  Silen:
                  <strong class="text-[#13245B]">{{ item.silen_id ? (uyeBul(item.silen_id)?.ad_soyad || 'Üye') : 'Sistem' }}</strong>
                </span>
                <span class="font-mono text-slate-400">
                  {{ kisaTarih(item.silinme_zamani) }} {{ saat(item.silinme_zamani) }}
                </span>
              </div>

              <h3 class="mt-2 font-display font-bold text-[#13245B] text-base">{{ item.ozet }}</h3>

              <button
                type="button"
                class="mt-1.5 text-xs font-semibold text-[#5A81DB] hover:underline"
                @click="acikCopDetay = acikCopDetay === item.id ? null : item.id"
              >
                {{ acikCopDetay === item.id ? 'Kaydı gizle' : 'Kayıt detayını gör' }}
              </button>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                class="btn-primary !py-2 !px-3.5 !text-xs"
                :disabled="yukleniyor"
                @click="geriYukle(item)"
              >
                <DuotoneIcon name="restore" class="w-3.5 h-3.5" />
                <span>Geri Yükle</span>
              </button>
              <button
                type="button"
                class="px-3 py-2 rounded-[6px] text-xs font-semibold text-rose-700 border border-rose-200 hover:bg-rose-50 transition"
                :disabled="yukleniyor"
                @click="kaliciSil(item)"
              >
                Kalıcı Sil
              </button>
            </div>
          </div>

          <pre
            v-if="acikCopDetay === item.id"
            class="rounded-[8px] border border-[#E2E9F3] bg-[#F8FAFE] p-3.5 text-[11px] font-mono text-[#13245B] overflow-x-auto max-h-64"
          >{{ JSON.stringify(item.kayit_veri, null, 2) }}</pre>
        </article>
      </div>

      <EmptyState
        v-else
        icon="trash"
        title="Çöp kutusu boş"
        description="Silinen toplantı, görev, proje, doküman ve diğer kayıtlar kalıcı yok olmadan önce buraya düşer."
      />
    </template>

    <!-- ==================== 2. DEĞİŞİKLİK GÜNLÜĞÜ (AUDIT LOG) ==================== -->
    <template v-else>
      <div class="card p-3.5 flex flex-wrap items-center gap-2.5 text-xs">
        <input
          v-model="logArama"
          class="input !py-1.5 !px-3 !text-xs !w-56"
          placeholder="Kayıt veya üye adı ara..."
        />
        <select v-model="logIslemFiltre" class="input !py-1.5 !px-2.5 !w-auto !text-xs">
          <option value="hepsi">Tüm işlemler</option>
          <option value="INSERT">Eklendi</option>
          <option value="UPDATE">Güncellendi</option>
          <option value="DELETE">Silindi</option>
          <option value="RESTORE">Geri Yüklendi</option>
        </select>
        <select v-model="logTabloFiltre" class="input !py-1.5 !px-2.5 !w-auto !text-xs">
          <option value="hepsi">Tüm modüller</option>
          <option v-for="(etiket, key) in tabloEtiketleri" :key="key" :value="key">{{ etiket }}</option>
        </select>
        <span class="ml-auto font-mono text-slate-400">{{ filtrelenmisLoglar.length }} kayıt</span>
      </div>

      <div v-if="filtrelenmisLoglar.length" class="card divide-y divide-slate-100 overflow-hidden">
        <article
          v-for="log in filtrelenmisLoglar"
          :key="log.id"
          class="p-4 sm:px-5 space-y-2.5 hover:bg-[#F8FAFE]/70 transition"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0 flex-1">
              <span class="w-8 h-8 rounded-full bg-[#DCE3F0] text-[#13245B] text-[10px] font-bold grid place-items-center shrink-0">
                {{ basHarfler(log.actor_id ? (uyeBul(log.actor_id)?.ad_soyad || 'Ü') : 'S') }}
              </span>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2 text-[11px]">
                  <span
                    class="px-2 py-0.5 rounded-full font-semibold border"
                    :class="islemRozetleri[log.islem]?.cls"
                  >
                    {{ islemRozetleri[log.islem]?.ad || log.islem }}
                  </span>
                  <span class="px-2 py-0.5 rounded bg-[#EEF2F7] text-[#13245B] font-semibold">
                    {{ tabloEtiketleri[log.tablo] || log.tablo }}
                  </span>
                  <span class="font-semibold text-[#13245B]">
                    {{ log.actor_id ? (uyeBul(log.actor_id)?.ad_soyad || 'Üye') : 'Sistem' }}
                  </span>
                  <span class="font-mono text-slate-400">
                    {{ kisaTarih(log.created_at) }} {{ saat(log.created_at) }}
                  </span>
                </div>
                <div class="mt-1 text-sm font-medium text-[#13245B] truncate">{{ log.ozet }}</div>
              </div>
            </div>

            <button
              type="button"
              class="text-xs font-semibold text-[#5A81DB] hover:underline shrink-0"
              @click="acikLogDetay = acikLogDetay === log.id ? null : log.id"
            >
              {{ acikLogDetay === log.id ? 'Farkı gizle' : 'Farkı gör (Eski → Yeni)' }}
            </button>
          </div>

          <!-- Git Tarzı Fark Görünümü -->
          <div
            v-if="acikLogDetay === log.id"
            class="rounded-[8px] border border-[#E2E9F3] bg-[#F8FAFE] overflow-hidden text-xs font-mono"
          >
            <div v-if="log.islem === 'UPDATE'" class="divide-y divide-slate-200/70">
              <div
                v-for="f in degisiklikFarklari(log)"
                :key="f.alan"
                class="px-3.5 py-2 grid sm:grid-cols-12 gap-2 items-start"
              >
                <span class="sm:col-span-3 font-semibold text-[#13245B]">{{ f.alan }}</span>
                <span class="sm:col-span-4 px-2 py-0.5 rounded bg-rose-50 text-rose-800 break-all">− {{ f.eski }}</span>
                <span class="sm:col-span-5 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 break-all">+ {{ f.yeni }}</span>
              </div>
              <div v-if="!degisiklikFarklari(log).length" class="px-3.5 py-2.5 text-slate-400">
                Alan farkı bulunmuyor.
              </div>
            </div>

            <div v-else class="divide-y divide-slate-200/70">
              <div
                v-for="f in degisiklikFarklari(log)"
                :key="f.alan"
                class="px-3.5 py-1.5 grid sm:grid-cols-12 gap-2 items-start"
              >
                <span class="sm:col-span-3 font-semibold text-[#13245B]">{{ f.alan }}</span>
                <span
                  class="sm:col-span-9 break-all"
                  :class="log.islem === 'DELETE' ? 'text-rose-700' : 'text-emerald-800'"
                >
                  {{ f.deger }}
                </span>
              </div>
            </div>
          </div>
        </article>
      </div>

      <EmptyState
        v-else
        icon="activity"
        title="Henüz değişiklik kaydı yok"
        description="Tüm ekleme, güncelleme, silme ve geri yükleme işlemleri otomatik olarak burada tutulur."
      />
    </template>
  </div>
</template>
