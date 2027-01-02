<script setup>
import { ref, computed } from 'vue'
import DuotoneIcon from '../DuotoneIcon.vue'
import { useJira } from '../../stores/jira.js'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { kisaTarih, saat, renk, basHarfler } from '../../lib/format.js'

const { state: clubState, uyeBul, projeBul } = useClub()
const projeler = computed(() => clubState.projeler)
const uyeler = computed(() => clubState.uyeler)

const props = defineProps({
  gorevId: { type: String, default: null }
})
const emit = defineEmits(['close'])

const {
  state,
  gorevTurleri,
  gorevOncelikleri,
  gorevBul,
  epicBul,
  geciktiMi,
  gorevGuncelle,
  gorevSil,
  altGorevEkle,
  altGorevSorumlularGuncelle,
  altGorevDegistir,
  altGorevSil,
  yorumEkle
} = useJira()

const { state: authState, isAdmin } = useAuth()

const gorev = computed(() => (props.gorevId ? gorevBul(props.gorevId) : null))
const aktifUyeler = computed(() => uyeler.value.filter((u) => u.aktif))

const yeniAltGorev = ref('')
const yeniAltSorumlular = ref([])
const altGorevHata = ref('')
const altGorevEkleniyor = ref(false)
const altGorevInputRef = ref(null)
const mentionSeciliIndeks = ref(0)
const yeniYorum = ref('')
const yeniEtiket = ref('')
const silOnay = ref(false)

const kalanYeniAltUyeler = computed(() =>
  aktifUyeler.value.filter((u) => !yeniAltSorumlular.value.includes(u.id))
)

const mentionEslesme = computed(() => {
  const metin = yeniAltGorev.value || ''
  const eslesme = metin.match(/(?:^|\s)@([^\s@]*)$/)
  if (!eslesme) return null
  return {
    sorgu: (eslesme[1] || '').toLocaleLowerCase('tr-TR'),
    ham: eslesme[0]
  }
})

const mentionOnerileri = computed(() => {
  if (!mentionEslesme.value) return []
  const q = mentionEslesme.value.sorgu
  return kalanYeniAltUyeler.value
    .filter((u) => {
      if (!q) return true
      const ad = (u.ad_soyad || '').toLocaleLowerCase('tr-TR')
      const kad = (u.kullanici_adi || '').toLocaleLowerCase('tr-TR')
      return ad.includes(q) || kad.includes(q)
    })
    .slice(0, 6)
})

function yeniAltSorumluEkle(uyeId) {
  if (!uyeId || yeniAltSorumlular.value.includes(uyeId)) return
  yeniAltSorumlular.value = [...yeniAltSorumlular.value, uyeId]
}

function yeniAltSorumluKaldir(uyeId) {
  yeniAltSorumlular.value = yeniAltSorumlular.value.filter((id) => id !== uyeId)
}

function mentionSec(uye) {
  yeniAltSorumluEkle(uye.id)
  yeniAltGorev.value = yeniAltGorev.value.replace(/(?:^|\s)@[^\s@]*$/, (m) => (m.startsWith(' ') ? ' ' : ''))
  mentionSeciliIndeks.value = 0
  altGorevInputRef.value?.focus()
}

function altGorevTus(e) {
  const liste = mentionOnerileri.value
  if (!liste.length) return
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    mentionSeciliIndeks.value = (mentionSeciliIndeks.value + 1) % liste.length
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    mentionSeciliIndeks.value = (mentionSeciliIndeks.value - 1 + liste.length) % liste.length
  } else if (e.key === 'Tab' || e.key === 'Enter') {
    e.preventDefault()
    const secilen = liste[mentionSeciliIndeks.value] || liste[0]
    if (secilen) mentionSec(secilen)
  } else if (e.key === 'Escape') {
    e.stopPropagation()
    yeniAltGorev.value = yeniAltGorev.value.replace(/(?:^|\s)@[^\s@]*$/, '')
    mentionSeciliIndeks.value = 0
  }
}

