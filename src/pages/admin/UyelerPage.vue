<script setup>
import { ref, reactive, watch } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import DuotoneIcon from '../../components/DuotoneIcon.vue'
import { useClub } from '../../stores/club.js'
import { useAuth, rolEtiketi } from '../../stores/auth.js'

const {
  state: clubState,
  dokumanKlasorleri,
  etkinlikTurleri,
  uyeYonetimCagir,
  uyeRolGuncelle,
  kulupIzinleriKaydet
} = useClub()
const { state: authState } = useAuth()

const sekme = ref('uyeler') // 'uyeler' | 'izinler'
const modalAcik = ref(false)
const yukleniyor = ref(false)
const sayfaHata = ref('')
const modalHata = ref('')

const yeniUye = reactive({
  ad_soyad: '',
  kullanici_adi: '',
  ekip: 'Yazılım',
  rol: 'uye',
  sifre: ''
})

// Şifre sıfırlama modalı
const sifreModalUye = ref(null)
const yeniGeciciSifre = ref('')
const sifreHata = ref('')

// ---- Kulüp Üyesi Görüntüleme İzinleri ----
const bolumListesi = [
  { id: 'dokumanlar', ad: 'Dokümanlar & Dosyalar', aciklama: 'Aşağıda izin verdiğin klasörlerdeki dokümanları ve dosyaları indirip görüntüler.' },
  { id: 'takvim', ad: 'Takvim & Toplantılar', aciklama: 'Aşağıda izin verdiğin türlerdeki etkinlik ve toplantıları görüntüler.' },
  { id: 'gorevler', ad: 'Görev Panosu', aciklama: 'Görevleri ve ilerlemeyi salt-okunur görüntüler (düzenleyemez).' },
  { id: 'projeler', ad: 'Projeler', aciklama: 'Kulüp ve TEKNOFEST projelerini salt-okunur görüntüler.' },
  { id: 'analiz', ad: 'TEKNOFEST Analiz Rehberi', aciklama: 'Yarışma analizi ve şartname rehberini görüntüler.' },
  { id: 'envanter_butce', ad: 'Envanter & Bütçe', aciklama: 'Donanım envanteri ve kulüp bütçe özetini salt-okunur görüntüler.' }
]

const izinForm = reactive({
  gorevler: false,
  projeler: false,
  takvim: false,
  dokumanlar: false,
  analiz: false,
  envanter_butce: false,
  dokuman_kategorileri: [],
  etkinlik_turleri: []
})
const izinKaydediliyor = ref(false)
const izinKaydedildi = ref(false)
const izinHata = ref('')

watch(
  () => clubState.kulupIzinleri,
  (val) => {
    if (!val) return
    izinForm.gorevler = Boolean(val.gorevler)
    izinForm.projeler = Boolean(val.projeler)
    izinForm.takvim = Boolean(val.takvim)
    izinForm.dokumanlar = Boolean(val.dokumanlar)
    izinForm.analiz = Boolean(val.analiz)
    izinForm.envanter_butce = Boolean(val.envanter_butce)
    izinForm.dokuman_kategorileri = Array.isArray(val.dokuman_kategorileri) ? [...val.dokuman_kategorileri] : []
    izinForm.etkinlik_turleri = Array.isArray(val.etkinlik_turleri) ? [...val.etkinlik_turleri] : []
  },
  { immediate: true, deep: true }
)

function kategoriToggle(diziAdi, slug) {
  const mevcut = izinForm[diziAdi]
  if (mevcut.includes(slug)) {
    izinForm[diziAdi] = mevcut.filter((x) => x !== slug)
  } else {
    izinForm[diziAdi] = [...mevcut, slug]
  }
}

