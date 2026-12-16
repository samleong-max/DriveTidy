/**
 * Dirty Dozen Security Rule Verification Cases (aligned with security_spec.md).
 * Reference specification for emulator-based @firebase/rules-unit-testing execution.
 */
export interface RuleTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update';
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: RuleTestCase[] = [
  { id: 1, name: 'Unauthenticated profile read', collectionPath: 'users/userA', operation: 'get', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-user PII profile read', collectionPath: 'users/userB', operation: 'get', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified email profile create', collectionPath: 'users/userA', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Ghost field isAdmin on profile create', collectionPath: 'users/userA', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Spoofed createdAt timestamp', collectionPath: 'users/userA', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Tampering immutable ownerId/email on update', collectionPath: 'users/userA', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Orphaned activityRecord without parent user', collectionPath: 'users/userA/activityRecords/rec1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Identity spoofing ownerId on activityRecord', collectionPath: 'users/userA/activityRecords/rec1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'ID poisoning on recordId', collectionPath: 'users/userA/activityRecords/bad.id$1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Oversized fileName / parent list', collectionPath: 'users/userA/activityRecords/rec2', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Reverting terminal undone state', collectionPath: 'users/userA/activityRecords/rec1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Cross-user list scraping on activityRecords', collectionPath: 'users/userB/activityRecords', operation: 'list', expected: 'PERMISSION_DENIED' },
];
