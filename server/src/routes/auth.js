import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import { config } from '../config.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';

const router = Router();

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email'));

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(50),
  email,
  // bcrypt only uses the first 72 bytes of a password
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .refine((p) => Buffer.byteLength(p) <= 72, 'Password is too long'),
});

const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

function session(user) {
  const token = jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: '1d' });
  return { token, user: { id: user.id, name: user.name, email: user.email } };
}

router.post('/register', async (req, res) => {
  const { name, email, password } = registerSchema.parse(req.body ?? {});
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const user = await User.create({ name, email, passwordHash });
    res.status(201).json(session(user));
  } catch (err) {
    // 11000 = duplicate key on the unique email index
    if (err.code === 11000) throw new HttpError(409, 'Email is already registered');
    throw err;
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body ?? {});
  const user = await User.findOne({ email });
  // Same message for both cases, so it does not reveal which emails exist
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Incorrect email or password');
  }
  res.json(session(user));
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw new HttpError(401, 'User no longer exists');
  res.json({ user: { id: user.id, name: user.name, email: user.email } });
});

export default router;
