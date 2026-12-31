'use client';

import {
  RefreshCw, Activity, FileSpreadsheet, ClipboardList, CalendarDays,
  ChevronDown, BarChart2, CheckCircle2
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import HistoryTable from '@/components/dashboard/HistoryTable';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import LoadError from '@/components/ui/LoadError';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useResource } from '@/hooks/useResource';
import { exportMonthlyToExcel } from '@/lib/export';
import { getTodayWIB } from '@/lib/utils';
import type { HistoryRow } from '@/types';

interface MonthlyPreview {
  total: number;
  month: string;
  startDate: string;
  endDate: string;
  paramCounts: Record<string, number>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any>[];
}

// Rentang tanggal (awal..akhir) untuk sebuah bulan "YYYY-MM".
function monthRange(ym: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) return null;
  const [year, month] = ym.split('-').map(Number);
  const day = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { start: ym + '-01', end: ym + '-' + day };
}

export default function RiwayatPage() {
  const today = getTodayWIB();
  const [filterMonth, setFilterMonth] = useState(today.slice(0, 7));
  const range = monthRange(filterMonth);
  const { data, error, loading, retry: fetchHistory } = useResource<{ history: HistoryRow[] }>(
    range ? `/api/dashboard?start=${range.start}&end=${range.end}` : null
  );
  const history = data?.history ?? [];
  const [monthlyMonth, setMonthlyMonth] = useState(today.slice(0, 7));
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [exportingMonthly, setExportingMonthly] = useState(false);
  const [monthlyPreview, setMonthlyPreview] = useState<MonthlyPreview | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const confirm = useConfirm();


  // Reset preview saat bulan berubah
  useEffect(() => {
    setMonthlyPreview(null);
    setShowPreview(false);
  }, [monthlyMonth]);

  useKeyboardShortcuts({ onRefresh: fetchHistory });

  const handleDelete = async (examId: string) => {
    const ok = await confirm({
      title: 'Hapus Data Pemeriksaan?',
      message: 'Data yang dihapus tidak dapat dikembalikan. Yakin ingin menghapus?',
      confirmLabel: 'Ya, Hapus',
      variant: 'danger',
      icon: 'trash',
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/examinations/${examId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      toast.success('Data berhasil dihapus');
      setMonthlyPreview(null);
      setShowPreview(false);
      fetchHistory();
    } catch {
      toast.error('Gagal menghapus data');
    }
  };

  // Preview dulu sebelum download — fetch data tapi belum download
  const handlePreviewMonthly = async () => {
    setLoadingPreview(true);
    try {
      const res = await fetch(`/api/export/monthly?month=${monthlyMonth}`);
      if (!res.ok) throw new Error();
      const json = await res.json();
      if (!json.data || json.data.length === 0) {
        toast.info('Tidak ada data pada bulan tersebut');
        return;
      }
      setMonthlyPreview(json);
      setShowPreview(true);
    } catch {
      toast.error('Gagal memuat pratinjau. Coba lagi.');
    } finally {
      setLoadingPreview(false);
    }
  };

  // Download langsung dari data yang sudah di-preview (tanpa fetch ulang)
  const handleMonthlyExport = async () => {
    let dataToExport = monthlyPreview?.data;

    // Jika belum preview, fetch dulu
    if (!dataToExport) {
      setExportingMonthly(true);
      try {
        const res = await fetch(`/api/export/monthly?month=${monthlyMonth}`);
        if (!res.ok) throw new Error();
        const json = await res.json();
        if (!json.data || json.data.length === 0) {
          toast.info('Tidak ada data pada bulan tersebut');
          return;
        }
        dataToExport = json.data;
      } catch {
        toast.error('Gagal mengunduh rekap bulanan. Coba lagi.');
        return;
      } finally {
        setExportingMonthly(false);
      }
    }

    setExportingMonthly(true);
    try {
      // Gunakan exportMonthlyToExcel yang support dynamic headers
      exportMonthlyToExcel(dataToExport!, `Rekap_Lab_${monthlyMonth}`);
      toast.success(`${dataToExport!.length} baris berhasil diekspor ke Excel`);
    } catch {
      toast.error('Gagal membuat file Excel');
    } finally {
      setExportingMonthly(false);
    }
  };

  // Format label bulan Indo
  const formatMonthLabel = (ym: string) => {
    const [y, m] = ym.split('-');
    const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des'];
    return `${months[parseInt(m) - 1]} ${y}`;
  };

  return (
    <div className="px-4 py-5 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="brutal-icon-lg bg-teal-700 border-black dark:border-white"
            >
            <ClipboardList size={20} className="text-white relative z-10" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-black dark:text-white tracking-tight uppercase">Riwayat & Rekap</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-bold">Kelola riwayat pemeriksaan dan ekspor laporan</p>
          </div>
        </div>
        <button
          aria-label="Muat ulang riwayat" disabled={!range || loading}
          onClick={fetchHistory}
          className="w-11 h-11 rounded-xl border-2 border-black dark:border-white bg-white dark:bg-zinc-800 flex items-center justify-center shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
          
        >
          <RefreshCw size={16} className={`text-teal-600 dark:text-teal-400 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>


      {/* Rekap Bulanan — dengan Preview */}
      <div className="brutal-card p-5 mb-5">
        <div className="flex items-center gap-2 mb-4">
          <FileSpreadsheet size={14} className="text-teal-600 dark:text-teal-400" />
          <h2 className="text-sm font-black uppercase">Rekap semua parameter (Excel)</h2>
        </div>

        <label htmlFor="bulan-rekap" className="mb-1 block text-sm font-bold">Bulan rekap Excel</label>
        <div className="flex flex-col gap-2 mb-3 min-[440px]:flex-row">
          <input id="bulan-rekap" disabled={loadingPreview || exportingMonthly}
            type="month" value={monthlyMonth}
            onChange={e => setMonthlyMonth(e.target.value)}
            className="brutal-input min-w-0 flex-1"
          />
          <button
            onClick={handlePreviewMonthly}
            disabled={!monthRange(monthlyMonth) || loadingPreview || exportingMonthly}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-black uppercase border-2 border-black dark:border-white bg-white dark:bg-zinc-800 text-black dark:text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 transition-all"
            
          >
            {loadingPreview
              ? <RefreshCw size={14} className="animate-spin" />
              : <BarChart2 size={14} />}
            Pratinjau
          </button>
        </div>

        {/* Preview card — muncul setelah klik Preview */}
        {showPreview && monthlyPreview && (
          <div className="animate-stagger rounded-2xl border-2 border-black dark:border-white overflow-hidden mb-3 bg-white dark:bg-zinc-900 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] dark:shadow-[3px_3px_0px_0px_rgba(255,255,255,1)]"
          >
            {/* Summary header */}
            <div className="flex items-center justify-between px-4 py-3 border-b-2 border-black dark:border-white bg-teal-50 dark:bg-teal-950/20"
            >
              <div>
                <div className="text-sm font-black text-black dark:text-white uppercase">
                  {formatMonthLabel(monthlyPreview.month ?? monthlyMonth)}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 font-bold">
                  {monthlyPreview.startDate} s/d {monthlyPreview.endDate}
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-black text-teal-600 dark:text-teal-400 counter-animate">
                  {monthlyPreview.total}
                </div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest">
                  Pemeriksaan
                </div>
              </div>
            </div>

            {/* Parameter yang terisi */}
            <div className="px-4 py-3">
              <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2.5">
                  Parameter terisi ({Object.keys(monthlyPreview.paramCounts).length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(monthlyPreview.paramCounts).map(([param, count]) => (
                  <div key={param}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border-2 border-teal-600 dark:border-teal-400 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400"
                  >
                    <CheckCircle2 size={10} />
                    {param}
                    <span className="ml-1">({count})</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Download button */}
            <div className="px-4 pb-4">
              <button
                onClick={handleMonthlyExport}
                disabled={exportingMonthly}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-black uppercase text-slate-900 border-2 border-black dark:border-white bg-orange-500 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] dark:shadow-[3px_3px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:opacity-50 transition-all"
                
              >
                {exportingMonthly
                  ? <RefreshCw size={15} className="animate-spin" />
                  : <FileSpreadsheet size={15} />}
                Unduh {formatMonthLabel(monthlyMonth)} ({monthlyPreview.total} baris)
              </button>
            </div>
          </div>
        )}

        {/* Tombol download langsung (tanpa preview) */}
        {!showPreview && (
          <button
            onClick={handleMonthlyExport}
            disabled={!monthRange(monthlyMonth) || exportingMonthly || loadingPreview}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-black uppercase text-slate-900 border-2 border-black dark:border-white bg-orange-500 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] dark:shadow-[3px_3px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:opacity-50 transition-all"
            
          >
            {exportingMonthly
              ? <RefreshCw size={15} className="animate-spin" />
              : <FileSpreadsheet size={15} />}
            {monthlyMonth ? 'Unduh ' + formatMonthLabel(monthlyMonth) : 'Pilih bulan rekap'}
          </button>
        )}

        {/* Toggle preview */}
        {showPreview && (
          <button
            onClick={() => setShowPreview(false)}
            className="w-full flex items-center justify-center gap-1 py-2 text-xs text-slate-400 dark:text-slate-500 font-semibold hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            <ChevronDown size={12} className="rotate-180" /> Sembunyikan detail
          </button>
        )}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="brutal-badge">
          <Activity size={13} />
          <span>Riwayat Pemeriksaan</span>
        </div>
        {!loading && history.length > 0 && (
          <span className="brutal-badge !py-0.5 !px-2.5 !normal-case !tracking-normal !font-bold text-black dark:text-white">{history.length} data</span>
        )}
      </div>
      <label className="mb-2 flex items-center gap-2 text-sm font-bold" htmlFor="bulan-riwayat">
        <CalendarDays size={16} /> Bulan riwayat
      </label>
      <input id="bulan-riwayat" type="month" className="brutal-input mb-4 w-full" value={filterMonth}
        onChange={e => setFilterMonth(e.target.value)} aria-invalid={!range} />
      {!range ? <p role="alert">Pilih bulan untuk melihat riwayat.</p> :
        error ? <LoadError subject="riwayat pemeriksaan" retry={fetchHistory} /> :
        <div className="overflow-hidden rounded-2xl border-2 mb-6 bg-white dark:bg-zinc-900">
          <HistoryTable key={filterMonth} data={history} loading={loading} onDelete={handleDelete} />
        </div>}
    </div>
  );
}

