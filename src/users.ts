/**
 * users.ts
 * Purpose: Seeded demo identities for NovaGrade (Student/Teacher/Admin), each with a
 *          static bearer token. Maps 1:1 to the ScanConfig.personas shape so this app
 *          can be scanned without any login flow.
 * Author: Claude
 * Date: 2026-11-25
 */

export type Role = 'student' | 'teacher' | 'admin';

export interface DemoUser {
  readonly id: string;
  readonly name: string;
  readonly role: Role;
  readonly token: string;
}

export const USERS: readonly DemoUser[] = [
  { id: 'stu-alice', name: 'Alice', role: 'student', token: 'demo-student-alice-token' },
  { id: 'stu-bob', name: 'Bob', role: 'student', token: 'demo-student-bob-token' },
  { id: 'tch-jane', name: 'Jane', role: 'teacher', token: 'demo-teacher-jane-token' },
  { id: 'adm-sam', name: 'Sam', role: 'admin', token: 'demo-admin-sam-token' },
];

/** Resolve a bearer token to its demo user, or undefined if unknown. */
export function findUserByToken(token: string): DemoUser | undefined {
  return USERS.find((u) => u.token === token);
}
