import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db/database.js';

export type StaffRole = 'admin' | 'receptionist';

export interface AdminJwtPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
}

export interface PatientJwtPayload {
  sub: string;
  email: string;
  role: 'patient';
}

export interface AuthenticatedRequest extends Request {
  admin?: AdminJwtPayload;
  patient?: PatientJwtPayload;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret) return secret;
  const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
  if (isProduction) {
    throw new Error('JWT_SECRET environment variable must be configured in production.');
  }
  return 'carenest-dev-secret-change-in-production';
}

export function signAdminToken(payload: AdminJwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '12h' });
}

/**
 * Role-based access control middleware factory.
 * Verifies the JWT, enforces that the caller's role is allowed, and confirms the
 * account still exists and is active (so deactivating an account revokes access
 * immediately, not just on the next login).
 */
export function requireRole(...allowedRoles: StaffRole[]) {
  return async function roleGuard(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    let decoded: AdminJwtPayload;
    try {
      decoded = jwt.verify(token, getJwtSecret()) as AdminJwtPayload;
    } catch {
      res.status(401).json({ error: 'Invalid or expired authentication token.' });
      return;
    }

    if (!allowedRoles.includes(decoded.role as StaffRole)) {
      res.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }

    try {
      const row = await db.queryOne<{ active: number | boolean }>(
        'SELECT active FROM admin_users WHERE id = $1',
        [decoded.sub],
      );
      if (!row) {
        res.status(401).json({ error: 'Your account is no longer available.' });
        return;
      }
      const isActive = typeof row.active === 'boolean' ? row.active : Number(row.active) === 1;
      if (!isActive) {
        res.status(403).json({ error: 'This account has been deactivated.' });
        return;
      }
    } catch {
      // Fail closed if account status cannot be verified.
      res.status(401).json({ error: 'Unable to verify account status.' });
      return;
    }

    req.admin = decoded;
    next();
  };
}

/** Admin-only guard (used across the existing administrative routes). */
export const requireAdmin = requireRole('admin');

/** Admin or receptionist guard (shared front-desk routes). */
export const requireStaff = requireRole('admin', 'receptionist');

/**
 * Issues a long-lived patient session token after successful OTP verification.
 * The token only carries the patient id + email, never clinical data.
 */
export function signPatientToken(patientId: string, email: string): string {
  const payload: PatientJwtPayload = { sub: patientId, email, role: 'patient' };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyPatientToken(token: string): PatientJwtPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as PatientJwtPayload;
    if (decoded.role !== 'patient' || !decoded.sub) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function requirePatient(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Patient authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const decoded = verifyPatientToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Invalid or expired patient session token.' });
    return;
  }
  req.patient = decoded;
  next();
}