const uygunSprintler = computed(() => {
  if (!gorev.value) return []
  return state.sprintler.filter((s) => !gorev.value.proje || s.proje === gorev.value.proje)
})

const uygunEpicler = computed(() => {
  if (!gorev.value) return []
  return state.epicler.filter((e) => !gorev.value.proje || e.proje === gorev.value.proje)
})

const altGorevIlerleme = computed(() => {
  const liste = gorev.value?.alt_gorevler || []
  if (!liste.length) return 0
  const tamam = liste.filter((x) => x.tamam).length
  return Math.round((tamam / liste.length) * 100)
})

function altGorevKalanUyeler(sg) {
  const mevcut = Array.isArray(sg.sorumlular) ? sg.sorumlular : []
  return aktifUyeler.value.filter((u) => !mevcut.includes(u.id))
}

async function altEkle() {
  if (!gorev.value || !yeniAltGorev.value.trim() || altGorevEkleniyor.value) return
  altGorevHata.value = ''
  altGorevEkleniyor.value = true
  try {
    await altGorevEkle(gorev.value.id, yeniAltGorev.value, yeniAltSorumlular.value)
    yeniAltGorev.value = ''
    yeniAltSorumlular.value = []
    mentionSeciliIndeks.value = 0
  } catch (err) {
    altGorevHata.value = err instanceof Error ? err.message : 'Alt görev eklenemedi.'
  } finally {
    altGorevEkleniyor.value = false
  }
}

async function altSorumluEkle(sg, uyeId) {
  if (!gorev.value || !uyeId) return
  altGorevHata.value = ''
  const mevcut = Array.isArray(sg.sorumlular) ? sg.sorumlular : []
  if (mevcut.includes(uyeId)) return
  try {
    await altGorevSorumlularGuncelle(gorev.value.id, sg.id, [...mevcut, uyeId])
  } catch (err) {
    altGorevHata.value = err instanceof Error ? err.message : 'Alt görev sorumlusu güncellenemedi.'
  }
}

async function altSorumluKaldir(sg, uyeId) {
  if (!gorev.value) return
  altGorevHata.value = ''
  const mevcut = Array.isArray(sg.sorumlular) ? sg.sorumlular : []
  try {
    await altGorevSorumlularGuncelle(
      gorev.value.id,
      sg.id,
      mevcut.filter((id) => id !== uyeId)
    )
  } catch (err) {
    altGorevHata.value = err instanceof Error ? err.message : 'Alt görev sorumlusu güncellenemedi.'
  }
}

function yorumGonder() {
  if (!gorev.value || !yeniYorum.value.trim()) return
  yorumEkle(gorev.value.id, yeniYorum.value)
  yeniYorum.value = ''
}

function etiketEkle() {
  const et = yeniEtiket.value.trim()
  if (!gorev.value || !et) return
  if (!gorev.value.etiketler.includes(et)) {
    gorevGuncelle(gorev.value.id, { etiketler: [...gorev.value.etiketler, et] })
  }
  yeniEtiket.value = ''
}

function etiketSil(et) {
  if (!gorev.value) return
  gorevGuncelle(gorev.value.id, {
    etiketler: gorev.value.etiketler.filter((x) => x !== et)
  })
}

function banaAta() {
  if (!gorev.value || !authState.user?.id) return
  gorevGuncelle(gorev.value.id, { sorumlu: authState.user.id })
}

function silVeKapat() {
  if (!gorev.value) return
  gorevSil(gorev.value.id)
  silOnay.value = false
  emit('close')
}
</script>

