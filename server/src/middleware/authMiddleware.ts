import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthRequest } from '../types';

export const protect = (req: AuthRequest, res: Response, next: NextFunction): void => {
  let token: string | undefined;

  // Check if authorization header is present and starts with Bearer
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, token missing' });
    return;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_cryptopilot_jwt_token_key_12345') as { userId: string };
    
    // Attach userId to request object
    req.userId = decoded.userId;
    next();
  } catch (error) {
    console.error('JWT validation error:', error);
    res.status(401).json({ message: 'Not authorized, token invalid or expired' });
  }
};
