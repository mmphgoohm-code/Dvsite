/**
 * Security test specification verifying the 12 adversarial payloads against firestore.rules.
 * Run with @firebase/rules-unit-testing when running against the local Firestore emulator.
 */

export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated list on website_requests', path: 'website_requests', op: 'list', expect: 'PERMISSION_DENIED' },
  { name: 'Unauthenticated get on website_requests/{id}', path: 'website_requests/req_001', op: 'get', expect: 'PERMISSION_DENIED' },
  { name: 'Cross-user get on website_requests/{id}', path: 'website_requests/req_owner_a', op: 'get', auth: 'user_b', expect: 'PERMISSION_DENIED' },
  { name: 'Create with status=completed shortcut', path: 'website_requests/req_bad_status', op: 'create', payload: { status: 'completed' }, expect: 'PERMISSION_DENIED' },
  { name: 'Shadow field injection (isAdmin=true)', path: 'website_requests/req_shadow', op: 'create', payload: { isAdmin: true }, expect: 'PERMISSION_DENIED' },
  { name: 'Forged ownerUid on create', path: 'website_requests/req_spoof_uid', op: 'create', auth: 'user_a', payload: { ownerUid: 'user_b' }, expect: 'PERMISSION_DENIED' },
  { name: 'Client-forged createdAt timestamp', path: 'website_requests/req_bad_time', op: 'create', payload: { createdAt: '2020-01-01T00:00:00Z' }, expect: 'PERMISSION_DENIED' },
  { name: 'Path variable poisoning (oversized id)', path: `website_requests/${'a'.repeat(160)}`, op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Value poisoning (invalid paletteId & email)', path: 'website_requests/req_bad_val', op: 'create', payload: { paletteId: 'neon-pink', clientEmail: 'not-an-email' }, expect: 'PERMISSION_DENIED' },
  { name: 'Client write attempt to /admins', path: 'admins/user_a', op: 'create', auth: 'user_a', payload: { email: 'user@x.com', role: 'owner' }, expect: 'PERMISSION_DENIED' },
  { name: 'Shadow PII field injection in /comments', path: 'comments/c_shadow', op: 'create', payload: { email: 'leak@example.com' }, expect: 'PERMISSION_DENIED' },
  { name: 'Unverified admin email spoof', path: 'website_requests', op: 'list', auth: { email: 'ediymoha@gmail.com', email_verified: false }, expect: 'PERMISSION_DENIED' },
] as const;
