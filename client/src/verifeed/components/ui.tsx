import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  HelpCircle,
  Loader2,
  RefreshCw,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { RunStatus, SourceHealth, ToastMessage } from '../types';
import { isNative } from '../../lib/native';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

/* -------------------------------------------------------------------------- */
/*                                Brand Logo                                  */
/* -------------------------------------------------------------------------- */

export const BrandMark: React.FC<{ size?: number; className?: string }> = ({
  size = 28,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 512 512"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <rect width="512" height="512" rx="112" fill="#14161B" />
    <rect x="20" y="20" width="472" height="472" rx="94" stroke="#272A33" strokeWidth="6" />
    <path d="M128 156L196 356H234L302 156H260L215 302L170 156H128Z" fill="#FAF9F6" />
    <rect x="316" y="168" width="76" height="28" rx="6" fill="#3B82F6" />
    <rect x="316" y="228" width="76" height="24" rx="6" fill="#9CA3AF" />
    <rect x="316" y="284" width="52" height="24" rx="6" fill="#9CA3AF" />
    <path
      d="M312 340L334 362L384 312"
      stroke="#3B82F6"
      strokeWidth="24"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const BrandLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className="flex items-center gap-2.5 select-none">
    <BrandMark size={28} />
    {!compact && (
      <span className="font-serif text-[20px] font-semibold tracking-tight text-[#141413] dark:text-[#F3F4F6] whitespace-nowrap shrink-0">
        VeriFeed
      </span>
    )}
  </div>
);

/* -------------------------------------------------------------------------- */
/*                               Status Badges                                */
/* -------------------------------------------------------------------------- */

type StatusKind =
  | { group: 'health'; value: SourceHealth }
  | { group: 'run'; value: RunStatus }
  | { group: 'active'; value: boolean };

interface BadgeVisual {
  label: string;
  classes: string;
  icon: React.ReactNode;
}

function getBadgeVisual(kind: StatusKind): BadgeVisual {
  if (kind.group === 'health') {
    switch (kind.value) {
      case 'healthy':
        return {
          label: 'Healthy',
          classes:
            'bg-[#ECFDF5] text-[#15803D] border-[#BBF7D0] dark:bg-[#052E16]/60 dark:text-[#4ADE80] dark:border-[#166534]/60',
          icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
        };
      case 'degraded':
        return {
          label: 'Degraded',
          classes:
            'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-[#451A03]/50 dark:text-[#FBBF24] dark:border-[#92400E]/60',
          icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
        };
      case 'offline':
        return {
          label: 'Offline',
          classes:
            'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-[#450A0A]/50 dark:text-[#F87171] dark:border-[#991B1B]/60',
          icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
        };
      case 'untested':
        return {
          label: 'Untested',
          classes:
            'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7] dark:bg-[#1E2028] dark:text-[#A1A1AA] dark:border-[#2E323D]',
          icon: <HelpCircle className="w-3.5 h-3.5 shrink-0" />,
        };
    }
  }

  if (kind.group === 'run') {
    switch (kind.value) {
      case 'completed':
        return {
          label: 'Completed',
          classes:
            'bg-[#ECFDF5] text-[#15803D] border-[#BBF7D0] dark:bg-[#052E16]/60 dark:text-[#4ADE80] dark:border-[#166534]/60',
          icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
        };
      case 'running':
        return {
          label: 'Running',
          classes:
            'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#172554]/60 dark:text-[#60A5FA] dark:border-[#1E40AF]/60',
          icon: <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />,
        };
      case 'queued':
        return {
          label: 'Queued',
          classes:
            'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7] dark:bg-[#1E2028] dark:text-[#A1A1AA] dark:border-[#2E323D]',
          icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
        };
      case 'partial':
        return {
          label: 'Partial',
          classes:
            'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-[#451A03]/50 dark:text-[#FBBF24] dark:border-[#92400E]/60',
          icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
        };
      case 'failed':
        return {
          label: 'Failed',
          classes:
            'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-[#450A0A]/50 dark:text-[#F87171] dark:border-[#991B1B]/60',
          icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
        };
    }
  }

  return kind.value
    ? {
        label: 'Active',
        classes:
          'bg-[#ECFDF5] text-[#15803D] border-[#BBF7D0] dark:bg-[#052E16]/60 dark:text-[#4ADE80] dark:border-[#166534]/60',
        icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
      }
    : {
        label: 'Paused',
        classes:
          'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7] dark:bg-[#1E2028] dark:text-[#A1A1AA] dark:border-[#2E323D]',
        icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
      };
}

export const StatusBadge: React.FC<{ kind: StatusKind; className?: string }> = ({
  kind,
  className = '',
}) => {
  const { label, classes, icon } = getBadgeVisual(kind);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 ${classes} ${className}`}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/*                                  Buttons                                   */
/* -------------------------------------------------------------------------- */

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  children,
  className = '',
  disabled,
  type = 'button',
  ...props
}) => {
  const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[#1D4ED8] text-white hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:text-[#0C0D10] dark:hover:bg-[#60A5FA] border border-transparent shadow-xs',
    secondary:
      'bg-[#F2F0EB] text-[#141413] hover:bg-[#E7E4DC] dark:bg-[#1E2128] dark:text-[#F3F4F6] dark:hover:bg-[#272B34] border border-transparent',
    outline:
      'bg-white text-[#141413] border border-[#E6E4DF] hover:bg-[#FAF9F6] dark:bg-[#14161B] dark:text-[#F3F4F6] dark:border-[#232730] dark:hover:bg-[#1C1F26]',
    ghost:
      'bg-transparent text-[#5E5C56] hover:text-[#141413] hover:bg-[#F2F0EB]/70 dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] dark:hover:bg-[#1E2128] border border-transparent',
    danger:
      'bg-[#B91C1C] text-white hover:bg-[#991B1B] dark:bg-[#EF4444] dark:text-[#0C0D10] dark:hover:bg-[#F87171] border border-transparent',
  };

  const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'min-h-[36px] md:min-h-[34px] px-3 py-1.5 text-xs gap-1.5',
    md: 'min-h-[44px] md:min-h-[40px] px-4 py-2 text-sm gap-2',
    lg: 'min-h-[48px] px-5 py-2.5 text-sm gap-2',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] dark:focus-visible:ring-[#60A5FA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F6] dark:focus-visible:ring-offset-[#0C0D10] ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : icon}
      {children && <span>{children}</span>}
    </button>
  );
};

/* -------------------------------------------------------------------------- */
/*                               Toggle Switch                                */
/* -------------------------------------------------------------------------- */

export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}> = ({ checked, onChange, label, disabled = false }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label || 'Toggle'}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] dark:focus-visible:ring-[#60A5FA] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
      checked
        ? 'bg-[#1D4ED8] dark:bg-[#3B82F6]'
        : 'bg-[#D6D3CB] dark:bg-[#323642]'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform duration-150 ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

/* -------------------------------------------------------------------------- */
/*                                Form Fields                                 */
/* -------------------------------------------------------------------------- */

interface BaseFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

export const InputField: React.FC<
  BaseFieldProps & React.InputHTMLAttributes<HTMLInputElement>
> = ({ label, htmlFor, error, hint, required, className = '', ...props }) => (
  <div className="space-y-1.5">
    <label
      htmlFor={htmlFor}
      className="block text-sm font-medium text-[#141413] dark:text-[#E5E7EB]"
    >
      {label}
      {required && <span className="text-[#B91C1C] dark:text-[#F87171] ml-0.5">*</span>}
    </label>
    <input
      id={htmlFor}
      aria-invalid={!!error}
      className={`w-full min-h-[44px] md:min-h-[40px] px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F1115] text-[#141413] dark:text-[#F3F4F6] placeholder:text-[#8C8982] dark:placeholder:text-[#6B7280] border transition-colors focus:outline-none focus:ring-2 ${
        error
          ? 'border-[#B91C1C] dark:border-[#F87171] focus:ring-[#B91C1C]/20 dark:focus:ring-[#F87171]/25'
          : 'border-[#E6E4DF] dark:border-[#232730] focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] focus:ring-[#1D4ED8]/15 dark:focus:ring-[#3B82F6]/20'
      } ${className}`}
      {...props}
    />
    {error ? (
      <p className="flex items-center gap-1.5 text-xs text-[#B91C1C] dark:text-[#F87171]" role="alert">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{error}</span>
      </p>
    ) : hint ? (
      <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF]">{hint}</p>
    ) : null}
  </div>
);

export const TextareaField: React.FC<
  BaseFieldProps & React.TextareaHTMLAttributes<HTMLTextAreaElement>
> = ({ label, htmlFor, error, hint, required, className = '', ...props }) => (
  <div className="space-y-1.5">
    <label
      htmlFor={htmlFor}
      className="block text-sm font-medium text-[#141413] dark:text-[#E5E7EB]"
    >
      {label}
      {required && <span className="text-[#B91C1C] dark:text-[#F87171] ml-0.5">*</span>}
    </label>
    <textarea
      id={htmlFor}
      aria-invalid={!!error}
      className={`w-full px-3 py-2.5 text-sm rounded-lg bg-white dark:bg-[#0F1115] text-[#141413] dark:text-[#F3F4F6] placeholder:text-[#8C8982] dark:placeholder:text-[#6B7280] border transition-colors focus:outline-none focus:ring-2 ${
        error
          ? 'border-[#B91C1C] dark:border-[#F87171] focus:ring-[#B91C1C]/20'
          : 'border-[#E6E4DF] dark:border-[#232730] focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] focus:ring-[#1D4ED8]/15'
      } ${className}`}
      {...props}
    />
    {error ? (
      <p className="flex items-center gap-1.5 text-xs text-[#B91C1C] dark:text-[#F87171]" role="alert">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{error}</span>
      </p>
    ) : hint ? (
      <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF]">{hint}</p>
    ) : null}
  </div>
);

export const SelectField: React.FC<
  BaseFieldProps & React.SelectHTMLAttributes<HTMLSelectElement>
> = ({ label, htmlFor, error, hint, required, children, className = '', ...props }) => (
  <div className="space-y-1.5">
    <label
      htmlFor={htmlFor}
      className="block text-sm font-medium text-[#141413] dark:text-[#E5E7EB]"
    >
      {label}
      {required && <span className="text-[#B91C1C] dark:text-[#F87171] ml-0.5">*</span>}
    </label>
    <select
      id={htmlFor}
      aria-invalid={!!error}
      className={`w-full min-h-[44px] md:min-h-[40px] px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F1115] text-[#141413] dark:text-[#F3F4F6] border transition-colors focus:outline-none focus:ring-2 ${
        error
          ? 'border-[#B91C1C] dark:border-[#F87171] focus:ring-[#B91C1C]/20'
          : 'border-[#E6E4DF] dark:border-[#232730] focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] focus:ring-[#1D4ED8]/15'
      } ${className}`}
      {...props}
    >
      {children}
    </select>
    {error ? (
      <p className="flex items-center gap-1.5 text-xs text-[#B91C1C] dark:text-[#F87171]" role="alert">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{error}</span>
      </p>
    ) : hint ? (
      <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF]">{hint}</p>
    ) : null}
  </div>
);

/* -------------------------------------------------------------------------- */
/*                                  Dialogs                                   */
/* -------------------------------------------------------------------------- */

export const ModalDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, description, children, maxWidthClass = 'max-w-lg' }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] flex flex-col bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-t-2xl md:rounded-xl shadow-lg overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#E6E4DF] dark:border-[#232730]">
          <div>
            <h2
              id="modal-title"
              className="font-serif text-lg font-semibold text-[#141413] dark:text-[#F3F4F6]"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-xs text-[#5E5C56] dark:text-[#9CA3AF]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#5E5C56] hover:text-[#141413] hover:bg-[#F2F0EB] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] dark:hover:bg-[#1E2128] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Delete',
  destructive = true,
}) => (
  <ModalDialog open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
    <p className="text-sm text-[#5E5C56] dark:text-[#9CA3AF] leading-relaxed">{message}</p>
    <div className="mt-6 flex items-center justify-end gap-3">
      <Button variant="outline" onClick={onClose}>
        Cancel
      </Button>
      <Button
        variant={destructive ? 'danger' : 'primary'}
        onClick={() => {
          onConfirm();
          onClose();
        }}
      >
        {confirmLabel}
      </Button>
    </div>
  </ModalDialog>
);

/* -------------------------------------------------------------------------- */
/*                    Empty, Error & Loading Skeleton States                  */
/* -------------------------------------------------------------------------- */

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
}> = ({ icon, title, description, action, secondaryAction }) => (
  <div className="flex flex-col items-center justify-center text-center px-6 py-12 rounded-xl border border-dashed border-[#D6D3CB] dark:border-[#2A2E39] bg-white/60 dark:bg-[#14161B]/60">
    <div className="w-11 h-11 rounded-lg bg-[#F2F0EB] dark:bg-[#1E2128] text-[#5E5C56] dark:text-[#9CA3AF] flex items-center justify-center mb-3">
      {icon}
    </div>
    <h3 className="font-serif text-lg font-semibold text-[#141413] dark:text-[#F3F4F6]">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-[#5E5C56] dark:text-[#9CA3AF] leading-relaxed">
      {description}
    </p>
    {(action || secondaryAction) && (
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        {action}
        {secondaryAction}
      </div>
    )}
  </div>
);

export const ErrorState: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
}> = ({ title = 'Unable to load records', message, onRetry }) => (
  <div
    role="alert"
    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 rounded-xl border border-[#FECACA] dark:border-[#991B1B]/60 bg-[#FEF2F2] dark:bg-[#450A0A]/30"
  >
    <div className="flex items-start gap-3">
      <AlertCircle className="w-5 h-5 text-[#B91C1C] dark:text-[#F87171] shrink-0 mt-0.5" />
      <div>
        <h3 className="text-sm font-semibold text-[#7F1D1D] dark:text-[#FCA5A5]">{title}</h3>
        <p className="mt-0.5 text-sm text-[#991B1B] dark:text-[#FECACA]/90">{message}</p>
      </div>
    </div>
    {onRetry && (
      <Button
        variant="outline"
        size="sm"
        icon={<RefreshCw className="w-3.5 h-3.5" />}
        onClick={onRetry}
      >
        Retry
      </Button>
    )}
  </div>
);

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded bg-[#EAE7E0] dark:bg-[#232730] ${className}`}
  />
);

