import { Request, Response, NextFunction } from 'express';
import { User, hashPassword } from '../models/User';
import { EmailActionToken, EmailActionPurpose, IEmailActionToken } from '../models/EmailActionToken';
import { signToken, setAuthCookie, clearAuthCookie, verifyToken, extractBearerToken } from '../utils/jwt';
import { ENV } from '../config/env';
import { timingSafeEqual } from 'crypto';
import {
  createAndSendEmailAction,
  hashEmailActionToken,
  isEmailTransportAvailable,
} from '../services/email/emailService';

const genericEmailRequestMessage =
  'If an account needs this action, a local email preview will be written to the backend logs.';

const invalidEmailActionMessage = 'This link is invalid, expired, or has already been used.';

async function consumeEmailActionToken(
  token: string,
  purpose: EmailActionPurpose
): Promise<IEmailActionToken | null> {
  return EmailActionToken.findOneAndUpdate(
    {
      tokenHash: hashEmailActionToken(token),
      purpose,
      expiresAt: { $gt: new Date() },
      usedAt: null,
    },
    { $set: { usedAt: new Date() } },
    { returnDocument: 'after' }
  );
}

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, email, password, companyName, phone, country, state, city, postalCode, businessAddress, gstin } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
      return;
    }

    const newUser = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: 'customer',
      companyName,
      phone,
      country,
      state,
      city,
      postalCode,
      businessAddress,
      gstin,
    });

    let verificationEmailPreviewed = false;
    if (isEmailTransportAvailable()) {
      await createAndSendEmailAction(newUser._id, newUser.email, 'verify_email');
      verificationEmailPreviewed = true;
    }

    const token = signToken({
      userId: newUser._id.toString(),
      role: newUser.role,
      email: newUser.email,
      tokenVersion: newUser.tokenVersion ?? 0,
    });

    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      message: verificationEmailPreviewed
        ? 'Registration successful. A local mock verification message was written to the backend logs; no email was delivered.'
        : 'Registration successful, but email delivery is not configured. Verification instructions were not sent.',
      verificationEmailPreviewed,
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        emailVerified: newUser.emailVerified,
        role: newUser.role,
        companyName: newUser.companyName,
        phone: newUser.phone,
        country: newUser.country,
        state: newUser.state,
        city: newUser.city,
        postalCode: newUser.postalCode,
        businessAddress: newUser.businessAddress,
        gstin: newUser.gstin,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password +tokenVersion');
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
      return;
    }

    const token = signToken({
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
      tokenVersion: user.tokenVersion ?? 0,
    });

    setAuthCookie(res, token);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        role: user.role,
        companyName: user.companyName,
        phone: user.phone,
        country: user.country,
        state: user.state,
        city: user.city,
        postalCode: user.postalCode,
        businessAddress: user.businessAddress,
        gstin: user.gstin,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const verifyEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const action = await consumeEmailActionToken(req.body.token, 'verify_email');
    if (!action) {
      res.status(400).json({ success: false, message: invalidEmailActionMessage });
      return;
    }

    const user = await User.findByIdAndUpdate(
      action.userId,
      { $set: { emailVerified: true } },
      { returnDocument: 'after' }
    );
    if (!user) {
      res.status(400).json({ success: false, message: invalidEmailActionMessage });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Email address verified.',
      user: { id: user._id, email: user.email, emailVerified: user.emailVerified },
    });
  } catch (error) {
    next(error);
  }
};

export const resendVerificationEmail = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!isEmailTransportAvailable()) {
      res.status(503).json({ success: false, message: 'Email delivery is not configured.' });
      return;
    }

    const user = await User.findOne({ email: String(req.body.email).toLowerCase() });
    if (user && !user.emailVerified) {
      await createAndSendEmailAction(user._id, user.email, 'verify_email');
    }

    res.status(202).json({ success: true, message: genericEmailRequestMessage });
  } catch (error) {
    next(error);
  }
};

