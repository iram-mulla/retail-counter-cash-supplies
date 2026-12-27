import { Request, Response, NextFunction } from 'express';
import { verifyToken, extractBearerToken, TokenPayload } from '../utils/jwt';
import { User } from '../models/User';

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

const invalidSessionMessage = 'Invalid or expired authentication session. Please log in again.';

function authenticateRequest(required: boolean) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const token = req.cookies?.token || extractBearerToken(req.headers.authorization);

    if (!token) {
      if (!required) {
        next();
        return;
      }
      res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
      return;
    }

    let decoded: TokenPayload;
    try {
      decoded = verifyToken(token);
    } catch {
      res.status(401).json({ success: false, message: invalidSessionMessage });
      return;
    }

    void User.findById(decoded.userId)
      .select('+tokenVersion')
      .then((user) => {
        if (!user || (decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
          res.status(401).json({ success: false, message: invalidSessionMessage });
          return;
        }

        // Authorization uses the live database role/email rather than stale JWT
        // claims so an admin demotion takes effect immediately without requiring
        // a tokenVersion bump or a full session migration.
        req.user = { ...decoded, role: user.role, email: user.email };
        next();
      })
      .catch(next);
  };
}

export const authenticate = authenticateRequest(true);
export const optionalAuthenticate = authenticateRequest(false);

export const requireAdmin = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({
      success: false,
      message: 'Access denied. Administrator privileges required.',
    });
    return;
  }
  next();
};
