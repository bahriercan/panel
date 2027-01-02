// Supabase Edge Function: manage-member
// Admin panelinden davetle yeni üye oluşturma, şifre sıfırlama, rol değiştirme ve pasifleştirme.
// Dashboard -> Edge Functions -> Deploy a new function -> Via Editor ile `manage-member` adıyla yayınlanır.

import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

const INTERNAL_DOMAIN = 'uye.gautech.local'

function getPublishableKey(): string {
  const dict = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')
  if (dict) {
    try {
      const parsed = JSON.parse(dict)
      if (parsed.default) return parsed.default
      const first = Object.values(parsed)[0]
      if (typeof first === 'string') return first
    } catch {
      // fallback below
    }
  }
  return Deno.env.get('SUPABASE_ANON_KEY') ?? ''
}

function getSecretKey(): string {
  const dict = Deno.env.get('SUPABASE_SECRET_KEYS')
  if (dict) {
    try {
      const parsed = JSON.parse(dict)
      if (parsed.default) return parsed.default
      const first = Object.values(parsed)[0]
      if (typeof first === 'string') return first
    } catch {
      // fallback below
    }
  }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim()
    if (!jwt) {
      return jsonResponse({ error: 'Oturum jetonu bulunamadı.' }, 401)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseUser = createClient(supabaseUrl, getPublishableKey())
    const supabaseAdmin = createClient(supabaseUrl, getSecretKey(), {
      auth: { autoRefreshToken: false, persistSession: false }
    })

    // 1. İsteği yapan kullanıcının kimliğini ve Admin yetkisini doğrula
    const { data: userRes, error: authErr } = await supabaseUser.auth.getUser(jwt)
    if (authErr || !userRes?.user) {
      return jsonResponse({ error: 'Geçersiz oturum.' }, 401)
    }

    const { data: callerProfile, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('id, rol, aktif')
      .eq('id', userRes.user.id)
      .single()

    if (profErr || !callerProfile?.aktif || callerProfile.rol !== 'admin') {
      return jsonResponse({ error: 'Bu işlem için Admin yetkisi gerekiyor.' }, 403)
    }

    const body = await req.json()
    const action = body?.action

    // 2. Yeni Üye Oluşturma
    if (action === 'create') {
      const kullaniciAdi = String(body.kullanici_adi || '')
        .trim()
        .toLowerCase()
      const adSoyad = String(body.ad_soyad || '').trim()
      const sifre = String(body.sifre || '')
      const ekip = String(body.ekip || 'Yazılım').trim()
      const rol = body.rol === undefined ? 'uye' : body.rol
      if (rol !== 'admin' && rol !== 'uye' && rol !== 'kulup_uyesi') {
        return jsonResponse({ error: 'Geçersiz rol.' }, 400)
      }

      if (!/^[a-z0-9._-]{2,32}$/.test(kullaniciAdi)) {
        return jsonResponse({ error: 'Kullanıcı adı 2-32 karakter (küçük harf, rakam, nokta, alt çizgi veya tire) olmalıdır.' }, 400)
      }
      if (!adSoyad || sifre.length < 6) {
        return jsonResponse({ error: 'Ad soyad ve en az 6 karakterli geçici şifre zorunludur.' }, 400)
      }

      const email = `${kullaniciAdi}@${INTERNAL_DOMAIN}`
      const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: sifre,
        email_confirm: true,
        app_metadata: { rol },
        user_metadata: { ad_soyad: adSoyad, ekip, must_change_password: true }
      })

      if (createErr) {
        return jsonResponse({ error: createErr.message }, 400)
      }
      if (!created.user) {
        return jsonResponse({ error: 'Kullanıcı oluşturuldu ancak kullanıcı bilgisi dönmedi.' }, 500)
      }

      // Trigger oluşturmuş olsa bile alanları garantiye al
      const { error: profileErr } = await supabaseAdmin.from('profiles').upsert({
        id: created.user.id,
        kullanici_adi: kullaniciAdi,
        ad_soyad: adSoyad,
        ekip,
        rol,
        aktif: true,
        must_change_password: true
      })
      if (profileErr) {
        const { error: cleanupErr } = await supabaseAdmin.auth.admin.deleteUser(created.user.id)
        if (cleanupErr) {
          return jsonResponse({
            error: `Profil oluşturulamadı (${profileErr.message}); yeni hesap temizlenemedi (${cleanupErr.message}).`
          }, 500)
        }
        return jsonResponse({ error: `Profil oluşturulamadı: ${profileErr.message}` }, 500)
      }

      return jsonResponse({ ok: true, id: created.user.id })
    }

    // 3. Şifre Sıfırlama (Admin geçici şifre verir, üye ilk girişte değiştirir)
    if (action === 'reset_password') {
      const userId = String(body.user_id || '')
      const yeniSifre = String(body.sifre || '')
      if (!userId || yeniSifre.length < 6) {
        return jsonResponse({ error: 'Kullanıcı ve en az 6 karakterli yeni şifre gerekli.' }, 400)
      }

      const { error: updErr } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        password: yeniSifre
      })
      if (updErr) return jsonResponse({ error: updErr.message }, 400)

      const { error: profileErr } = await supabaseAdmin
        .from('profiles')
        .update({ must_change_password: true })
        .eq('id', userId)
      if (profileErr) return jsonResponse({ error: profileErr.message }, 500)

      return jsonResponse({ ok: true })
    }

    // 4. Üye Aktif / Pasif Durumu Değiştirme
    if (action === 'set_active') {
      const userId = String(body.user_id || '')
      const aktif = body.aktif
      if (!userId) return jsonResponse({ error: 'Kullanıcı ID gerekli.' }, 400)
      if (typeof aktif !== 'boolean') {
        return jsonResponse({ error: 'Aktif durumu true veya false olmalıdır.' }, 400)
      }
      if (userId === callerProfile.id && !aktif) {
        return jsonResponse({ error: 'Kendi hesabınızı pasifleştiremezsiniz.' }, 400)
      }

      const { error: banErr } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        ban_duration: aktif ? 'none' : '876000h'
      })
      if (banErr) return jsonResponse({ error: banErr.message }, 400)

      const { error: dbErr } = await supabaseAdmin
        .from('profiles')
        .update({ aktif })
        .eq('id', userId)
      if (dbErr) return jsonResponse({ error: dbErr.message }, 400)

      return jsonResponse({ ok: true })
    }

    // 5. Rol Güncelleme
    if (action === 'set_role') {
      const userId = String(body.user_id || '')
      const rol = body.rol
      if (!userId) return jsonResponse({ error: 'Kullanıcı ID gerekli.' }, 400)
      if (rol !== 'admin' && rol !== 'uye' && rol !== 'kulup_uyesi') {
        return jsonResponse({ error: 'Geçersiz rol.' }, 400)
      }
      if (userId === callerProfile.id && rol !== 'admin') {
        return jsonResponse({ error: 'Kendi Admin yetkinizi kaldıramazsınız.' }, 400)
      }

      const { error: authUpdateErr } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        app_metadata: { rol }
      })
      if (authUpdateErr) return jsonResponse({ error: authUpdateErr.message }, 400)

      const { error: dbErr } = await supabaseAdmin
        .from('profiles')
        .update({ rol })
        .eq('id', userId)
      if (dbErr) return jsonResponse({ error: dbErr.message }, 500)

      return jsonResponse({ ok: true })
    }

    return jsonResponse({ error: 'Bilinmeyen işlem.' }, 400)
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Sunucu hatası.' }, 500)
  }
})