export const requestPasswordReset = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!isEmailTransportAvailable()) {
      res.status(503).json({ success: false, message: 'Email delivery is not configured.' });
      return;
    }

    const user = await User.findOne({ email: String(req.body.email).toLowerCase() });
    if (user) {
      await createAndSendEmailAction(user._id, user.email, 'password_reset');
    }

    res.status(202).json({ success: true, message: genericEmailRequestMessage });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const action = await consumeEmailActionToken(req.body.token, 'password_reset');
    if (!action) {
      res.status(400).json({ success: false, message: invalidEmailActionMessage });
      return;
    }

    const passwordHash = await hashPassword(req.body.password);
    const user = await User.findByIdAndUpdate(
      action.userId,
      { $set: { password: passwordHash }, $inc: { tokenVersion: 1 } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!user) {
      res.status(400).json({ success: false, message: invalidEmailActionMessage });
      return;
    }

    await EmailActionToken.updateMany(
      { userId: user._id, purpose: 'password_reset', usedAt: null },
      { $set: { usedAt: new Date() } }
    );

    res.status(200).json({ success: true, message: 'Password reset. Please sign in again.' });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  // Revoke both the explicit Bearer token (mobile/API clients) and the
  // httpOnly cookie when two distinct credentials are supplied, then clear the
  // cookie. Invalid/expired/already-revoked tokens never block logout, so the
  // endpoint remains idempotent.
  const bearerToken = extractBearerToken(req.headers.authorization);
  const cookieToken = req.cookies?.token;
  const tokens = Array.from(new Set([bearerToken, cookieToken].filter((t): t is string => Boolean(t))));

  for (const token of tokens) {
    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (error) {
      // Expired, malformed, or already-revoked token: still clear the cookie.
      if (!(error instanceof Error && (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError'))) {
        console.error('[auth.logout] token verification failed');
      }
      continue;
    }

    try {
      await User.updateOne(
        { _id: decoded.userId, tokenVersion: decoded.tokenVersion ?? 0 },
        { $inc: { tokenVersion: 1 } }
      );
    } catch {
      // DB revocation failures are logged server-side without leaking details.
      console.error('[auth.logout] token revocation failed');
    }
  }

  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

export const getMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        role: user.role,
        companyName: user.companyName,
        phone: user.phone,
        country: user.country,
        state: user.state,
        city: user.city,
        postalCode: user.postalCode,
        businessAddress: user.businessAddress,
        gstin: user.gstin,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const allowedFields = [
      'name',
      'companyName',
      'phone',
      'country',
      'state',
      'city',
      'postalCode',
      'businessAddress',
      'gstin',
    ] as const;

    const updates: Record<string, string> = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] =
          field === 'gstin' ? String(req.body[field]).trim().toUpperCase() : String(req.body[field]).trim();
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updatedUser) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        emailVerified: updatedUser.emailVerified,
        role: updatedUser.role,
        companyName: updatedUser.companyName,
        phone: updatedUser.phone,
        country: updatedUser.country,
        state: updatedUser.state,
        city: updatedUser.city,
        postalCode: updatedUser.postalCode,
        businessAddress: updatedUser.businessAddress,
        gstin: updatedUser.gstin,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Programmatic bootstrap admin utility
export const seedAdmin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, email, password, setupSecret } = req.body;

    if (!ENV.ADMIN_SETUP_SECRET || ENV.ADMIN_SETUP_SECRET.length < 32) {
      res.status(503).json({ success: false, message: 'Administrator provisioning is not configured.' });
      return;
    }

    const submittedSecret = Buffer.from(setupSecret);
    const configuredSecret = Buffer.from(ENV.ADMIN_SETUP_SECRET);
    if (
      submittedSecret.length !== configuredSecret.length ||
      !timingSafeEqual(submittedSecret, configuredSecret)
    ) {
      res.status(403).json({
        success: false,
        message: 'Invalid setup secret key. Admin provisioning denied.',
      });
      return;
    }

    const existingAdmin = await User.exists({ role: 'admin' });
    if (existingAdmin) {
      res.status(409).json({ success: false, message: 'An administrator account has already been provisioned.' });
      return;
    }

    const admin = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: 'admin',
      companyName: 'Platform Administrator',
    });
    res.status(200).json({
      success: true,
      message: 'Administrator account configured successfully.',
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
};
