import { useToastStore } from '@/store/toastStore';
import { cn } from '@/lib/cn';

const tones = { info: 'bg-slate-800', success: 'bg-green-600', error: 'bg-red-600' } as const;

export function ToastViewport() {
  const { toasts, dismiss } = useToastStore();
  return (
    <div role="status" aria-live="polite" className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} onClick={() => dismiss(t.id)}
          className={cn('cursor-pointer rounded-md px-4 py-2 text-sm text-white shadow-lg', tones[t.tone])}>
          {t.message}
        </div>
      ))}
    </div>
  );
}
