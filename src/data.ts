/**
 * data.ts
 * Purpose: Seeded submissions and grades for NovaGrade — one per student, owned by
 *          studentId. The "answer key" bugs live in routes.ts (no ownership check on
 *          the item routes), not here; this file is the correctly-scoped ground truth.
 * Author: Claude
 * Date: 2026-11-25
 */

export interface Submission {
  /** Integer, not a prefixed string like "sub-101" — the BOLA detector's ID-type
   *  recognizer (bolaOwnership.ts) only classifies integers and UUIDs; a string
   *  such as "sub-101" matches neither and is silently skipped. */
  readonly id: number;
  readonly studentId: string;
  readonly essayExcerpt: string;
}

export interface Grade {
  readonly id: number;
  readonly studentId: string;
  readonly score: number;
  readonly teacherComments: string;
}

export const SUBMISSIONS: readonly Submission[] = [
  { id: 101, studentId: 'stu-alice', essayExcerpt: 'Alice: The causes of the French Revolution were...' },
  { id: 102, studentId: 'stu-bob', essayExcerpt: 'Bob: Photosynthesis is the process by which...' },
];

export const GRADES: readonly Grade[] = [
  { id: 201, studentId: 'stu-alice', score: 72, teacherComments: 'Good structure, needs more evidence.' },
  { id: 202, studentId: 'stu-bob', score: 85, teacherComments: 'Clear and well-organised.' },
];
