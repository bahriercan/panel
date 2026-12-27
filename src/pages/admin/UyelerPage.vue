<script setup>
import { ref, reactive } from 'vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'
import { uyeler as baslangicUyeler } from '../../data/ornek.js'

const uyeListesi = ref(baslangicUyeler.map((u) => ({ ...u })))

const modalAcik = ref(false)
const yeniUye = reactive({ ad_soyad: '', kullanici_adi: '', ekip: 'Yazılım', rol: 'uye', sifre: '' })

function durumDegistir(id) {
  const u = uyeListesi.value.find((x) => x.id === id)
  if (u) u.aktif = !u.aktif
}

function uyeOlustur() {
  if (!yeniUye.ad_soyad.trim() || !yeniUye.kullanici_adi.trim()) return
  uyeListesi.value.push({
    id: 'u-' + Date.now(),
    ad_soyad: yeniUye.ad_soyad.trim(),
    kullanici_adi: yeniUye.kullanici_adi.trim(),
    ekip: yeniUye.ekip,
    rol: yeniUye.rol,
    aktif: true
  })
  yeniUye.ad_soyad = ''
  yeniUye.kullanici_adi = ''
  yeniUye.sifre = ''
  modalAcik.value = false
}
</script>

<template>
  <PageHeader eyebrow="Yönetim" title="Üyeler" description="Davetle üye oluştur, şifre sıfırla ve pasifleştir. (Önizleme)">
    <template #actions>
      <button type="button" class="btn-primary" @click="modalAcik = true">+ Üye oluştur</button>
    </template>
  </PageHeader>

  <div class="container-page pb-12">
    <div v-if="uyeListesi.length" class="card overflow-x-auto">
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
          <tr v-for="u in uyeListesi" :key="u.id" :class="!u.aktif ? 'bg-slate-50/70 text-slate-400' : ''">
            <td class="px-4 py-3 font-semibold" :class="u.aktif ? 'text-navy' : 'text-slate-500'">{{ u.ad_soyad }}</td>
            <td class="px-4 py-3 font-mono text-xs">@{{ u.kullanici_adi }}</td>
            <td class="px-4 py-3">
              <span
                class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                :class="u.rol === 'admin' ? 'bg-violet-50 text-violet-700' : 'bg-slate-100 text-slate-600'"
              >
                {{ u.rol === 'admin' ? 'Admin' : 'Üye' }}
              </span>
            </td>
            <td class="px-4 py-3 text-xs">{{ u.ekip }}</td>
            <td class="px-4 py-3">
              <span
                class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                :class="u.aktif ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'"
              >
                {{ u.aktif ? 'Aktif' : 'Pasif' }}
              </span>
            </td>
            <td class="px-4 py-3 text-right">
              <button
                type="button"
                class="px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-300 hover:bg-slate-100 transition text-navy"
                @click="durumDegistir(u.id)"
              >
                {{ u.aktif ? 'Pasifleştir' : 'Aktifleştir' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <EmptyState v-else icon="👥" title="Üye yok" description="Üye yönetimi Supabase bağlantısıyla birlikte 3. adımda gelecek." />
  </div>

  <!-- Üye oluştur modal -->
  <div
    v-if="modalAcik"
    class="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 backdrop-blur-sm p-4"
    @click.self="modalAcik = false"
    @keydown.esc="modalAcik = false"
  >
    <form class="card w-full max-w-md p-6 space-y-4" @submit.prevent="uyeOlustur">
      <div class="flex items-start justify-between">
        <div>
          <h2 class="font-display text-lg font-bold text-navy">Yeni Üye Oluştur</h2>
          <p class="text-xs text-slate-500 mt-0.5">Önizleme: yalnızca bu oturumda listeye eklenir.</p>
        </div>
        <button type="button" class="p-1 rounded hover:bg-slate-100 text-slate-400" @click="modalAcik = false">✕</button>
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Ad soyad</label>
        <input v-model="yeniUye.ad_soyad" class="input mt-1" required />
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
          </select>
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Geçici şifre</label>
          <input v-model="yeniUye.sifre" type="password" class="input mt-1" placeholder="••••••" />
        </div>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="btn-ghost" @click="modalAcik = false">İptal</button>
        <button type="submit" class="btn-primary">Oluştur</button>
      </div>
    </form>
  </div>
</template>
