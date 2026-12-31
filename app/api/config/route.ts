import { NextResponse } from 'next/server';

import { requireAdmin, requireAuth } from '@/lib/require-auth';
import { createServerClient } from '@/lib/supabase-service';

export const dynamic = 'force-dynamic';

const READABLE_CONFIG_KEYS = [
  'LIST_DOKTER',
  'LIST_PETUGAS',
  'logo_url',
  'doctor_signature',
  'tech_signature',
  'print_template',
] as const;
const WRITABLE_CONFIG_KEYS = [
  'LIST_DOKTER',
  'LIST_PETUGAS',
  'logo_url',
  'doctor_signature',
  'tech_signature',
  'print_template',
] as const;
const OPTIONAL_CONFIG_KEYS = new Set<string>([
  'logo_url',
  'doctor_signature',
  'tech_signature',
  'print_template',
]);

export async function GET() {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const db = createServerClient();

    const { data, error } = await db
      .from('config')
      .select('key, value')
      .in('key', [...READABLE_CONFIG_KEYS]);

    if (error) {
      console.error('DB error:', error);
      return NextResponse.json({ error: 'Terjadi kesalahan pada server' }, { status: 500 });
    }

    const dokterRow = data?.find(r => r.key === 'LIST_DOKTER');
    const petugasRow = data?.find(r => r.key === 'LIST_PETUGAS');

    const dokters = dokterRow?.value
      ? dokterRow.value.split(',').map((s: string) => s.trim()).filter(Boolean)
      : [];
    const petugas = petugasRow?.value
      ? petugasRow.value.split(',').map((s: string) => s.trim()).filter(Boolean)
      : [];

    const valueOf = (key: string) => data?.find(r => r.key === key)?.value ?? '';

    return NextResponse.json({
      dokters,
      petugas,
      logo_url: valueOf('logo_url'),
      doctor_signature: valueOf('doctor_signature'),
      tech_signature: valueOf('tech_signature'),
      print_template: valueOf('print_template'),
    });
  } catch (err) {
    console.error('config GET error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;

    const db = createServerClient();
    const body = await request.json();
    // Save all four letterhead fields in a single database statement.
    const entries = body.letterhead
      ? [...OPTIONAL_CONFIG_KEYS].map(key => ({ key, value: body.letterhead[key] }))
      : [{ key: body.key, value: body.value }];
    const updated_at = new Date().toISOString();
    const rows: { key: string; value: string; updated_at: string }[] = [];
    for (const entry of entries) {
      const { key } = entry;
      if (!WRITABLE_CONFIG_KEYS.includes(key) || typeof entry.value !== 'string' || entry.value.length > 20000) {
        return NextResponse.json({ error: 'Konfigurasi tidak valid' }, { status: 400 });
      }
      const value = entry.value.trim();
      if (key === 'logo_url' && value && (!URL.canParse(value) || !/^https?:\/\//i.test(value))) {
        return NextResponse.json({ error: 'URL logo harus menggunakan HTTP atau HTTPS' }, { status: 400 });
      }
      if (!value && !OPTIONAL_CONFIG_KEYS.has(key)) {
        return NextResponse.json({ error: 'value diperlukan' }, { status: 400 });
      }
      rows.push({ key, value, updated_at });
    }
    const { error } = await db.from('config').upsert(rows, { onConflict: 'key' });

    if (error) {
      console.error('DB error:', error);
      return NextResponse.json({ error: 'Terjadi kesalahan pada server' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('config PUT error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
