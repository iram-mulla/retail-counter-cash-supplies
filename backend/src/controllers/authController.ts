import { Request, Response, NextFunction } from 'express';
import { User } from '../models/User';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/jwt';
import { ENV } from '../config/env';
import { timingSafeEqual } from 'crypto';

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

    const token = signToken({
      userId: newUser._id.toString(),
      role: newUser.role,
      email: newUser.email,
    });

    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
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

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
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

export const logout = async (req: Request, res: Response): Promise<void> => {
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
      { new: true, runValidators: true }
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