<template>
  <div
    v-if="gorev"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-3 sm:p-6"
    role="dialog"
    aria-modal="true"
    @click.self="emit('close')"
    @keydown.esc="emit('close')"
  >
    <div class="card w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
      <!-- Üst çubuk -->
      <div class="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2.5 py-1 rounded-md bg-navy text-white font-mono text-xs font-semibold">
            {{ gorev.kod }}
          </span>
          <span class="text-xs text-slate-500">
            {{ gorev.proje ? projeBul(gorev.proje)?.ad : 'Genel / Kulüp' }}
          </span>
          <span
            v-if="gorev.epic && epicBul(gorev.epic)"
            class="px-2 py-0.5 rounded-full text-[11px] font-semibold border"
            :class="[renk(epicBul(gorev.epic).renk).bg, renk(epicBul(gorev.epic).renk).text, renk(epicBul(gorev.epic).renk).border]"
          >
            {{ epicBul(gorev.epic).kod }} · {{ epicBul(gorev.epic).baslik }}
          </span>
          <span
            v-if="geciktiMi(gorev)"
            class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-700 inline-flex items-center gap-1"
          >
            <DuotoneIcon name="warning" class="w-3.5 h-3.5" />
            <span>Gecikti</span>
          </span>
        </div>

        <div class="flex items-center gap-2">
          <template v-if="isAdmin">
            <button
              v-if="!silOnay"
              type="button"
              class="px-2.5 py-1 rounded-md text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition"
              @click="silOnay = true"
            >
              Görevi sil
            </button>
            <div v-else class="flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-md px-2 py-1">
              <span class="text-[11px] font-semibold text-rose-800">Silinsin mi?</span>
              <button type="button" class="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-semibold" @click="silVeKapat">Evet</button>
              <button type="button" class="px-1.5 py-0.5 text-[11px] text-slate-600" @click="silOnay = false">Vazgeç</button>
            </div>
          </template>
          <button
            type="button"
            class="w-8 h-8 rounded-md hover:bg-slate-200/70 text-slate-500 grid place-items-center"
            aria-label="Kapat"
            @click="emit('close')"
          >
            <DuotoneIcon name="close" class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Gövde: 2 sütun -->
      <div class="flex-1 overflow-y-auto grid lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <!-- Sol ana içerik -->
        <div class="lg:col-span-8 p-5 sm:p-6 space-y-6">
          <div>
            <label class="text-[11px] font-mono uppercase tracking-wider text-slate-400">Başlık</label>
            <input
              :value="gorev.baslik"
              class="mt-1 w-full font-display text-lg sm:text-xl font-bold text-navy bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-500 focus:bg-white rounded-lg px-2.5 py-1.5 -mx-2.5 focus:outline-none transition"
              @change="gorevGuncelle(gorev.id, { baslik: $event.target.value })"
            />
          </div>

          <div>
            <label class="text-xs font-semibold text-slate-600">Açıklama</label>
            <textarea
              :value="gorev.aciklama"
              rows="3"
              placeholder="Teknik detaylar, kabul kriterleri veya bağlantılar..."
              class="input mt-1.5"
              @change="gorevGuncelle(gorev.id, { aciklama: $event.target.value })"
            ></textarea>
          </div>

          <!-- Alt görevler -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-semibold text-slate-600">
                Alt Görevler ({{ gorev.alt_gorevler.filter((x) => x.tamam).length }}/{{ gorev.alt_gorevler.length }})
              </span>
              <span v-if="gorev.alt_gorevler.length" class="text-xs font-mono text-slate-500">%{{ altGorevIlerleme }}</span>
            </div>

            <div v-if="gorev.alt_gorevler.length" class="h-1.5 rounded-full bg-slate-100 overflow-hidden mb-3">
              <div class="h-full bg-emerald-500 transition-all" :style="{ width: altGorevIlerleme + '%' }"></div>
            </div>

            <div class="space-y-1.5">
              <div
                v-for="sg in gorev.alt_gorevler"
                :key="sg.id"
                class="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2"
              >
                <div class="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    :checked="sg.tamam"
                    class="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                    @change="altGorevDegistir(gorev.id, sg.id)"
                  />
                  <span class="text-sm flex-1 min-w-0 break-words" :class="sg.tamam ? 'line-through text-slate-400' : 'text-navy'">
                    {{ sg.baslik }}
                  </span>
                  <button
                    type="button"
                    class="text-slate-400 hover:text-rose-600 p-0.5 rounded shrink-0"
                    title="Alt görevi kaldır"
                    @click="altGorevSil(gorev.id, sg.id)"
                  >
                    <DuotoneIcon name="close" class="w-3.5 h-3.5" />
                  </button>
                </div>

                <!-- Etiketlenen kişiler + yeni kişi ekleme -->
                <div class="pl-6 flex flex-wrap items-center gap-1.5">
                  <span
                    v-for="uid in sg.sorumlular || []"
                    :key="uid"
                    class="inline-flex items-center gap-1 pl-1 pr-1.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-medium"
                  >
                    <span class="w-4 h-4 rounded-full bg-navy text-white text-[8px] font-bold grid place-items-center shrink-0">
                      {{ basHarfler(uyeBul(uid)?.ad_soyad || 'Ü') }}
                    </span>
                    <span>@{{ uyeBul(uid)?.ad_soyad || 'Üye' }}</span>
                    <button
                      type="button"
                      class="text-blue-400 hover:text-rose-600 transition ml-0.5"
                      title="Kişiyi kaldır"
                      @click="altSorumluKaldir(sg, uid)"
                    >
                      ×
                    </button>
                  </span>

                  <select
                    v-if="altGorevKalanUyeler(sg).length"
                    value=""
                    class="text-[11px] font-medium rounded-full px-2 py-0.5 border border-dashed border-slate-300 bg-white text-slate-500 hover:border-blue-400 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer transition"
                    aria-label="Alt göreve kişi ekle"
                    @change="altSorumluEkle(sg, $event.target.value); $event.target.value = ''"
                  >
                    <option value="">+ Kişi etiketle</option>
                    <option v-for="u in altGorevKalanUyeler(sg)" :key="u.id" :value="u.id">
                      @{{ u.ad_soyad }}
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <form class="mt-2.5 space-y-2" @submit.prevent="altEkle">
              <div class="relative flex flex-col sm:flex-row gap-2">
                <div class="relative flex-1">
                  <input
                    ref="altGorevInputRef"
                    v-model="yeniAltGorev"
                    class="input !py-1.5 w-full"
                    placeholder="+ Alt görev ekle... (@kişi yazarak birden fazla kişi etiketle)"
                    @keydown="altGorevTus"
                  />

                  <!-- @etiketleme öneri listesi -->
                  <div
                    v-if="mentionOnerileri.length"
                    class="absolute left-0 right-0 bottom-full mb-1.5 z-20 rounded-xl border border-slate-200 bg-white shadow-lg py-1 overflow-hidden"
                  >
                    <div class="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-100">
                      Kişi etiketle (Enter / Tıkla)
                    </div>
                    <button
                      v-for="(u, idx) in mentionOnerileri"
                      :key="u.id"
                      type="button"
                      class="w-full px-2.5 py-1.5 text-left flex items-center gap-2 text-xs transition"
                      :class="idx === mentionSeciliIndeks ? 'bg-blue-50 text-navy' : 'text-slate-700 hover:bg-slate-50'"
                      @mousedown.prevent="mentionSec(u)"
                    >
                      <span class="w-5 h-5 rounded-full bg-navy text-white text-[9px] font-bold grid place-items-center shrink-0">
                        {{ basHarfler(u.ad_soyad) }}
                      </span>
                      <span class="font-medium truncate">{{ u.ad_soyad }}</span>
                      <span v-if="u.kullanici_adi" class="text-[11px] font-mono text-slate-400 ml-auto">@{{ u.kullanici_adi }}</span>
                    </button>
                  </div>
                </div>

                <select
                  v-if="kalanYeniAltUyeler.length"
                  value=""
                  class="input !py-1.5 !text-xs sm:w-44 shrink-0"
                  aria-label="Yeni alt göreve kişi ekle"
                  @change="yeniAltSorumluEkle($event.target.value); $event.target.value = ''"
                >
                  <option value="">+ Kişi etiketle...</option>
                  <option v-for="u in kalanYeniAltUyeler" :key="u.id" :value="u.id">
                    @{{ u.ad_soyad }}
                  </option>
                </select>

                <button
                  type="submit"
                  class="btn-ghost !py-1.5 !px-3 !text-xs shrink-0"
                  :disabled="!yeniAltGorev.trim() || altGorevEkleniyor"
                >
                  {{ altGorevEkleniyor ? '...' : 'Ekle' }}
                </button>
              </div>

              <!-- Yeni alt görev için seçilen kişiler -->
              <div v-if="yeniAltSorumlular.length" class="flex flex-wrap items-center gap-1.5">
                <span class="text-[11px] text-slate-400">Etiketlenenler:</span>
                <span
                  v-for="uid in yeniAltSorumlular"
                  :key="uid"
                  class="inline-flex items-center gap-1 pl-1 pr-1.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-medium"
                >
                  <span class="w-4 h-4 rounded-full bg-navy text-white text-[8px] font-bold grid place-items-center shrink-0">
                    {{ basHarfler(uyeBul(uid)?.ad_soyad || 'Ü') }}
                  </span>
                  <span>@{{ uyeBul(uid)?.ad_soyad || 'Üye' }}</span>
                  <button
                    type="button"
                    class="text-blue-400 hover:text-rose-600 transition ml-0.5"
                    title="Kaldır"
                    @click="yeniAltSorumluKaldir(uid)"
                  >
                    ×
                  </button>
                </span>
              </div>

              <div
                v-if="altGorevHata"
                class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
              >
                {{ altGorevHata }}
              </div>
            </form>
          </div>

          <!-- Yorumlar -->
          <div>
            <div class="text-xs font-semibold text-slate-600 mb-3">
              Yorumlar ({{ gorev.yorumlar.length }})
            </div>

            <div v-if="gorev.yorumlar.length" class="space-y-3 mb-4">
              <div
                v-for="y in gorev.yorumlar"
                :key="y.id"
                class="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div class="flex items-center justify-between gap-2 text-xs">
                  <div class="flex items-center gap-2">
                    <span class="w-6 h-6 rounded-full bg-navy text-white text-[10px] font-bold grid place-items-center">
                      {{ basHarfler(uyeBul(y.yazar)?.ad_soyad || y.yazar_ad || 'Ü') }}
                    </span>
                    <span class="font-semibold text-navy">{{ uyeBul(y.yazar)?.ad_soyad || y.yazar_ad || 'Üye' }}</span>
                  </div>
                  <span class="text-slate-400 font-mono text-[11px]">{{ kisaTarih(y.tarih) }} {{ saat(y.tarih) }}</span>
                </div>
                <p class="mt-2 text-sm text-slate-700 leading-relaxed">{{ y.metin }}</p>
              </div>
            </div>

            <form class="space-y-2" @submit.prevent="yorumGonder">
              <textarea
                v-model="yeniYorum"
                rows="2"
                class="input"
                placeholder="Güncelleme, test sonucu veya not yaz..."
              ></textarea>
              <div class="flex justify-end">
                <button type="submit" class="btn-primary !py-1.5 !px-3.5 !text-xs" :disabled="!yeniYorum.trim()">
                  Yorum gönder
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- Sağ özellikler paneli -->
        <div class="lg:col-span-4 p-5 bg-slate-50/50 space-y-4 text-xs">
          <div>
            <label class="font-semibold text-slate-600">Durum</label>
            <select
              :value="gorev.durum"
              class="input mt-1 !py-1.5 !text-xs font-semibold"
              @change="gorevGuncelle(gorev.id, { durum: $event.target.value })"
            >
              <option v-for="s in state.sutunlar" :key="s.id" :value="s.id">{{ s.ad }}</option>
            </select>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="font-semibold text-slate-600">Tür</label>
              <select
                :value="gorev.tur"
                class="input mt-1 !py-1.5 !text-xs"
                @change="gorevGuncelle(gorev.id, { tur: $event.target.value })"
              >
                <option v-for="t in gorevTurleri" :key="t.id" :value="t.id">{{ t.ad }}</option>
              </select>
            </div>
            <div>
              <label class="font-semibold text-slate-600">Öncelik</label>
              <select
                :value="gorev.oncelik"
                class="input mt-1 !py-1.5 !text-xs"
                @change="gorevGuncelle(gorev.id, { oncelik: $event.target.value })"
              >
                <option v-for="o in gorevOncelikleri" :key="o.id" :value="o.id">{{ o.ad }}</option>
              </select>
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between">
              <label class="font-semibold text-slate-600">Sorumlu</label>
              <button type="button" class="text-[11px] font-semibold text-blue-700 hover:underline" @click="banaAta">
                Bana ata
              </button>
            </div>
            <select
              :value="gorev.sorumlu || ''"
              class="input mt-1 !py-1.5 !text-xs"
              @change="gorevGuncelle(gorev.id, { sorumlu: $event.target.value || null })"
            >
              <option value="">Atanmamış</option>
              <option v-for="u in uyeler.filter((x) => x.aktif)" :key="u.id" :value="u.id">
                {{ u.ad_soyad }} ({{ u.ekip }})
              </option>
            </select>
          </div>

          <div>
            <label class="font-semibold text-slate-600">Proje</label>
            <select
              :value="gorev.proje || ''"
              class="input mt-1 !py-1.5 !text-xs"
              @change="gorevGuncelle(gorev.id, { proje: $event.target.value || null, sprint: null, epic: null })"
            >
              <option value="">Genel / Kulüp</option>
              <option v-for="p in projeler" :key="p.id" :value="p.id">{{ p.ad }} ({{ p.kod }})</option>
            </select>
          </div>

          <div>
            <label class="font-semibold text-slate-600">Sprint / Dönem</label>
            <select
              :value="gorev.sprint || ''"
              class="input mt-1 !py-1.5 !text-xs"
              @change="gorevGuncelle(gorev.id, { sprint: $event.target.value || null })"
            >
              <option value="">Backlog (Sprint yok)</option>
              <option v-for="sp in uygunSprintler" :key="sp.id" :value="sp.id">
                {{ sp.ad }} ({{ sp.durum === 'aktif' ? 'Aktif' : sp.durum === 'tamamlandi' ? 'Bitti' : 'Planlı' }})
              </option>
            </select>
          </div>

          <div>
            <label class="font-semibold text-slate-600">Ana Hedef (Epic)</label>
            <select
              :value="gorev.epic || ''"
              class="input mt-1 !py-1.5 !text-xs"
              @change="gorevGuncelle(gorev.id, { epic: $event.target.value || null })"
            >
              <option value="">Seçilmedi</option>
              <option v-for="ep in uygunEpicler" :key="ep.id" :value="ep.id">
                {{ ep.kod }} — {{ ep.baslik }}
              </option>
            </select>
          </div>

          <div>
            <label class="font-semibold text-slate-600">Son tarih</label>
            <input
              type="date"
              :value="gorev.son_tarih"
              class="input mt-1 !py-1.5 !text-xs"
              @change="gorevGuncelle(gorev.id, { son_tarih: $event.target.value })"
            />
          </div>

          <!-- Etiketler -->
          <div>
            <label class="font-semibold text-slate-600">Etiketler</label>
            <div v-if="gorev.etiketler.length" class="mt-1.5 flex flex-wrap gap-1.5">
              <span
                v-for="et in gorev.etiketler"
                :key="et"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] text-slate-700"
              >
                #{{ et }}
                <button type="button" class="text-slate-400 hover:text-rose-600" aria-label="Etiketi kaldır" @click="etiketSil(et)">
                  <DuotoneIcon name="close" class="w-3 h-3" />
                </button>
              </span>
            </div>
            <form class="mt-1.5 flex gap-1.5" @submit.prevent="etiketEkle">
              <input v-model="yeniEtiket" class="input !py-1 !text-xs" placeholder="Etiket ekle..." />
              <button type="submit" class="btn-ghost !py-1 !px-2.5 !text-xs">+</button>
            </form>
          </div>

          <div class="pt-3 border-t border-slate-200 text-[11px] text-slate-400">
            Oluşturan: <span class="text-slate-600 font-medium">{{ uyeBul(gorev.olusturan)?.ad_soyad || 'Üye' }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
