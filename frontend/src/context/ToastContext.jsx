import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    container: 'bg-white border-emerald-200 text-slate-900 shadow-lg shadow-emerald-950/5',
    icon: CheckCircle2,
    iconClass: 'text-emerald-600',
    bar: 'bg-emerald-500',
  },
  error: {
    container: 'bg-white border-rose-200 text-slate-900 shadow-lg shadow-rose-950/5',
    icon: AlertCircle,
    iconClass: 'text-rose-600',
    bar: 'bg-rose-500',
  },
  warning: {
    container: 'bg-white border-amber-200 text-slate-900 shadow-lg shadow-amber-950/5',
    icon: AlertTriangle,
    iconClass: 'text-amber-600',
    bar: 'bg-amber-500',
  },
  info: {
    container: 'bg-white border-indigo-200 text-slate-900 shadow-lg shadow-indigo-950/5',
    icon: Info,
    iconClass: 'text-indigo-600',
    bar: 'bg-indigo-500',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  const toast = {
    success: (msg, duration) => addToast(msg, 'success', duration),
    error: (msg, duration = 5000) => addToast(msg, 'error', duration),
    warning: (msg, duration = 5000) => addToast(msg, 'warning', duration),
    info: (msg, duration) => addToast(msg, 'info', duration),
  };

  useEffect(() => {
    const handleForbidden = (e) => {
      addToast(e.detail?.message || 'Akses ditolak.', 'error', 5000);
    };
    const handleAuthError = (e) => {
      addToast(e.detail?.message || 'Sesi berakhir. Silakan login kembali.', 'warning', 4500);
    };
    window.addEventListener('devflow:forbidden', handleForbidden);
    window.addEventListener('devflow:auth-error', handleAuthError);
    return () => {
      window.removeEventListener('devflow:forbidden', handleForbidden);
      window.removeEventListener('devflow:auth-error', handleAuthError);
    };
  }, [addToast]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((item) => {
          const style = TOAST_STYLES[item.type] || TOAST_STYLES.info;
          const Icon = style.icon;
          return (
            <div
              key={item.id}
              className={`pointer-events-auto relative overflow-hidden rounded-xl border p-3.5 pr-9 flex items-start gap-3 transition-all ${style.container}`}
            >
              <span className={`absolute left-0 top-0 bottom-0 w-1 ${style.bar}`} />
              <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${style.iconClass}`} />
              <p className="text-sm font-medium leading-snug text-slate-800">{item.message}</p>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="absolute top-2.5 right-2.5 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Tutup notifikasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast harus digunakan di dalam ToastProvider');
  }
  return ctx;
}

