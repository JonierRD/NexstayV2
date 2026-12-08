import { X } from 'lucide-react';
import { useEffect, type ReactElement, type ReactNode } from 'react';
import { cn } from '../../lib/utils';

export type ModalProps = {
  isOpen?: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
  className?: string;
  overlayClassName?: string;
  closeOnEscape?: boolean;
};

export function Modal({
  isOpen = true,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-lg',
  zIndexClass = 'z-50',
  className,
  overlayClassName,
  closeOnEscape = true
}: ModalProps): ReactElement | null {
  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeOnEscape, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        'fixed inset-0 flex items-center justify-center bg-black/20 p-4 transition-opacity',
        overlayClassName,
        zIndexClass
      )}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={cn(
          'app-modal relative flex max-h-[calc(100dvh-2rem)] w-full flex-col overflow-hidden rounded-2xl border border-sapay-350 bg-white p-4 text-[12px] shadow-[0_30px_80px_rgba(0,0,0,0.25)] sm:p-5',
          maxWidthClass,
          className
        )}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3.5 top-3.5 rounded-lg p-1 text-sapay-650 hover:bg-sapay-100 hover:text-sapay-950 transition"
          aria-label="Cerrar modal"
        >
          <X size={18} />
        </button>

        {title && (
          typeof title === 'string' ? (
            <div className="border-b border-sapay-300 pb-3 pr-10">
              <h2 className="text-[15px] font-bold text-sapay-950">{title}</h2>
            </div>
          ) : (
            title
          )
        )}

        <div className={cn('app-modal-body min-h-0 overflow-y-auto', title ? 'mt-4' : '')}>{children}</div>
      </div>
    </div>
  );
}
