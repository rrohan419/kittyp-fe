import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  notificationFallbackPath,
  resolveNotificationUrl,
} from './notificationNavigation.ts';

const origin = 'https://kittyp.in';

describe('notification navigation', () => {
  it('normalizes the missing notifications fallback to the current portal', () => {
    assert.equal(
      resolveNotificationUrl('/notifications', { origin, basePath: '/doctor/appointments' }),
      '/doctor',
    );
    assert.equal(
      resolveNotificationUrl('/notifications/42', { origin, basePath: '/clinic/doctors' }),
      '/clinic',
    );
  });

  it('uses known recipient types when no portal context is available', () => {
    assert.equal(
      resolveNotificationUrl(null, { origin, type: 'BOOKING_CREATED' }),
      '/doctor',
    );
    assert.equal(
      resolveNotificationUrl(undefined, { origin, type: 'CLINIC_DOCTOR_INVITE_RESPONSE' }),
      '/clinic',
    );
    assert.equal(
      resolveNotificationUrl('', { origin, type: 'VACCINATION_DUE' }),
      '/app',
    );
  });

  it('preserves legitimate same-origin deep links', () => {
    assert.equal(
      resolveNotificationUrl('/doctor/consult/visit-1?tab=notes#summary', {
        origin,
        basePath: '/doctor',
      }),
      '/doctor/consult/visit-1?tab=notes#summary',
    );
    assert.equal(
      resolveNotificationUrl('https://kittyp.in/clinic/invoices?visit=1', { origin }),
      '/clinic/invoices?visit=1',
    );
  });

  it('uses a safe fallback for invalid and cross-origin targets', () => {
    assert.equal(
      resolveNotificationUrl('https://example.com/doctor', {
        origin,
        accountPath: '/app',
      }),
      '/app',
    );
    assert.equal(notificationFallbackPath({ basePath: '/profile', accountPath: '/app' }), '/app');
  });

  it('rewrites the obsolete backend pet route to the parent pet page', () => {
    assert.equal(
      resolveNotificationUrl('/pets/pet-1?from=push', { origin, type: 'VACCINATION_DUE' }),
      '/app/pets/pet-1?from=push',
    );
  });
});