async function izinleriKaydet() {
  izinHata.value = ''
  izinKaydediliyor.value = true
  try {
    await kulupIzinleriKaydet({
      gorevler: izinForm.gorevler,
      projeler: izinForm.projeler,
      takvim: izinForm.takvim,
      dokumanlar: izinForm.dokumanlar,
      analiz: izinForm.analiz,
      envanter_butce: izinForm.envanter_butce,
      dokuman_kategorileri: izinForm.dokuman_kategorileri,
      etkinlik_turleri: izinForm.etkinlik_turleri
    })
    izinKaydedildi.value = true
    setTimeout(() => {
      izinKaydedildi.value = false
    }, 3000)
  } catch (e) {
    izinHata.value = e.message
  } finally {
    izinKaydediliyor.value = false
  }
}

function rolRozetSinifi(rol) {
  if (rol === 'admin') return 'bg-violet-50 text-violet-700 border-violet-200'
  if (rol === 'kulup_uyesi') return 'bg-amber-50 text-amber-800 border-amber-200'
  return 'bg-blue-50 text-blue-800 border-blue-200'
}

async function uyeOlustur() {
  modalHata.value = ''
  if (!yeniUye.ad_soyad.trim() || !yeniUye.kullanici_adi.trim() || yeniUye.sifre.length < 6) {
    modalHata.value = 'Ad soyad, kullanıcı adı ve en az 6 karakterli geçici şifre zorunludur.'
    return
  }
  yukleniyor.value = true
  try {
    await uyeYonetimCagir({
      action: 'create',
      ad_soyad: yeniUye.ad_soyad.trim(),
      kullanici_adi: yeniUye.kullanici_adi.trim().toLowerCase(),
      ekip: yeniUye.ekip,
      rol: yeniUye.rol,
      sifre: yeniUye.sifre
    })
    yeniUye.ad_soyad = ''
    yeniUye.kullanici_adi = ''
    yeniUye.sifre = ''
    modalAcik.value = false
  } catch (e) {
    modalHata.value = e.message
  } finally {
    yukleniyor.value = false
  }
}

async function durumDegistir(u) {
  sayfaHata.value = ''
  try {
    await uyeYonetimCagir({
      action: 'set_active',
      user_id: u.id,
      aktif: !u.aktif
    })
  } catch (e) {
    sayfaHata.value = e.message
  }
}

async function rolSecildi(u, yeniRol) {
  if (!yeniRol || yeniRol === u.rol) return
  sayfaHata.value = ''
  try {
    await uyeRolGuncelle(u.id, yeniRol)
  } catch (e) {
    sayfaHata.value = e.message
  }
}

function sifreSifirlaAc(u) {
  sifreModalUye.value = u
  yeniGeciciSifre.value = ''
  sifreHata.value = ''
}

async function sifreSifirlaKaydet() {
  if (!sifreModalUye.value) return
  sifreHata.value = ''
  if (yeniGeciciSifre.value.length < 6) {
    sifreHata.value = 'Geçici şifre en az 6 karakter olmalıdır.'
    return
  }
  yukleniyor.value = true
  try {
    await uyeYonetimCagir({
      action: 'reset_password',
      user_id: sifreModalUye.value.id,
      sifre: yeniGeciciSifre.value
    })
    sifreModalUye.value = null
  } catch (e) {
    sifreHata.value = e.message
  } finally {
    yukleniyor.value = false
  }
}
</script>

