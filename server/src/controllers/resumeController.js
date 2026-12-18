import { Resume } from '../models/Resume.js';

/**
 * GET /api/resumes
 * Lists all resumes belonging to the authenticated user.
 */
export async function getMyResumes(req, res, next) {
  try {
    const resumes = await Resume.find({ user: req.user._id }).sort({ updatedAt: -1 });
    res.json({ resumes });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/resumes/:id
 * Fetches a single resume owned by the authenticated user.
 */
export async function getResumeById(req, res, next) {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found.' });
    }

    if (resume.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied to this resume.' });
    }

    res.json({ resume });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/resumes
 * Saves a new resume in MongoDB.
 */
export async function createResume(req, res, next) {
  try {
    const {
      title = 'My Career Resume',
      personalInfo = {},
      skills = [],
      education = [],
      experience = [],
      projects = [],
    } = req.body;

    const resume = await Resume.create({
      user: req.user._id,
      title: String(title).trim() || 'My Career Resume',
      personalInfo,
      skills: Array.isArray(skills) ? skills.map((s) => String(s).trim()).filter(Boolean) : [],
      education,
      experience,
      projects,
    });

    res.status(201).json({
      message: 'Resume saved successfully.',
      resume,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/resumes/:id
 * Updates an existing resume owned by the authenticated user.
 */
export async function updateResume(req, res, next) {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found.' });
    }

    if (resume.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only update your own resumes.' });
    }

    const allowedFields = [
      'title',
      'personalInfo',
      'skills',
      'education',
      'experience',
      'projects',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        resume[field] = req.body[field];
      }
    }

    if (Array.isArray(resume.skills)) {
      resume.skills = resume.skills.map((s) => String(s).trim()).filter(Boolean);
    }

    await resume.save();
    res.json({
      message: 'Resume updated successfully.',
      resume,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/resumes/:id
 * Deletes a resume owned by the authenticated user.
 */
export async function deleteResume(req, res, next) {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found.' });
    }

    if (resume.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own resumes.' });
    }

    await resume.deleteOne();
    res.json({ message: 'Resume deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
