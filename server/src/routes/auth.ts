import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { db } from '../db/database.js';
import { type AuthenticatedRequest, requireStaff, signAdminToken } from '../middleware/auth.js';
import { isValidEmail } from '../utils/validation.js';

export const authRouter = Router();

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  active: number | boolean;
}

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password || !isValidEmail(email)) {
    res.status(400).json({ error: 'Valid email and password are required.' });
    return;
  }

  const user = await db.queryOne<AdminUserRow>(
    'SELECT id, name, email, password_hash, role, active FROM admin_users WHERE email = $1',
    [email.trim().toLowerCase()],
  );

  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const isActive = typeof user.active === 'boolean' ? user.active : Number(user.active) === 1;
  if (!isActive) {
    res.status(403).json({ error: 'This account has been deactivated. Contact an administrator.' });
    return;
  }

  const token = signAdminToken({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  res.json({
    token,
    admin: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

authRouter.get('/me', requireStaff, (req: AuthenticatedRequest, res) => {
  res.json({ admin: req.admin });
});

authRouter.put('/password', requireStaff, async (req: AuthenticatedRequest, res) => {
  const { currentPassword, newPassword } = req.body as {
    currentPassword?: string;
    newPassword?: string;
  };

  if (!currentPassword || !newPassword || newPassword.length < 8) {
    res.status(400).json({
      error: 'Current password and a new password (min 8 characters) are required.',
    });
    return;
  }

  const user = await db.queryOne<AdminUserRow>(
    'SELECT id, name, email, password_hash, role FROM admin_users WHERE id = $1',
    [req.admin?.sub ?? ''],
  );
  if (!user) {
    res.status(404).json({ error: 'Admin account not found.' });
    return;
  }

  const matches = await bcrypt.compare(currentPassword, user.password_hash);
  if (!matches) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  const newHash = await bcrypt.hash(newPassword, 10);
  await db.execute('UPDATE admin_users SET password_hash = $1 WHERE id = $2', [
    newHash,
    user.id,
  ]);

  res.json({ message: 'Password updated successfully.' });
});