<template>
  <PageHeader
    eyebrow="Yönetim"
    title="Üyeler & Yetkiler"
    description="Admin, TEKNOFEST Takımı ve salt-okunur Kulüp Üyesi rollerini ve görüntüleme izinlerini yönet."
  >
    <template #actions>
      <button type="button" class="btn-primary" @click="modalAcik = true">+ Üye oluştur</button>
    </template>
  </PageHeader>

  <div class="container-page pb-12 space-y-5">
    <div class="border-b border-slate-200 flex flex-wrap gap-6 text-sm">
      <button
        type="button"
        class="pb-3 font-semibold border-b-2 transition"
        :class="sekme === 'uyeler' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
        @click="sekme = 'uyeler'"
      >
        Üyeler & Roller ({{ clubState.uyeler.length }})
      </button>
      <button
        type="button"
        class="pb-3 font-semibold border-b-2 transition"
        :class="sekme === 'izinler' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-navy'"
        @click="sekme = 'izinler'"
      >
        Kulüp Üyesi Görüntüleme İzinleri
      </button>
    </div>

    <p v-if="sayfaHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3.5 py-2.5">
      {{ sayfaHata }}
    </p>

    <!-- SEKME 1: ÜYELER & ROLLER -->
    <template v-if="sekme === 'uyeler'">
      <div v-if="clubState.uyeler.length" class="card overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 border-b border-slate-200 text-xs font-mono uppercase text-slate-500">
            <tr>
              <th class="px-4 py-3">Ad soyad</th>
              <th class="px-4 py-3">Kullanıcı adı</th>
              <th class="px-4 py-3">Rol</th>
              <th class="px-4 py-3">Ekip</th>
              <th class="px-4 py-3">Durum</th>
              <th class="px-4 py-3 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="u in clubState.uyeler" :key="u.id" :class="!u.aktif ? 'bg-slate-50/70 text-slate-400' : ''">
              <td class="px-4 py-3 font-semibold" :class="u.aktif ? 'text-navy' : 'text-slate-500'">
                {{ u.ad_soyad }}
                <span v-if="u.id === authState.user?.id" class="ml-1 text-[11px] font-normal text-slate-400">(sen)</span>
              </td>
              <td class="px-4 py-3 font-mono text-xs">@{{ u.kullanici_adi }}</td>
              <td class="px-4 py-3">
                <select
                  v-if="u.id !== authState.user?.id"
                  :value="u.rol"
                  class="text-xs font-semibold rounded-full px-2.5 py-1 border cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  :class="rolRozetSinifi(u.rol)"
                  aria-label="Üye rolü"
                  @change="rolSecildi(u, $event.target.value)"
                >
                  <option value="admin">Admin</option>
                  <option value="uye">TEKNOFEST Takımı</option>
                  <option value="kulup_uyesi">Kulüp Üyesi</option>
                </select>
                <span
                  v-else
                  class="px-2.5 py-1 rounded-full text-xs font-semibold border"
                  :class="rolRozetSinifi(u.rol)"
                >
                  {{ rolEtiketi(u.rol) }}
                </span>
              </td>
              <td class="px-4 py-3 text-xs">{{ u.ekip || '—' }}</td>
              <td class="px-4 py-3">
                <span
                  class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                  :class="u.aktif ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'"
                >
                  {{ u.aktif ? 'Aktif' : 'Pasif' }}
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <div class="inline-flex flex-wrap justify-end gap-1.5">
                  <button
                    type="button"
                    class="px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-200 hover:bg-slate-100 transition text-slate-700"
                    @click="sifreSifirlaAc(u)"
                  >
                    Şifre sıfırla
                  </button>
                  <button
                    v-if="u.id !== authState.user?.id"
                    type="button"
                    class="px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-300 hover:bg-slate-100 transition text-navy"
                    @click="durumDegistir(u)"
                  >
                    {{ u.aktif ? 'Pasifleştir' : 'Aktifleştir' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <EmptyState v-else icon="users" title="Kayıtlı üye bulunamadı" description="Sağ üstteki + Üye oluştur düğmesiyle kulüp üyelerine hesap açabilirsin." />
    </template>

    <!-- SEKME 2: KULÜP ÜYESİ GÖRÜNTÜLEME İZİNLERİ -->
    <form v-else class="space-y-6" @submit.prevent="izinleriKaydet">
      <div class="card p-5 sm:p-6 space-y-4">
        <div>
          <h2 class="font-display text-base font-bold text-navy">Bölüm Bazlı Görüntüleme İzinleri</h2>
          <p class="text-xs text-slate-500 mt-0.5">
            <strong>Kulüp Üyesi</strong> rolündeki hesaplar yalnızca işaretlediğin bölümleri <strong>salt-okunur</strong> görebilir; hiçbir şey ekleyemez veya düzenleyemez.
          </p>
        </div>

        <div class="grid gap-3 md:grid-cols-2">
          <label
            v-for="b in bolumListesi"
            :key="b.id"
            class="flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition"
            :class="
              izinForm[b.id]
                ? 'border-blue-300 bg-blue-50/50'
                : 'border-slate-200 bg-white hover:border-slate-300'
            "
          >
            <input
              v-model="izinForm[b.id]"
              type="checkbox"
              class="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <div class="min-w-0">
              <div class="text-sm font-semibold text-navy">{{ b.ad }}</div>
              <div class="text-xs text-slate-500 mt-0.5 leading-relaxed">{{ b.aciklama }}</div>
            </div>
          </label>
        </div>
      </div>

      <div class="grid gap-6 lg:grid-cols-2">
        <!-- Doküman Kategori İzinleri -->
        <div class="card p-5 sm:p-6 space-y-3.5">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h3 class="font-display text-sm font-bold text-navy">Doküman Klasörü İzinleri</h3>
              <p class="text-xs text-slate-500 mt-0.5">
                Kulüp üyeleri yalnızca seçili klasörlerdeki dosya ve dokümanları görebilir.
              </p>
            </div>
            <span
              class="px-2 py-0.5 rounded-full text-[10px] font-semibold"
              :class="izinForm.dokumanlar ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'"
            >
              {{ izinForm.dokumanlar ? 'Bölüm Açık' : 'Bölüm Kapalı' }}
            </span>
          </div>

          <div class="space-y-2" :class="!izinForm.dokumanlar ? 'opacity-55' : ''">
            <label
              v-for="k in dokumanKlasorleri"
              :key="k.slug"
              class="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border cursor-pointer transition"
              :class="
                izinForm.dokuman_kategorileri.includes(k.slug)
                  ? 'border-blue-300 bg-blue-50/50'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              "
            >
              <div class="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  :checked="izinForm.dokuman_kategorileri.includes(k.slug)"
                  class="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  @change="kategoriToggle('dokuman_kategorileri', k.slug)"
                />
                <span class="text-sm font-medium text-navy">{{ k.ad }}</span>
              </div>
              <span class="text-[11px] font-mono text-slate-400">{{ k.slug }}</span>
            </label>
          </div>
        </div>

        <!-- Takvim Etkinlik Türü İzinleri -->
        <div class="card p-5 sm:p-6 space-y-3.5">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h3 class="font-display text-sm font-bold text-navy">Takvim Etkinlik Türü İzinleri</h3>
              <p class="text-xs text-slate-500 mt-0.5">
                Kulüp üyeleri herkese açık etkinliklere ek olarak seçili türlerdeki ekip içi etkinlikleri de görebilir.
              </p>
            </div>
            <span
              class="px-2 py-0.5 rounded-full text-[10px] font-semibold"
              :class="izinForm.takvim ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'"
            >
              {{ izinForm.takvim ? 'Bölüm Açık' : 'Bölüm Kapalı' }}
            </span>
          </div>

          <div class="space-y-2" :class="!izinForm.takvim ? 'opacity-55' : ''">
            <label
              v-for="t in etkinlikTurleri"
              :key="t.slug"
              class="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border cursor-pointer transition"
              :class="
                izinForm.etkinlik_turleri.includes(t.slug)
                  ? 'border-blue-300 bg-blue-50/50'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              "
            >
              <div class="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  :checked="izinForm.etkinlik_turleri.includes(t.slug)"
                  class="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  @change="kategoriToggle('etkinlik_turleri', t.slug)"
                />
                <span class="text-sm font-medium text-navy">{{ t.ad }}</span>
              </div>
              <span class="text-[11px] font-mono text-slate-400">{{ t.slug }}</span>
            </label>
          </div>
        </div>
      </div>

      <p v-if="izinHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3.5 py-2.5">
        {{ izinHata }}
      </p>

      <div class="flex items-center justify-between gap-3">
        <span v-if="izinKaydedildi" class="text-xs font-semibold text-emerald-700">
          Kulüp üyesi görüntüleme izinleri kaydedildi.
        </span>
        <span v-else class="text-xs text-slate-400">
          Değişiklikler anında veritabanı RLS kurallarına yansır.
        </span>
        <button type="submit" class="btn-primary" :disabled="izinKaydediliyor">
          {{ izinKaydediliyor ? 'Kaydediliyor...' : 'İzinleri Kaydet' }}
        </button>
      </div>
    </form>
  </div>

  <!-- Üye oluştur modal -->
  <div
    v-if="modalAcik"
    class="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    @click.self="modalAcik = false"
  >
    <form class="card w-full max-w-md p-6 space-y-4" @submit.prevent="uyeOlustur">
      <div class="flex items-start justify-between">
        <div>
          <h2 class="font-display text-lg font-bold text-navy">Yeni Üye Oluştur</h2>
          <p class="text-xs text-slate-500 mt-0.5">Üye ilk girişinde geçici şifresini değiştirmeye yönlendirilir.</p>
        </div>
        <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="modalAcik = false">
          <DuotoneIcon name="close" class="w-4 h-4" />
        </button>
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Ad soyad</label>
        <input v-model="yeniUye.ad_soyad" class="input mt-1" placeholder="Ad Soyad" required />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="text-xs font-semibold text-slate-600">Kullanıcı adı</label>
          <input v-model="yeniUye.kullanici_adi" class="input mt-1" placeholder="ad.soyad" required />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Rol</label>
          <select v-model="yeniUye.rol" class="input mt-1">
            <option value="uye">TEKNOFEST Takımı</option>
            <option value="kulup_uyesi">Kulüp Üyesi (Salt Okunur)</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="text-xs font-semibold text-slate-600">Ekip</label>
          <select v-model="yeniUye.ekip" class="input mt-1">
            <option>Yazılım</option>
            <option>Mekanik</option>
            <option>Elektronik</option>
            <option>Rapor</option>
            <option>Tasarım</option>
            <option>Yönetim</option>
          </select>
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Geçici şifre (en az 6 kr.)</label>
          <input v-model="yeniUye.sifre" type="text" class="input mt-1" minlength="6" placeholder="Gecici123" required />
        </div>
      </div>

      <p v-if="modalHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
        {{ modalHata }}
      </p>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="btn-ghost" @click="modalAcik = false">İptal</button>
        <button type="submit" class="btn-primary" :disabled="yukleniyor">
          {{ yukleniyor ? 'Oluşturuluyor…' : 'Hesap Oluştur' }}
        </button>
      </div>
    </form>
  </div>

  <!-- Şifre sıfırla modal -->
  <div
    v-if="sifreModalUye"
    class="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    @click.self="sifreModalUye = null"
  >
    <form class="card w-full max-w-sm p-6 space-y-4" @submit.prevent="sifreSifirlaKaydet">
      <div class="flex items-start justify-between">
        <div>
          <h2 class="font-display text-lg font-bold text-navy">Şifre Sıfırla</h2>
          <p class="text-xs text-slate-500 mt-0.5">
            <strong>@{{ sifreModalUye.kullanici_adi }}</strong> için yeni geçici şifre belirle.
          </p>
        </div>
        <button type="button" class="p-1.5 rounded hover:bg-slate-100 text-slate-400" aria-label="Kapat" @click="sifreModalUye = null">
          <DuotoneIcon name="close" class="w-4 h-4" />
        </button>
      </div>

      <div>
        <label class="text-xs font-semibold text-slate-600">Yeni geçici şifre</label>
        <input v-model="yeniGeciciSifre" type="text" class="input mt-1" minlength="6" placeholder="YeniSifre123" required />
      </div>

      <p v-if="sifreHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
        {{ sifreHata }}
      </p>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="btn-ghost" @click="sifreModalUye = null">İptal</button>
        <button type="submit" class="btn-primary" :disabled="yukleniyor">
          {{ yukleniyor ? 'Kaydediliyor…' : 'Şifreyi Sıfırla' }}
        </button>
      </div>
    </form>
  </div>
</template>