export const ListSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-3" aria-busy="true" aria-label="Loading content">
    {Array.from({ length: rows }).map((_, idx) => (
      <div
        key={idx}
        className="p-5 rounded-xl bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] space-y-3"
      >
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-3.5 w-28" />
          <SkeletonBlock className="h-3.5 w-20" />
        </div>
        <SkeletonBlock className="h-5 w-3/4" />
        <SkeletonBlock className="h-4 w-full" />
        <SkeletonBlock className="h-4 w-2/3" />
      </div>
    ))}
  </div>
);

/* -------------------------------------------------------------------------- */
/*                            Toast Notifications                             */
/* -------------------------------------------------------------------------- */

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((t) => {
        const tone =
          t.variant === 'error'
            ? 'border-[#FECACA] dark:border-[#991B1B]/70 bg-white dark:bg-[#14161B]'
            : t.variant === 'warning'
            ? 'border-[#FDE68A] dark:border-[#92400E]/70 bg-white dark:bg-[#14161B]'
            : t.variant === 'success'
            ? 'border-[#BBF7D0] dark:border-[#166534]/70 bg-white dark:bg-[#14161B]'
            : 'border-[#E6E4DF] dark:border-[#232730] bg-white dark:bg-[#14161B]';

        const icon =
          t.variant === 'error' ? (
            <XCircle className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171] shrink-0 mt-0.5" />
          ) : t.variant === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] shrink-0 mt-0.5" />
          ) : t.variant === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 mt-0.5" />
          );

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-md ${tone}`}
          >
            {icon}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[#141413] dark:text-[#F3F4F6]">{t.title}</p>
              {t.description && (
                <p className="mt-0.5 text-xs text-[#5E5C56] dark:text-[#9CA3AF] leading-relaxed">
                  {t.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-[#8C8982] hover:text-[#141413] dark:text-[#6B7280] dark:hover:text-[#F3F4F6] cursor-pointer p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                        PWA Install & Offline Indicator                     */
/* -------------------------------------------------------------------------- */

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Inside the Android app there is nothing to install.
  if (isNative()) return null;

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={install}
        icon={<Download className="w-3.5 h-3.5" />}
        className="w-full justify-start"
      >
        {compact ? 'Install' : 'Install App'}
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowGuide(true)}
          icon={<Download className="w-3.5 h-3.5" />}
          className="w-full justify-start"
        >
          {compact ? 'Install' : 'Install on iOS'}
        </Button>
        <ModalDialog
          open={showGuide}
          onClose={() => setShowGuide(false)}
          title="Install VeriFeed on iPhone / iPad"
          maxWidthClass="max-w-sm"
        >
          <ol className="space-y-2 text-sm text-[#5E5C56] dark:text-[#9CA3AF] list-decimal list-inside">
            <li>
              Tap the <strong className="text-[#141413] dark:text-[#F3F4F6]">Share</strong> button in
              Safari&apos;s toolbar.
            </li>
            <li>
              Scroll down and tap{' '}
              <strong className="text-[#141413] dark:text-[#F3F4F6]">Add to Home Screen</strong>.
            </li>
          </ol>
          <div className="mt-5 flex justify-end">
            <Button variant="secondary" onClick={() => setShowGuide(false)}>
              Close
            </Button>
          </div>
        </ModalDialog>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#FDE68A] dark:border-[#92400E] bg-[#FFFBEB] dark:bg-[#451A03] px-3 py-2 text-xs font-medium text-[#B45309] dark:text-[#FBBF24] shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline mode — showing cached workspace</span>
    </div>
  );
};
