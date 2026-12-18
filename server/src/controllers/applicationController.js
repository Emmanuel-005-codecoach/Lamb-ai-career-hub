import { Application } from '../models/Application.js';
import { Job } from '../models/Job.js';
import { Resume } from '../models/Resume.js';

/**
 * POST /api/jobs/:id/apply
 * Allows an authenticated student to apply for an open job posting.
 */
export async function applyToJob(req, res, next) {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }
    if (job.status !== 'open') {
      return res.status(400).json({ message: 'This job is no longer accepting applications.' });
    }

    const { resumeId = null, coverNote = '' } = req.body;
    let verifiedResumeId = null;

    if (resumeId) {
      const resume = await Resume.findById(resumeId);
      if (!resume || resume.user.toString() !== req.user._id.toString()) {
        return res.status(400).json({ message: 'Selected resume is invalid or unavailable.' });
      }
      verifiedResumeId = resume._id;
    }

    const existing = await Application.findOne({ job: job._id, applicant: req.user._id });
    if (existing) {
      return res.status(409).json({ message: 'You have already applied to this job.' });
    }

    const application = await Application.create({
      job: job._id,
      applicant: req.user._id,
      resume: verifiedResumeId,
      coverNote: coverNote.trim(),
    });

    const populated = await Application.findById(application._id)
      .populate('job', 'title company location jobType salary')
      .populate('resume', 'title');

    res.status(201).json({
      message: 'Application submitted successfully.',
      application: populated,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/applications/me
 * Lists all applications submitted by the authenticated student.
 */
export async function getMyApplications(req, res, next) {
  try {
    const applications = await Application.find({ applicant: req.user._id })
      .populate('job', 'title company location jobType salary status')
      .populate('resume', 'title')
      .sort({ createdAt: -1 });

    res.json({ applications });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/jobs/:id/applications
 * Lists all applications for a specific job (recruiter job owner only).
 */
export async function getJobApplications(req, res, next) {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }

    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Only the recruiter who posted this job can view its applicants.',
      });
    }

    const applications = await Application.find({ job: job._id })
      .populate('applicant', 'fullName email headline location skills education projects')
      .populate('resume', 'title personalInfo skills education experience projects')
      .sort({ createdAt: -1 });

    res.json({ applications });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/applications/:id/status
 * Updates an application's pipeline status (recruiter job owner only).
 */
export async function updateApplicationStatus(req, res, next) {
  try {
    const { status } = req.body;
    const allowedStatuses = ['applied', 'shortlisted', 'interview', 'rejected', 'hired'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid application status value.' });
    }

    const application = await Application.findById(req.params.id).populate('job');
    if (!application || !application.job) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    if (application.job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Only the job owner can update applicant status.',
      });
    }

    application.status = status;
    await application.save();

    res.json({
      message: 'Application status updated.',
      application,
    });
  } catch (err) {
    next(err);
  }
}
