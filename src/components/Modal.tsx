import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

const openModals: symbol[] = [];

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  size?: 'sm' | 'md' | 'xl';
  className?: string;
  bodyClassName?: string;
  showHeader?: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({
  open,
  title,
  description,
  size = 'md',
  className,
  bodyClassName,
  showHeader = true,
  onClose,
  children,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const modalId = useRef(Symbol('modal'));
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const id = modalId.current;
    openModals.push(id);
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.classList.add('modal-open');
    const focusTimer = window.setTimeout(() => {
      if (window.matchMedia('(pointer: coarse)').matches) {
        dialogRef.current?.focus();
        return;
      }
      const focusTarget =
        dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]') ??
        dialogRef.current?.querySelector<HTMLElement>(
          'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])',
        );
      focusTarget?.focus();
    }, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (openModals.at(-1) !== id) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const elements = [
        ...(dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], summary, [tabindex="0"]',
        ) ?? []),
      ].filter((element) => element.getClientRects().length > 0);
      const first = elements[0];
      const last = elements.at(-1);
      if (!first || !last) {
        event.preventDefault();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialogRef.current)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown, true);
      const index = openModals.indexOf(id);
      if (index >= 0) openModals.splice(index, 1);
      if (!openModals.length) document.body.classList.remove('modal-open');
      previousFocus?.focus();
    };
  }, [open]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          className="modal-layer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <div className="g2-modal-frame" data-size={size}>
            <motion.div
              ref={dialogRef}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.985 }}
              transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }}
              className={`modal-card${className ? ` ${className}` : ''}`}
              data-size={size}
              role="dialog"
              tabIndex={-1}
              aria-modal="true"
              aria-labelledby={showHeader ? titleId : undefined}
              aria-label={showHeader ? undefined : title}
              aria-describedby={description ? descriptionId : undefined}
            >
              {showHeader ? (
                <header className="modal-header">
                  <div>
                    <h2 id={titleId}>{title}</h2>
                    {description ? <p id={descriptionId}>{description}</p> : null}
                  </div>
                  <button
                    className="icon-button modal-close"
                    type="button"
                    onClick={onClose}
                    aria-label="关闭对话框"
                  >
                    <X size={18} />
                  </button>
                </header>
              ) : null}
              <div className={`modal-body${bodyClassName ? ` ${bodyClassName}` : ''}`}>
                {children}
              </div>
            </motion.div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
