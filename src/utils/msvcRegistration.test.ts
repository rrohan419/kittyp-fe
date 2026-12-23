import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  canResolveNameMismatch,
  normalizeMsvcRegistrationNumber,
  registrationVerificationStatusMeta,
  shouldResetSignupVerification,
} from './msvcRegistration.ts';

describe('msvcRegistration helpers', () => {
  it('normalizes whitespace, casing, and explicit MSVC prefixes consistently', () => {
    assert.equal(normalizeMsvcRegistrationNumber('  msvc   12345  '), 'MSVC12345');
    assert.equal(normalizeMsvcRegistrationNumber('MSVC-10884'), 'MSVC10884');
    assert.equal(normalizeMsvcRegistrationNumber('msvc_10884'), 'MSVC10884');
    assert.equal(normalizeMsvcRegistrationNumber('MSVC_10884'), 'MSVC10884');
    assert.equal(normalizeMsvcRegistrationNumber('M.S.V.C. / 10884'), 'MSVC10884');
    assert.equal(normalizeMsvcRegistrationNumber('10884'), 'MSVC10884');
    assert.equal(normalizeMsvcRegistrationNumber('gvc-10884'), 'GVC10884');
    assert.equal(normalizeMsvcRegistrationNumber(''), '');
    assert.equal(normalizeMsvcRegistrationNumber(null), '');
  });

  it('resets signup verification state only when normalized registration number changes', () => {
    assert.equal(shouldResetSignupVerification('11311', ' 11311 '), false);
    assert.equal(shouldResetSignupVerification('msvc 113', 'MSVC   113'), false);
    assert.equal(shouldResetSignupVerification('10884', 'MSVC-10884'), false);
    assert.equal(shouldResetSignupVerification('11311', '11312'), true);
    assert.equal(shouldResetSignupVerification(null, '11311'), false);
  });

  it('maps every verification status to a clear label and tone', () => {
    assert.equal(registrationVerificationStatusMeta('VERIFIED').tone, 'success');
    assert.equal(registrationVerificationStatusMeta('MATCH').tone, 'success');
    assert.equal(registrationVerificationStatusMeta('NOT_FOUND').label, 'Not Found');
    assert.equal(registrationVerificationStatusMeta('COUNCIL_NOT_INTEGRATED').tone, 'neutral');
    assert.equal(registrationVerificationStatusMeta('STATUS_UNCLEAR').tone, 'warning');
    assert.equal(registrationVerificationStatusMeta('DATA_STALE').tone, 'warning');
    assert.equal(registrationVerificationStatusMeta('NAME_MISMATCH').tone, 'warning');
    assert.equal(registrationVerificationStatusMeta('SOURCE_UNAVAILABLE').tone, 'warning');
    assert.equal(registrationVerificationStatusMeta('AMBIGUOUS').tone, 'warning');
    assert.equal(registrationVerificationStatusMeta('MANUAL_REVIEW_REQUIRED').tone, 'warning');
    assert.equal(registrationVerificationStatusMeta('ADMIN_REVIEW_REQUIRED').tone, 'warning');
    assert.equal(registrationVerificationStatusMeta('DUPLICATE_BLOCKED').tone, 'danger');
    assert.equal(registrationVerificationStatusMeta('REJECTED').tone, 'danger');
    assert.equal(registrationVerificationStatusMeta(undefined).label, 'Unverified');
  });

  it('allows name-mismatch resolution only when status is NAME_MISMATCH with official source name', () => {
    assert.equal(canResolveNameMismatch('NAME_MISMATCH', 'DESHMUKH SHARAD NIWRUTTI'), true);
    assert.equal(canResolveNameMismatch('NAME_MISMATCH', '   '), false);
    assert.equal(canResolveNameMismatch('ADMIN_REVIEW_REQUIRED', 'DESHMUKH SHARAD NIWRUTTI'), false);
  });
});
