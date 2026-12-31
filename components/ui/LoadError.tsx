export default function LoadError({ subject, retry }: { subject: string; retry: () => void }) {
  return (
    <div role="alert" className="my-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-red-700 p-3 text-sm font-bold text-red-800 dark:text-red-200">
      Gagal memuat {subject}.
      <button type="button" className="min-h-11 px-3 underline hover:decoration-2 active:translate-y-px" onClick={retry}>Coba lagi</button>
    </div>
  );
}
