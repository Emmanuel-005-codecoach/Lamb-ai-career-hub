import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { getJwtExpiresIn, getJwtSecret } from '../config/env.js';

const PASSWORD_RULES = {
  minLength: 8,
  uppercase: /[A-Z]/,
  lowercase: /[a-z]/,
  number: /\d/,
  special: /[!@#$%^&*(),.?":{}|<>]/,
};

/**
 * Enforces the password complexity rules carried over from the original LAMB registration flow.
 */
function validatePasswordStrength(password) {
  if (typeof password !== 'string' || password.length < PASSWORD_RULES.minLength) {
    return 'Password must be at least 8 characters long.';
  }
  if (
    !PASSWORD_RULES.uppercase.test(password) ||
    !PASSWORD_RULES.lowercase.test(password) ||
    !PASSWORD_RULES.number.test(password) ||
    !PASSWORD_RULES.special.test(password)
  ) {
    return 'Password must include uppercase letters, lowercase letters, digits, and special characters.';
  }
  return null;
}

function signToken(user) {
  return jwt.sign({ id: user._id.toString(), role: user.role }, getJwtSecret(), {
    expiresIn: getJwtExpiresIn(),
  });
}

/**
 * POST /api/auth/register
 * Registers a new student or recruiter account with bcrypt password hashing.
 */
export async function register(req, res, next) {
  try {
    const { fullName, email, password, role = 'student', headline = '', company = '' } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'Full name, email, and password are required.' });
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      password,
      role: role === 'recruiter' ? 'recruiter' : 'student',
      headline: headline.trim(),
      company: company.trim(),
    });

    const token = signToken(user);
    res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 * Authenticates a user by email and password and returns a signed JWT.
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    res.json({
      message: 'Login successful.',
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 */
export async function getCurrentUser(req, res) {
  res.json({ user: req.user.toJSON() });
}

/**
 * PUT /api/auth/password
 * Updates the authenticated user's password after verifying their current password.
 */
export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required.' });
    }

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}
