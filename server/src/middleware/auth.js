import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from './errors.js';

// Reads "Authorization: Bearer <token>" and sets req.userId.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Authentication required');
  }
  try {
    req.userId = jwt.verify(token, config.jwtSecret).sub;
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
  next();
}
