const DOCTOR_NOTIFICATION_TYPES = new Set([
  'BOOKING_CREATED',
  'CLINIC_VISIT_ASSIGNED',
]);

const CLINIC_NOTIFICATION_TYPES = new Set([
  'CLINIC_DOCTOR_INVITE_RESPONSE',
]);

const PARENT_NOTIFICATION_TYPES = new Set([
  'APPOINTMENT_REMINDER',
  'CHECKUP_REMINDER',
  'DEWORMING_DUE',
  'FOOD_REMINDER',
  'INVOICE_SENT',
  'MISSED_NUTRITION_LOG',
  'ORDER_STATUS_CHANGE',
  'VACCINATION_DUE',
  'VACCINE_REMINDER',
]);

function portalBase(pathname: string | undefined): string | null {
  if (!pathname) return null;
  for (const base of ['/doctor', '/clinic', '/app', '/admin']) {
    if (pathname === base || pathname.startsWith(`${base}/`)) return base;
  }
  return null;
}

export function notificationFallbackPath(options: {
  basePath?: string;
  type?: unknown;
  accountPath?: string;
} = {}): string {
  const type = typeof options.type === 'string' ? options.type.toUpperCase() : '';

  if (DOCTOR_NOTIFICATION_TYPES.has(type)) return '/doctor';
  if (CLINIC_NOTIFICATION_TYPES.has(type)) return '/clinic';
  if (PARENT_NOTIFICATION_TYPES.has(type)) return '/app';

  return portalBase(options.basePath) || portalBase(options.accountPath) || options.accountPath || '/';
}

/**
 * Resolve notification targets without letting an obsolete backend fallback
 * (`/notifications`) navigate to the React 404 route.
 *
 * Other same-origin deep links are intentionally preserved so newly-added
 * routes continue to work without maintaining a duplicate route registry here.
 */
export function resolveNotificationUrl(
  value: unknown,
  options: {
    origin: string;
    basePath?: string;
    type?: unknown;
    accountPath?: string;
  },
): string {
  const fallback = notificationFallbackPath(options);
  if (typeof value !== 'string' || !value.trim()) return fallback;

  try {
    const target = new URL(value.trim(), `${options.origin}/`);
    if (!['http:', 'https:'].includes(target.protocol) || target.origin !== options.origin) {
      return fallback;
    }

    const isMissingNotificationsRoute =
      target.pathname === '/notifications' || target.pathname.startsWith('/notifications/');
    if (isMissingNotificationsRoute) return fallback;

    // Keep supporting the older backend pet-link shape without preserving a
    // path that is not present in the React router.
    const legacyPetMatch = target.pathname.match(/^\/pets\/([^/]+)$/);
    if (legacyPetMatch) {
      const petPath = `/app/pets/${encodeURIComponent(decodeURIComponent(legacyPetMatch[1]))}`;
      return `${petPath}${target.search}${target.hash}`;
    }

    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return fallback;
  }
}
