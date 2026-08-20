import React, { createContext, useContext, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle, Info, X, Bell } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'alert';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description: string;
  duration?: number;
}

interface ToastContextType {
  showToast: (type: ToastType, title: string, description: string, duration?: number) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((type: ToastType, title: string, description: string, duration = 4000) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, title, description, duration }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const getIcon = (type: ToastType) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-success" />;
      case 'error':
        return <AlertTriangle className="h-5 w-5 text-danger animate-bounce" />;
      case 'alert':
        return <Bell className="h-5 w-5 text-amber-400 animate-swing" />;
      default:
        return <Info className="h-5 w-5 text-indigo-400" />;
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      
      {/* Toast Overlay Container */}
      <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 w-full max-w-sm pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
              className="pointer-events-auto flex items-start gap-3.5 p-4 rounded-2xl bg-[#09090b]/95 backdrop-blur-md border border-border shadow-2xl relative overflow-hidden"
            >
              {/* Highlight strip */}
              <div 
                className={`absolute left-0 top-0 bottom-0 w-1 ${
                  toast.type === 'success' ? 'bg-success' : toast.type === 'error' ? 'bg-danger' : toast.type === 'alert' ? 'bg-amber-400' : 'bg-indigo-500'
                }`}
              />

              <div className="shrink-0 mt-0.5">
                {getIcon(toast.type)}
              </div>
              
              <div className="flex-1 min-w-0 pr-4">
                <h5 className="text-xs font-bold text-text-primary tracking-wide leading-tight">
                  {toast.title}
                </h5>
                <p className="text-[10px] font-medium text-text-secondary mt-1 leading-normal">
                  {toast.description}
                </p>
              </div>

              <button
                onClick={() => removeToast(toast.id)}
                className="text-text-muted hover:text-text-primary shrink-0 self-start p-0.5 rounded-lg hover:bg-white/5 transition-all"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
