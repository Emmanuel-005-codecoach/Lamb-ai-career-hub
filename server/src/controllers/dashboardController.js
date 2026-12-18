import { Job } from '../models/Job.js';
import { Application } from '../models/Application.js';
import { Post } from '../models/Post.js';
import { Resume } from '../models/Resume.js';
import { InterviewSession } from '../models/InterviewSession.js';

/**
 * GET /api/dashboard
 * Returns role-tailored metrics and recent activity from MongoDB.
 */
export async function getDashboardData(req, res, next) {
  try {
    const userId = req.user._id;

    if (req.user.role === 'recruiter') {
      const myJobs = await Job.find({ postedBy: userId }).sort({ createdAt: -1 }).lean();
      const jobIds = myJobs.map((j) => j._id);

      const [applications, postsCount, openJobsCount] = await Promise.all([
        Application.find({ job: { $in: jobIds } })
          .populate('job', 'title company location')
          .populate('applicant', 'fullName email headline skills')
          .sort({ createdAt: -1 })
          .lean(),
        Post.countDocuments({ author: userId }),
        Job.countDocuments({ postedBy: userId, status: 'open' }),
      ]);

      const appCountMap = new Map();
      for (const app of applications) {
        const key = app.job?._id?.toString();
        if (key) {
          appCountMap.set(key, (appCountMap.get(key) || 0) + 1);
        }
      }

      const jobsWithCounts = myJobs.map((job) => ({
        ...job,
        applicantsCount: appCountMap.get(job._id.toString()) || 0,
      }));

      return res.json({
        role: 'recruiter',
        stats: {
          postedJobsCount: myJobs.length,
          openJobsCount,
          totalApplicationsCount: applications.length,
          shortlistedCount: applications.filter((a) =>
            ['shortlisted', 'interview', 'hired'].includes(a.status)
          ).length,
          postsCount,
        },
        myJobs: jobsWithCounts,
        recentApplications: applications.slice(0, 6),
      });
    }

    // Student dashboard
    const [applications, resumesCount, postsCount, interviewSessionsCount, openJobs] =
      await Promise.all([
        Application.find({ applicant: userId })
          .populate('job', 'title company location jobType salary status')
          .sort({ createdAt: -1 })
          .lean(),
        Resume.countDocuments({ user: userId }),
        Post.countDocuments({ author: userId }),
        InterviewSession.countDocuments({ user: userId }),
        Job.find({ status: 'open' }).sort({ createdAt: -1 }).limit(12).lean(),
      ]);

    const userSkills = new Set((req.user.skills || []).map((s) => s.toLowerCase()));
    const appliedIds = new Set(
      applications.map((a) => a.job?._id?.toString()).filter(Boolean)
    );

    const recommendedJobs = openJobs
      .filter((job) => !appliedIds.has(job._id.toString()))
      .map((job) => {
        const matchCount = (job.skills || []).filter((s) =>
          userSkills.has(s.toLowerCase())
        ).length;
        return { ...job, matchCount };
      })
      .sort((a, b) => b.matchCount - a.matchCount)
      .slice(0, 4);

    res.json({
      role: 'student',
      stats: {
        applicationsCount: applications.length,
        resumesCount,
        postsCount,
        interviewSessionsCount,
        openJobsCount: openJobs.length,
      },
      recentApplications: applications.slice(0, 5),
      recommendedJobs,
    });
  } catch (err) {
    next(err);
  }
}
