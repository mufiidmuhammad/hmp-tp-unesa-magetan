// Supabase Edge Function: invite-admin
// Hanya dapat dipanggil oleh Super Admin aktif untuk mengundang admin baru.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

const ALLOWED_ROLES = new Set([
  'super_admin',
  'admin_sekretaris',
  'admin_media',
  'admin_program',
  'admin_aspirasi',
]);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Metode tidak diizinkan.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return jsonResponse({ error: 'Konfigurasi server belum lengkap.' }, 500);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Token otorisasi diperlukan.' }, 401);
  }

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userErr } = await callerClient.auth.getUser();
  if (userErr || !userData.user) {
    return jsonResponse({ error: 'Sesi pengguna tidak valid.' }, 401);
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey);

  // Verifikasi peran pemanggil dari tabel admin_users, bukan metadata JWT
  const { data: callerAdmin, error: roleErr } = await serviceClient
    .from('admin_users')
    .select('role_code, is_active')
    .eq('user_id', userData.user.id)
    .single();

  if (roleErr || !callerAdmin?.is_active || callerAdmin.role_code !== 'super_admin') {
    return jsonResponse({ error: 'Hanya Super Admin aktif yang dapat mengundang admin baru.' }, 403);
  }

  let payload: { email?: string; full_name?: string; role_code?: string; activate_immediately?: boolean };
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: 'Format JSON tidak valid.' }, 400);
  }

  const email = (payload.email ?? '').trim().toLowerCase();
  const fullName = (payload.full_name ?? '').trim();
  const roleCode = (payload.role_code ?? '').trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ error: 'Alamat email tidak valid.' }, 400);
  }
  if (!fullName || fullName.length < 2) {
    return jsonResponse({ error: 'Nama lengkap wajib diisi.' }, 400);
  }
  if (!ALLOWED_ROLES.has(roleCode)) {
    return jsonResponse({ error: 'Peran admin tidak dikenali.' }, 400);
  }

  const { data: invited, error: inviteErr } = await serviceClient.auth.admin.inviteUserByEmail(email);
  if (inviteErr || !invited.user) {
    return jsonResponse({ error: inviteErr?.message ?? 'Gagal mengirim undangan email.' }, 400);
  }

  const { error: insertErr } = await serviceClient.from('admin_users').upsert({
    user_id: invited.user.id,
    email,
    full_name: fullName,
    role_code: roleCode,
    is_active: Boolean(payload.activate_immediately),
    mfa_required: roleCode === 'super_admin',
    invited_by: userData.user.id,
  });

  if (insertErr) {
    return jsonResponse({ error: insertErr.message }, 500);
  }

  return jsonResponse({
    status: 'invited',
    user_id: invited.user.id,
    email,
    role_code: roleCode,
  });
});
