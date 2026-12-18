import { Job } from '../models/Job.js';
import { Application } from '../models/Application.js';

/**
 * Escapes special regex characters in user-supplied search strings.
 */
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/jobs
 * Lists jobs with optional search, location, jobType, status, and recruiter mine=true filters.
 */
export async function getJobs(req, res, next) {
  try {
    const { search, location, jobType, status, mine } = req.query;
    const filter = {};

    if (mine === 'true') {
      if (!req.user) {
        return res.status(401).json({ message: 'Authentication required to view your posted jobs.' });
      }
      filter.postedBy = req.user._id;
    } else if (status && status !== 'all') {
      filter.status = status;
    } else if (!status) {
      filter.status = 'open';
    }

    if (location && location !== 'All' && location !== 'Location') {
      filter.location = { $regex: escapeRegex(location), $options: 'i' };
    }

    if (jobType && jobType !== 'All' && jobType !== 'Job Type') {
      filter.jobType = jobType;
    }

    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { title: rx },
        { company: rx },
        { description: rx },
        { location: rx },
        { skills: rx },
      ];
    }

    const jobs = await Job.find(filter)
      .populate('postedBy', 'fullName company headline')
      .sort({ createdAt: -1 })
      .lean();

    const jobIds = jobs.map((j) => j._id);
    const counts = await Application.aggregate([
      { $match: { job: { $in: jobIds } } },
      { $group: { _id: '$job', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

    let appliedJobIds = new Set();
    if (req.user && req.user.role === 'student') {
      const myApps = await Application.find({
        job: { $in: jobIds },
        applicant: req.user._id,
      }).select('job');
      appliedJobIds = new Set(myApps.map((a) => a.job.toString()));
    }

    const enriched = jobs.map((job) => ({
      ...job,
      applicantsCount: countMap.get(job._id.toString()) || 0,
      hasApplied: appliedJobIds.has(job._id.toString()),
    }));

    res.json({ jobs: enriched });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/jobs/:id
 * Returns full details for a single job, applicant count, and current student's application if any.
 */
export async function getJobById(req, res, next) {
  try {
    const job = await Job.findById(req.params.id)
      .populate('postedBy', 'fullName company headline location')
      .lean();

    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }

    const applicantsCount = await Application.countDocuments({ job: job._id });
    let myApplication = null;

    if (req.user && req.user.role === 'student') {
      myApplication = await Application.findOne({
        job: job._id,
        applicant: req.user._id,
      }).lean();
    }

    res.json({
      job: {
        ...job,
        applicantsCount,
        hasApplied: Boolean(myApplication),
      },
      myApplication,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/jobs
 * Creates a new job posting (recruiter only).
 */
export async function createJob(req, res, next) {
  try {
    const {
      title,
      company,
      location,
      jobType,
      salary = 'Competitive',
      description,
      requirements = [],
      skills = [],
    } = req.body;

    if (!title || !company || !location || !jobType || !description) {
      return res.status(400).json({
        message: 'Title, company, location, job type, and description are required.',
      });
    }

    const normalizeList = (val) =>
      Array.isArray(val)
        ? val.map((item) => String(item).trim()).filter(Boolean)
        : String(val || '')
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean);

    const job = await Job.create({
      title: title.trim(),
      company: company.trim(),
      location: location.trim(),
      jobType,
      salary: salary.trim() || 'Competitive',
      description: description.trim(),
      requirements: normalizeList(requirements),
      skills: normalizeList(skills),
      postedBy: req.user._id,
    });

    const populated = await Job.findById(job._id).populate('postedBy', 'fullName company headline');
    res.status(201).json({
      message: 'Job posted successfully.',
      job: populated,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/jobs/:id
 * Updates a job posting (recruiter owner only).
 */
export async function updateJob(req, res, next) {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }

    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only edit jobs that you posted.' });
    }

    const allowedFields = [
      'title',
      'company',
      'location',
      'jobType',
      'salary',
      'description',
      'requirements',
      'skills',
      'status',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        job[field] = req.body[field];
      }
    }

    await job.save();
    const populated = await Job.findById(job._id).populate('postedBy', 'fullName company headline');
    res.json({
      message: 'Job updated successfully.',
      job: populated,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/jobs/:id
 * Deletes a job posting and its applications (recruiter owner only).
 */
export async function deleteJob(req, res, next) {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }

    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete jobs that you posted.' });
    }

    await Application.deleteMany({ job: job._id });
    await job.deleteOne();

    res.json({ message: 'Job deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
