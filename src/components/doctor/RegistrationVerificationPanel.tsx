import { Badge } from '@/components/ui/badge';
import {
  registrationVerificationStatusMeta,
  type RegistrationVerificationStatus,
} from '@/utils/msvcRegistration';
import { AlertTriangle, CheckCircle2, Clock, ShieldAlert, XCircle } from 'lucide-react';

interface RegistrationVerificationPanelProps {
  status?: RegistrationVerificationStatus | null;
  outcomeCode?: string | null;
  message?: string | null;
  submittedName?: string | null;
  officialSourceName?: string | null;
  registeredDisplayName?: string | null;
  autoVerifyEnabled?: boolean;
  compact?: boolean;
  detailed?: boolean;
}

export function RegistrationVerificationPanel({
  status,
  outcomeCode,
  message,
  submittedName,
  officialSourceName,
  registeredDisplayName,
  autoVerifyEnabled,
  compact = false,
  detailed = false,
}: RegistrationVerificationPanelProps) {
  if (!detailed && (status === 'MATCH' || status === 'VERIFIED')) {
    return (
      <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        Verified
      </p>
    );
  }

  const meta = registrationVerificationStatusMeta(status);

  const toneClasses =
    meta.tone === 'success'
      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200'
      : meta.tone === 'danger'
        ? 'border-red-200 bg-red-50/70 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200'
        : meta.tone === 'warning'
          ? 'border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200'
          : 'border-border bg-muted/40 text-foreground';

  const Icon =
    meta.tone === 'success'
      ? CheckCircle2
      : meta.tone === 'danger'
        ? XCircle
        : meta.tone === 'warning'
          ? status === 'SOURCE_UNAVAILABLE'
            ? Clock
            : status === 'DUPLICATE_BLOCKED'
              ? ShieldAlert
              : AlertTriangle
          : Clock;

  return (
    <div className={`rounded-lg border p-3 text-xs space-y-2 ${toneClasses}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-medium text-sm">
          <Icon className="h-4 w-4 shrink-0" />
          {meta.label}
        </span>
        {outcomeCode && (
          <Badge variant="outline" className="text-[10px] font-mono bg-background/70">
            {outcomeCode}
          </Badge>
        )}
      </div>

      <p className="leading-relaxed">{message || meta.description}</p>

      {(submittedName || officialSourceName || registeredDisplayName) && (
        <div className={`grid gap-1.5 pt-1 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
          {submittedName && (
            <p>
              <span className="opacity-75">Account / submitted name:</span>{' '}
              <span className="font-medium">{submittedName}</span>
            </p>
          )}
          {officialSourceName && (
            <p>
              <span className="opacity-75">Official registered name:</span>{' '}
              <span className="font-medium">{officialSourceName}</span>
            </p>
          )}
          {registeredDisplayName && (
            <p>
              <span className="opacity-75">Doctor registered display name:</span>{' '}
              <span className="font-medium">{registeredDisplayName}</span>
            </p>
          )}
        </div>
      )}

      {autoVerifyEnabled === false &&
        (status === 'ADMIN_REVIEW_REQUIRED' ||
          status === 'MANUAL_REVIEW_REQUIRED' ||
          status === 'MATCH') && (
        <p className="opacity-80 pt-0.5">
          Automatic approval is disabled; admin review confirms registration using this registry match.
        </p>
      )}
    </div>
  );
}
