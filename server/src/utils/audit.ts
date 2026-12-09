import crypto from 'node:crypto';
import { db } from '../db/database.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';

/**
 * Records a front-desk or administrative action for the audit trail.
 * The write is best-effort: a failure to log never blocks the primary action.
 */
export async function logStaffActivity(
  req: AuthenticatedRequest,
  action: string,
  entityType: string,
  entityId: string | null,
  detail = '',
): Promise<void> {
  try {
    const staff = req.admin;
    await db.execute(
      `INSERT INTO staff_activity (id, staff_id, staff_name, staff_role, action, entity_type, entity_id, detail)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        `act-${crypto.randomUUID().slice(0, 8)}`,
        staff?.sub ?? null,
        staff?.name ?? '',
        staff?.role ?? '',
        action,
        entityType,
        entityId,
        detail,
      ],
    );
  } catch {
    // Auditing must never interfere with the operation being recorded.
  }
}
