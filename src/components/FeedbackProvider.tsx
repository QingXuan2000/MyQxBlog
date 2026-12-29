import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

type Tone = 'success' | 'error' | 'info';
type Notice = { id: number; message: string; tone: Tone };

interface Feedback {
  notify: (message: string, tone?: Tone) => void;
}

const Context = createContext<Feedback | null>(null);

export function useFeedback() {
  const value = useContext(Context);
  if (!value) throw new Error('useFeedback must be used inside FeedbackProvider.');
  return value;
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [notices, setNotices] = useState<Notice[]>([]);
  const sequence = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setNotices((current) => current.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: Tone = 'info') => {
      if (!message) return;
      const id = ++sequence.current;
      setNotices((current) => [
        ...current.filter((item) => item.message !== message).slice(-3),
        { id, message, tone },
      ]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), tone === 'error' ? 7000 : 3600),
      );
    },
    [dismiss],
  );

  useEffect(() => setMounted(true), []);

  useEffect(
    () => () => {
      for (const timer of timers.current.values()) clearTimeout(timer);
      timers.current.clear();
    },
    [],
  );

  const toasts = !mounted
    ? null
    : createPortal(
        <div className="feedback-toasts" aria-live="polite">
          <AnimatePresence initial={false}>
            {notices.map((item) => {
              const Icon =
                item.tone === 'error' ? AlertCircle : item.tone === 'success' ? CheckCircle2 : Info;
              return (
                <motion.div
                  className="feedback-toast"
                  data-tone={item.tone}
                  key={item.id}
                  role={item.tone === 'error' ? 'alert' : 'status'}
                  initial={{ opacity: 0, x: 16, scale: 0.98 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.18 }}
                >
                  <Icon size={18} />
                  <span>{item.message}</span>
                  <button type="button" aria-label="关闭通知" onClick={() => dismiss(item.id)}>
                    <X size={15} />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>,
        document.body,
      );

  return (
    <Context.Provider value={{ notify }}>
      {children}
      {toasts}
    </Context.Provider>
  );
}
