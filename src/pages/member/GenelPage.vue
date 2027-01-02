<script setup>
import { ref, reactive, computed } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import DuotoneIcon from '../../components/DuotoneIcon.vue'
import { useAuth } from '../../stores/auth.js'
import { useClub } from '../../stores/club.js'
import { tarih, renk } from '../../lib/format.js'

const { state: authState, isAdmin, canWrite } = useAuth()
const {
  state: clubState,
  dokumanKlasorleri,
  kategoriGorebilirMi,
  klasorBul,
  uyeBul,
  dokumanOlustur,
  dosyaIndirmeLinki,
  dokumanSil
} = useClub()

const izinliKlasorler = computed(() =>
  dokumanKlasorleri.value.filter((k) => kategoriGorebilirMi('dokumanlar', 'dokuman_kategorileri', k.slug))
)

const seciliKlasor = ref('hepsi')
const dokModal = ref(false)
const dokHata = ref('')
const dokKaydediliyor = ref(false)
const dokDosyalar = ref([])
const dokForm = reactive({
  klasor: 'raporlar',
  baslik: '',
  ozet: '',
  icerik_md: '',
  link: ''
})

const genelDokumanlar = computed(() =>
  clubState.dokumanlar
    .filter((d) => d.proje === null)
    .sort((a, b) => new Date(b.tarih) - new Date(a.tarih))
)

const filtrelenmis = computed(() =>
  seciliKlasor.value === 'hepsi'
    ? genelDokumanlar.value
    : genelDokumanlar.value.filter((d) => d.klasor === seciliKlasor.value)
)

function modalAc() {
  dokForm.klasor = dokumanKlasorleri.value[0]?.slug || 'raporlar'
  dokForm.baslik = ''
  dokForm.ozet = ''
  dokForm.icerik_md = ''
  dokForm.link = ''
  dokDosyalar.value = []
  dokHata.value = ''
  dokModal.value = true
}

async function kaydet() {
  if (!dokForm.baslik.trim()) return
  dokHata.value = ''
  dokKaydediliyor.value = true
  try {
    await dokumanOlustur({ ...dokForm, proje: null }, dokDosyalar.value)
    dokModal.value = false
  } catch (e) {
    dokHata.value = e.message
  } finally {
    dokKaydediliyor.value = false
  }
}

async function dosyaIndir(f) {
  const url = await dosyaIndirmeLinki(f.storage_path)
  window.open(url, '_blank', 'noopener')
}

