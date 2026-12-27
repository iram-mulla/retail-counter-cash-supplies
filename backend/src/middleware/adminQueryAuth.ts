import { Request, Response, NextFunction } from 'express';
import { authenticate, requireAdmin } from './authMiddleware';

export function requireAdminForQuery(
  shouldRequireAdmin: (req: Request) => boolean
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!shouldRequireAdmin(req)) {
      next();
      return;
    }

    authenticate(req, res, () => requireAdmin(req, res, next));
  };
}
