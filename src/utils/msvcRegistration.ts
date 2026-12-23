export type RegistrationVerificationStatus =
  | 'UNVERIFIED'
  | 'PENDING'
  | 'MATCH'
  | 'VERIFIED'
  | 'NAME_MISMATCH'
  | 'NOT_FOUND'
  | 'SOURCE_UNAVAILABLE'
  | 'AMBIGUOUS'
  | 'STATUS_UNCLEAR'
  | 'DATA_STALE'
  | 'COUNCIL_NOT_INTEGRATED'
  | 'MANUAL_REVIEW_REQUIRED'
  | 'ADMIN_REVIEW_REQUIRED'
  | 'DUPLICATE_BLOCKED'
  | 'REJECTED';

export interface RegistrationStatusMeta {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
  description: string;
}

const MSVC_PREFIX_PATTERN = /^M\.?S\.?V\.?C\.?[\s\-_/:.#]*(?:REG\.?\s*NO\.?[\s\-_/:.#]*)?(\d+)$/;

export function normalizeMsvcRegistrationNumber(raw?: string | null): string {
  if (!raw) return '';
  const upper = raw.trim().replace(/\s+/g, ' ').toUpperCase();
  const match = MSVC_PREFIX_PATTERN.exec(upper);
  if (match) return `MSVC${match[1]}`;
  return /^\d+$/.test(upper) ? `MSVC${upper}` : upper.replace(/[\s\-_/:.]+/g, '');
}

export function registrationVerificationStatusMeta(
  status?: RegistrationVerificationStatus | string | null
): RegistrationStatusMeta {
  switch (status) {
    case 'VERIFIED':
      return {
        label: 'Registration Verified',
        tone: 'success',
        description:
          'Veterinary registration verification is complete. Overall doctor approval and checklist remain separate.',
      };
    case 'MATCH':
      return {
        label: 'Registry Match (Pending Review)',
        tone: 'success',
        description:
          'Registration number and name matched the local veterinary registry. Awaiting admin review.',
      };
    case 'NAME_MISMATCH':
      return {
        label: 'Name Mismatch',
        tone: 'warning',
        description:
          'Exact registration number matched, but the official registered name differs from your account name.',
      };
    case 'NOT_FOUND':
      return {
        label: 'Not Found',
        tone: 'danger',
        description:
          'No exact registration number match was found in the local registry. Retry or proceed to manual review.',
      };
    case 'COUNCIL_NOT_INTEGRATED':
      return {
        label: 'Manual Review (Council Not Integrated)',
        tone: 'neutral',
        description:
          'Automated verification is not yet available for this council. Signup can continue for manual review.',
      };
    case 'STATUS_UNCLEAR':
      return {
        label: 'Status Unclear (Review Required)',
        tone: 'warning',
        description:
          'Record found (e.g. provisional, historical, or non-active status). Admin review is required.',
      };
    case 'DATA_STALE':
      return {
        label: 'Match Found (Data Stale)',
        tone: 'warning',
        description:
          'Matched against local registry data that is overdue for sync. Admin review is required.',
      };
    case 'SOURCE_UNAVAILABLE':
      return {
        label: 'Registry Pending',
        tone: 'warning',
        description:
          'Registry data is not yet available for this council. You can retry or proceed with manual review.',
      };
    case 'AMBIGUOUS':
      return {
        label: 'Manual Review Required (Ambiguous)',
        tone: 'warning',
        description:
          'Conflicting source entries exist for this registration number. Admin review is required.',
      };
    case 'MANUAL_REVIEW_REQUIRED':
    case 'ADMIN_REVIEW_REQUIRED':
      return {
        label: 'Manual Review Required',
        tone: 'warning',
        description:
          'Evidence is captured and awaiting admin review. Automatic approval is not applied.',
      };
    case 'DUPLICATE_BLOCKED':
      return {
        label: 'Duplicate Registration Blocked',
        tone: 'danger',
        description:
          'This registration number is already verified against another active KittyP doctor identity.',
      };
    case 'REJECTED':
      return {
        label: 'Registration Rejected',
        tone: 'danger',
        description: 'Registration verification was rejected during admin review.',
      };
    case 'PENDING':
      return {
        label: 'Pending Verification',
        tone: 'neutral',
        description: 'Registration verification is pending.',
      };
    default:
      return {
        label: 'Unverified',
        tone: 'neutral',
        description: 'Not yet checked against the central veterinary registry.',
      };
  }
}

export function shouldResetSignupVerification(
  checkedRegistrationNumber: string | null | undefined,
  currentRegistrationNumber: string
): boolean {
  if (!checkedRegistrationNumber) return false;
  return (
    normalizeMsvcRegistrationNumber(checkedRegistrationNumber) !==
    normalizeMsvcRegistrationNumber(currentRegistrationNumber)
  );
}

export function canResolveNameMismatch(
  status?: RegistrationVerificationStatus | string | null,
  officialSourceName?: string | null
): boolean {
  return status === 'NAME_MISMATCH' && Boolean(officialSourceName && officialSourceName.trim());
}
