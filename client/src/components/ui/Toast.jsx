import React, { createContext, useContext, useCallback, useState } from 'react';
import { CheckCircle, XCircle, AlertCircle, X, Info } from 'lucide-react';
import { cn } from '../../lib/utils';

const ToastContext = createContext(null);

let idCounter = 0;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const show = useCallback(({ message, type = 'info', duration = 3500 }) => {
    const id = ++idCounter;
    setToasts(t => [...t, { id, message, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), duration);
  }, []);

  const dismiss = useCallback((id) => setToasts(t => t.filter(x => x.id !== id)), []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-80">
        {toasts.map(t => (
          <ToastItem key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

const icons = {
  success: <CheckCircle size={16} className="text-green-500 flex-shrink-0" />,
  error: <XCircle size={16} className="text-red-500 flex-shrink-0" />,
  warning: <AlertCircle size={16} className="text-yellow-500 flex-shrink-0" />,
  info: <Info size={16} className="text-blue-500 flex-shrink-0" />,
};

function ToastItem({ toast, onDismiss }) {
  return (
    <div className={cn('card flex items-start gap-2.5 p-3 shadow-lg animate-slide-in')}>
      {icons[toast.type]}
      <p className="text-sm text-slate-700 flex-1 leading-snug">{toast.message}</p>
      <button onClick={onDismiss} className="text-slate-400 hover:text-slate-600 transition-colors">
        <X size={14} />
      </button>
    </div>
  );
}

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx.show;
};
