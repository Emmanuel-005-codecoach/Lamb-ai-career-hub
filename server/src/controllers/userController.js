import { User } from '../models/User.js';

/**
 * GET /api/users/profile
 * Returns the authenticated user's full editable profile.
 */
export async function getMyProfile(req, res) {
  res.json({ user: req.user.toJSON() });
}

/**
 * PUT /api/users/profile
 * Updates profile fields (headline, bio, skills, education, projects, etc.).
 * Role and email are intentionally excluded so users cannot escalate privileges.
 */
export async function updateMyProfile(req, res, next) {
  try {
    const allowedFields = [
      'fullName',
      'headline',
      'bio',
      'location',
      'phone',
      'company',
      'avatarUrl',
      'skills',
      'education',
      'projects',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Array.isArray(updates.skills)) {
      updates.skills = updates.skills
        .map((skill) => String(skill).trim())
        .filter(Boolean);
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.json({
      message: 'Profile updated successfully.',
      user: updatedUser.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/users/:id
 * Returns public profile details for community/applicant views.
 */
export async function getUserById(req, res, next) {
  try {
    const user = await User.findById(req.params.id).select(
      'fullName role headline bio location company avatarUrl skills education projects createdAt'
    );
    if (!user) {
      return res.status(404).json({ message: 'User profile not found.' });
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
}
