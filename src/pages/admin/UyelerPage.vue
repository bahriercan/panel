<script setup>
import { ref, reactive } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import DuotoneIcon from '../../components/DuotoneIcon.vue'
import { useClub } from '../../stores/club.js'
import { useAuth } from '../../stores/auth.js'

const { state: clubState, uyeYonetimCagir } = useClub()
const { state: authState } = useAuth()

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

async function rolDegistir(u) {
  sayfaHata.value = ''
  try {
    await uyeYonetimCagir({
      action: 'set_role',
      user_id: u.id,
      rol: u.rol === 'admin' ? 'uye' : 'admin'
    })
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
    title="Üyeler"
    description="Davet modeliyle kullanıcı adı + geçici şifre tanımla, şifre sıfırla veya hesap pasifleştir."
  >
    <template #actions>
      <button type="button" class="btn-primary" @click="modalAcik = true">+ Üye oluştur</button>
    </template>
  </PageHeader>

  <div class="container-page pb-12 space-y-4">
    <p v-if="sayfaHata" class="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3.5 py-2.5">
      {{ sayfaHata }}
    </p>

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
              <span
                class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                :class="u.rol === 'admin' ? 'bg-violet-50 text-violet-700' : 'bg-slate-100 text-slate-600'"
              >
                {{ u.rol === 'admin' ? 'Admin' : 'Üye' }}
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
                  class="px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-200 hover:bg-slate-100 transition text-slate-700"
                  @click="rolDegistir(u)"
                >
                  {{ u.rol === 'admin' ? 'Üye yap' : 'Admin yap' }}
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
            <option value="uye">Üye</option>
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
