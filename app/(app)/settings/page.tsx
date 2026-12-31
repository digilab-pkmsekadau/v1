﻿'use client';

import { Settings, Users, Stethoscope, Save, Loader2, Shield, Tag, Trash2, AlertTriangle, Download, DatabaseBackup, Upload, FileText } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { useConfirm } from '@/components/ui/ConfirmDialog';
import LoadError from '@/components/ui/LoadError';
import { useResource } from '@/hooks/useResource';
import type { LabConfig } from '@/hooks/useResource';


function SaveButton({ keyName, label, value, saving, onSave }: { keyName: string; label: string; value: string; saving: string | null; onSave: (key: string, value: string, label: string) => void }) {
  return (
    <button
      onClick={() => onSave(keyName, value, label)}
      disabled={!!saving}
      className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-black uppercase text-slate-900 border-2 border-black dark:border-white bg-orange-500 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 transition-all"
      
    >
      {saving === keyName ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
      Simpan {label.toLowerCase()}
    </button>
  );
}

function TagPills({ text, color }: { text: string; color: string }) {
  const items = text.split(',').map(s => s.trim()).filter(Boolean);
  if (items.length === 0) return <span className="text-xs text-slate-400 dark:text-slate-500 italic">Belum ada data</span>;
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {items.map((item, i) => (
        <span key={i} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${color}`}>
          <Tag size={10} />
          {item}
        </span>
      ))}
    </div>
  );
}

export default function SettingsPage() {
  const config = useResource<LabConfig>('/api/config');
  if (config.error) return <LoadError subject="pengaturan" retry={config.retry} />;
  if (!config.data) return <p className="p-6" role="status">Memuat pengaturan…</p>;
  return <SettingsForm initial={config.data} />;
}

function SettingsForm({ initial }: { initial: LabConfig }) {
  const [dokterList, setDokterList] = useState(initial.dokters.join(', '));
  const [petugasList, setPetugasList] = useState(initial.petugas.join(', '));
  const [saving, setSaving] = useState<string | null>(null);
  const [backingUp, setBackingUp] = useState(false);
  const [deleteYear, setDeleteYear] = useState('');
  const [logoUrl, setLogoUrl] = useState(initial.logo_url || '');
  const [doctorSignature, setDoctorSignature] = useState(initial.doctor_signature || '');
  const [techSignature, setTechSignature] = useState(initial.tech_signature || '');
  const [printTemplate, setPrintTemplate] = useState(initial.print_template || '');
  const [restoring, setRestoring] = useState(false);
  const [restorePreview, setRestorePreview] = useState<{ patients: { baru: number; ada: number }; examinations: { baru: number; ada: number } } | null>(null);
  const restoreFileRef = useRef<File | null>(null);
  const confirm = useConfirm();

  const handleSave = async (key: string, value: string, label: string) => {
    const letterhead = { logo_url: logoUrl, doctor_signature: doctorSignature, tech_signature: techSignature, print_template: printTemplate };
    if (key === 'letterhead' && logoUrl.trim() && (!URL.canParse(logoUrl.trim()) || !/^https?:\/\//i.test(logoUrl.trim()))) {
      toast.error('Masukkan URL logo HTTP atau HTTPS yang valid.');
      document.getElementById('logo-url')?.focus();
      return;
    }
    if (!value.trim() && key !== 'letterhead') {
      toast.error(`${label} tidak boleh kosong`); return; 
    }
    setSaving(key);
    try {
      const res = await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(key === 'letterhead' ? { letterhead } : { key, value: value.trim() }),
      });
      if (!res.ok) throw new Error();
      toast.success(`${label} berhasil disimpan`);
    } catch {
      toast.error(`Gagal menyimpan ${label}`);
    } finally {
      setSaving(null);
    }
  };

  const handleDeleteYear = async () => {
    if (!deleteYear) {
      toast.error('Pilih tahun terlebih dahulu');
      return;
    }
    const ok = await confirm({
      title: `Hapus Data ${deleteYear}?`,
      message: `PERINGATAN! Anda akan menghapus SEMUA data pemeriksaan di tahun ${deleteYear}. Data yang dihapus tidak dapat dikembalikan.`,
      confirmLabel: 'Ya, Hapus Data',
      variant: 'danger',
      icon: 'trash',
      verificationText: `HAPUS-${deleteYear}`,
    });
    if (!ok) return;

    setSaving('delete_year');
    try {
      const res = await fetch('/api/examinations/yearly', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: deleteYear }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`Berhasil menghapus seluruh data tahun ${deleteYear}`);
      setDeleteYear('');
    } catch {
      toast.error(`Gagal menghapus data tahun ${deleteYear}`);
    } finally {
      setSaving(null);
    }
  };

  const handleBackup = async () => {
    setBackingUp(true);
    try {
      const res = await fetch('/api/backup');
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Gagal membuat backup');
      }
      // Unduh file
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_digilab_${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Cadangan berhasil diunduh');
    } catch (e) {
      toast.error(String(e));
    } finally {
      setBackingUp(false);
    }
  };

  const handleRestoreFile = async (file: File) => {
    setRestoring(true);
    setRestorePreview(null);
    try {
      const json = JSON.parse(await file.text());
      const payload = json.data ? json : { data: json };
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, dry_run: true }),
      });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error || 'File tidak valid');
      restoreFileRef.current = file;
      setRestorePreview(out);
      toast.info(`Simulasi: ${out.patients.baru} pasien baru, ${out.examinations.baru} pemeriksaan baru`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal membaca file');
    } finally {
      setRestoring(false);
    }
  };

  const handleRestoreExec = async () => {
    const file = restoreFileRef.current;
    if (!file) return;
    const ok = await confirm({
      title: 'Pulihkan data dari cadangan?',
      message: `Menulis ${restorePreview?.patients.baru ?? 0} pasien + ${restorePreview?.examinations.baru ?? 0} pemeriksaan baru (data lama ber-id sama DITIMPA). Ketik RESTORE untuk lanjut.`,
      confirmLabel: 'Ya, pulihkan',
      variant: 'danger',
      icon: 'warning',
      verificationText: 'RESTORE',
    });
    if (!ok) return;
    setRestoring(true);
    try {
      const json = JSON.parse(await file.text());
      const payload = json.data ? json : { data: json };
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, dry_run: false }),
      });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error || 'Pemulihan gagal');
      toast.success(`Pemulihan selesai. ${out.restoredPatients} pasien, ${out.restoredExams} pemeriksaan`);
      setRestorePreview(null);
      restoreFileRef.current = null;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Pemulihan gagal');
    } finally {
      setRestoring(false);
    }
  };
  return (
    <div className="px-4 py-5 animate-slide-up">
      <div className="flex items-center gap-3 mb-6">
        <div className="brutal-icon-lg bg-teal-700 border-black dark:border-white"
          >
          <Settings size={19} className="text-white relative z-10" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-black dark:text-white tracking-tight uppercase">Pengaturan</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 font-bold">Konfigurasi aplikasi</p>
        </div>
      </div>



      {/* Daftar dokter */}
      <div className="brutal-card p-5 mb-4">
        <div className="flex flex-wrap gap-2 items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="brutal-icon-sm bg-indigo-400 border-black dark:border-white"
              
            >
              <Stethoscope size={15} className="text-blue-600 dark:text-blue-400" />
            </div>
            <h2 className="text-sm font-black text-black dark:text-white uppercase">Daftar Dokter</h2>
          </div>
          <SaveButton keyName="LIST_DOKTER" label="Daftar Dokter" value={dokterList} saving={saving} onSave={handleSave} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="dokter-list" className="text-sm font-bold">Nama dokter, pisahkan dengan koma</label>
          <textarea id="dokter-list"
            value={dokterList}
            onChange={e => setDokterList(e.target.value)}
            rows={4}
            placeholder="dr. Nama Dokter 1, dr. Nama Dokter 2"
            className="brutal-input resize-none"
          />
        </div>
        <TagPills text={dokterList} color="bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-100 dark:border-blue-900/40" />
      </div>

      {/* Daftar petugas */}
      <div className="brutal-card p-5 mb-6">
        <div className="flex flex-wrap gap-2 items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="brutal-icon-sm bg-indigo-400 border-black dark:border-white"
              
            >
              <Users size={15} className="text-purple-600 dark:text-purple-400" />
            </div>
            <h2 className="text-sm font-black text-black dark:text-white uppercase">Daftar Petugas</h2>
          </div>
          <SaveButton keyName="LIST_PETUGAS" label="Daftar Petugas" value={petugasList} saving={saving} onSave={handleSave} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="petugas-list" className="text-sm font-bold">Nama petugas, pisahkan dengan koma</label>
          <textarea id="petugas-list"
            value={petugasList}
            onChange={e => setPetugasList(e.target.value)}
            rows={3}
            placeholder="Nama Petugas 1, Nama Petugas 2"
            className="brutal-input resize-none"
          />
        </div>
        <TagPills text={petugasList} color="bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 border border-purple-100 dark:border-purple-900/40" />
      </div>

      {/* Audit log */}
      <div className="brutal-card p-5 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="brutal-icon-sm bg-indigo-400 border-black dark:border-white"
              
            >
              <Shield size={15} className="text-purple-600 dark:text-purple-400" />
            </div>
            <div>
            <h2 className="text-sm font-black uppercase">Log aktivitas</h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">Riwayat perubahan data sistem</p>
            </div>
          </div>
          <a
            href="/settings/audit"
            className="inline-flex items-center px-4 rounded-xl text-sm font-bold text-white bg-teal-700 border-2 border-black dark:border-white"
            
          >
          Lihat log
          </a>
        </div>
      </div>
      {/* Backup database */}
      <div className="brutal-card p-5 mb-4">
        <div className="flex flex-col gap-3 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between">
          <div className="flex items-center gap-3">
            <div className="brutal-icon-sm bg-indigo-400 border-black dark:border-white"
              
            >
              <DatabaseBackup size={16} className="text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase">Cadangan data</h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                Unduh seluruh data pasien &amp; pemeriksaan (.JSON)
              </p>
            </div>
          </div>
          <button
            onClick={handleBackup}
            disabled={backingUp}
            className="brutal-btn brutal-btn-primary"
            
          >
            {backingUp ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {backingUp ? 'Memproses…' : 'Unduh cadangan'}
          </button>
        </div>

        {/* Info cards */}
        <div className="grid grid-cols-1 gap-2 mt-4 min-[420px]:grid-cols-3">
          {[
            { label: 'Semua Pasien', desc: 'Data identitas & NIK' },
            { label: 'Semua Pemeriksaan', desc: 'Semua hasil lab' },
            { label: 'Konfigurasi', desc: 'Daftar Dokter & Petugas' },
          ].map(item => (
            <div key={item.label}
              className="p-3 rounded-xl text-center border-2 border-emerald-600 dark:border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40"
            >
              <div className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400">{item.label}</div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">{item.desc}</div>
            </div>
          ))}
        </div>

        {/* Restore — admin only, diawali simulasi */}
        <div className="mt-4 p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">
            Pulihkan dari berkas cadangan (.json)
          </div>
          <div className="flex flex-col gap-2 min-[480px]:flex-row min-[480px]:items-center">
            <label className="cursor-pointer flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase border-2 border-black dark:border-white bg-white dark:bg-zinc-800 hover:translate-x-[1px] hover:translate-y-[1px] transition-all">
              <Upload size={14} />
              {restoring ? 'Memproses…' : 'Pilih berkas untuk simulasi'}
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                disabled={restoring}
                onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) handleRestoreFile(f); }}
              />
            </label>
            {restorePreview && (
              <button
                onClick={handleRestoreExec}
                disabled={restoring}
                className="brutal-btn bg-red-800 text-white"
              >
                Pulihkan data ({restorePreview.patients.baru} pasien baru)
              </button>
            )}
          </div>
          {restorePreview && (
            <p className="text-[11px] text-slate-500 mt-2 font-semibold">
              Simulasi: {restorePreview.patients.baru} pasien baru + {restorePreview.examinations.baru} pemeriksaan baru.
              {' '}Data ber-id sama DITIMPA. Ketik RESTORE untuk konfirmasi.
            </p>
          )}
        </div>
      </div>

      {/* Manajemen data tahunan */}
      <div className="brutal-card p-5 mt-6 mb-6 relative border-2 border-red-600 dark:border-red-500 bg-red-50 dark:bg-red-950/20">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-2xl flex items-center justify-center bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800">
              <AlertTriangle size={16} className="text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-red-700 dark:text-red-400">Manajemen Data</h2>
              <p className="text-xs text-red-800 dark:text-red-200">Hapus seluruh pemeriksaan pada tahun yang dipilih.</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-end gap-3 p-4 rounded-xl border border-red-100 dark:border-red-900/40 bg-white/50 dark:bg-slate-900/50">
            <div className="flex-1 w-full relative">
          <label htmlFor="tahun-hapus" className="mb-2 block text-sm font-bold">Tahun yang dihapus</label>
          <select id="tahun-hapus"
                value={deleteYear}
                onChange={e => setDeleteYear(e.target.value)}
              className="brutal-input"
              >
                <option value="" disabled>-- Pilih Tahun --</option>
              {Array.from({ length: new Date().getFullYear() - 1998 }, (_, i) => String(new Date().getFullYear() + 1 - i)).map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <button
              onClick={handleDeleteYear}
            disabled={!!saving}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-[11px] rounded-xl text-sm font-black uppercase text-white border-2 border-black dark:border-white bg-rose-500 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 transition-all whitespace-nowrap"
              
            >
              {saving === 'delete_year' ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
              Hapus Data
            </button>
          </div>
        </div>
      </div>

      {/* Kustomisasi kop surat */}
      <div className="brutal-card p-5 mt-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="brutal-icon-sm bg-indigo-400 border-black dark:border-white"
            
          >
            <FileText size={16} className="text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <h2 className="text-sm font-black text-black dark:text-white uppercase">Kustomisasi Kop Surat</h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">Konfigurasi tampilan cetak hasil lab</p>
          </div>
        </div>

        {/* Logo Puskesmas */}
        <div className="mb-4 p-4 rounded-xl border-2 border-black dark:border-white bg-white dark:bg-zinc-900">
          <label htmlFor="logo-url" className="mb-2 block text-sm font-bold">URL logo puskesmas</label>
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800">
              {logoUrl ? (
                <img src={logoUrl} alt="Logo Puskesmas" className="w-full h-full object-cover" />
              ) : (
                <div className="flex items-center justify-center w-full h-full text-slate-400 text-xs">Belum ada</div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <input id="logo-url" type="url"
                value={logoUrl}
                onChange={e => setLogoUrl(e.target.value)}
                placeholder="URL gambar logo (http/https)"
                className="brutal-input mb-2"
              />
              {logoUrl && <button className="text-sm underline" onClick={() => setLogoUrl('')}>Kosongkan URL</button>}
            </div>
          </div>
        </div>

        {/* Tanda Tangan Dokter */}
        <div className="mb-4">
          <label htmlFor="ttd-dokter" className="mb-2 block text-sm font-bold">Nama dokter dan nomor SIP jika dokter pemeriksaan kosong</label>
          <input id="ttd-dokter" type="text"
            value={doctorSignature}
            onChange={e => setDoctorSignature(e.target.value)}
            placeholder="Nama Dokter / Nomor SIP"
            className="brutal-input"
          />
        </div>

        {/* Tanda Tangan Petugas */}
        <div className="mb-4">
          <label htmlFor="ttd-petugas" className="mb-2 block text-sm font-bold">Nama petugas jika petugas pemeriksaan kosong</label>
          <input id="ttd-petugas" type="text"
            value={techSignature}
            onChange={e => setTechSignature(e.target.value)}
            placeholder="Nama Petugas"
            className="brutal-input"
          />
        </div>

        {/* Template Cetak */}
        <div>
          <label htmlFor="kop" className="mb-2 block text-sm font-bold">Teks kop surat</label>
          <textarea id="kop"
            value={printTemplate}
            onChange={e => setPrintTemplate(e.target.value)}
            rows={3}
            placeholder="Header khusus untuk cetak (opsional)"
            className="brutal-input resize-none"
          />
          <button onClick={() => handleSave('letterhead', '', 'Kop surat')} disabled={!!saving}
            className="brutal-btn brutal-btn-action mt-3">
            <Save size={16} /> {saving === 'letterhead' ? 'Menyimpan…' : 'Simpan kop dan penanda tangan'}
          </button>
        </div>
      </div>
    </div>
  );
}