function boyutFormatla(bytes) {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
</script>

<template>
  <PageHeader eyebrow="Üye alanı" title="Genel / Kulüp" description="Projelerden bağımsız kulüp dokümanları, şablonlar, notlar ve dosyalar.">
    <template v-if="canWrite" #actions>
      <button type="button" class="btn-primary" @click="modalAc">+ Doküman</button>
    </template>
  </PageHeader>
  <div class="container-page pb-12 space-y-6">
    <div v-if="genelDokumanlar.length" class="flex flex-wrap gap-2">
      <button
        type="button"
        class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition"
        :class="seciliKlasor === 'hepsi' ? 'bg-navy text-white border-navy' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'"
        @click="seciliKlasor = 'hepsi'"
      >
        Tümü ({{ genelDokumanlar.length }})
      </button>
      <button
        v-for="k in izinliKlasorler"
        :key="k.slug"
        type="button"
        class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition"
        :class="seciliKlasor === k.slug ? 'bg-navy text-white border-navy' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'"
        @click="seciliKlasor = k.slug"
      >
        {{ k.ad }}
      </button>
    </div>

    <div v-if="filtrelenmis.length" class="space-y-3">
      <article v-for="d in filtrelenmis" :key="d.id" class="card p-5">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span
            class="px-2 py-0.5 rounded-full font-semibold border"
            :class="[renk(klasorBul(d.klasor)?.renk).bg, renk(klasorBul(d.klasor)?.renk).text, renk(klasorBul(d.klasor)?.renk).border]"
          >
            {{ klasorBul(d.klasor)?.ad || d.klasor }}
          </span>
          <div class="flex items-center gap-3">
            <span class="text-slate-400">{{ tarih(d.tarih) }} · {{ uyeBul(d.yazar)?.ad_soyad || 'Üye' }}</span>
            <button
              v-if="canWrite && (isAdmin || d.yazar === authState.user?.id)"
              type="button"
              class="text-rose-700 hover:underline font-semibold"
              @click="dokumanSil(d.id)"
            >
              Sil
            </button>
          </div>
        </div>
        <h3 class="mt-2 font-display font-bold text-navy">{{ d.baslik }}</h3>
        <p v-if="d.ozet" class="mt-1 text-sm text-slate-600">{{ d.ozet }}</p>
        <p v-if="d.icerik_md" class="mt-2 text-xs text-slate-600 whitespace-pre-line bg-slate-50 border border-slate-200 rounded-lg p-3">{{ d.icerik_md }}</p>
        <div v-if="d.dosyalar?.length || d.link" class="mt-3 flex flex-wrap gap-2">
          <button
            v-for="f in d.dosyalar"
            :key="f.id"
            type="button"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 border border-slate-200 transition"
            @click="dosyaIndir(f)"
          >
            <DuotoneIcon name="paperclip" class="w-3.5 h-3.5 shrink-0 text-[#5A81DB]" />
            <span>{{ f.dosya_adi }}</span>
            <span class="text-slate-400">({{ boyutFormatla(f.boyut_bytes) }})</span>
          </button>
          <a
            v-if="d.link"
            :href="d.link"
            target="_blank"
            rel="noopener"
            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200 hover:bg-blue-100"
          >
            ↗ Harici Bağlantı
          </a>
        </div>
      </article>
    </div>
    <EmptyState
      v-else
      icon="folder"
      :title="genelDokumanlar.length ? 'Bu klasörde doküman yok' : 'Henüz doküman yok'"
      description="Kulüp içi yönerge, bütçe veya sponsorluk dosyalarını buraya yükleyebilirsin."
    >
      <button v-if="canWrite && !genelDokumanlar.length" type="button" class="btn-primary" @click="modalAc">+ İlk dokümanı ekle</button>
    </EmptyState>
  </div>

  <!-- Doküman ekle modal -->
  <div
    v-if="dokModal"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    @click.self="dokModal = false"
  >
    <form class="card w-full max-w-lg p-6 space-y-4" @submit.prevent="kaydet">
      <div class="flex items-start justify-between">
        <h3 class="font-display text-lg font-bold text-navy">Genel Doküman Ekle</h3>
        <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="dokModal = false">
          <DuotoneIcon name="close" class="w-4 h-4" />
        </button>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600">Klasör</label>
          <select v-model="dokForm.klasor" class="input mt-1">
            <option v-for="k in dokumanKlasorleri" :key="k.slug" :value="k.slug">{{ k.ad }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600">Harici link (Drive/GitHub)</label>
          <input v-model="dokForm.link" class="input mt-1" placeholder="https://..." />
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Başlık</label>
        <input v-model="dokForm.baslik" class="input mt-1" required />
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Kısa özet</label>
        <input v-model="dokForm.ozet" class="input mt-1" />
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Notlar</label>
        <textarea v-model="dokForm.icerik_md" rows="3" class="input mt-1"></textarea>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-600">Dosya ekleri (maks. 50 MB)</label>
        <input
          type="file"
          multiple
          class="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-navy hover:file:bg-slate-200"
          @change="dokDosyalar = Array.from($event.target.files || [])"
        />
      </div>

      <p v-if="dokHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">{{ dokHata }}</p>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="btn-ghost" @click="dokModal = false">İptal</button>
        <button type="submit" class="btn-primary" :disabled="dokKaydediliyor">
          {{ dokKaydediliyor ? 'Yükleniyor…' : 'Kaydet' }}
        </button>
      </div>
    </form>
  </div>
</template>
