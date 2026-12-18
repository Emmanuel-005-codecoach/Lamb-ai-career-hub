import { Router } from 'express';
import {
  createJob,
  deleteJob,
  getJobById,
  getJobs,
  updateJob,
} from '../controllers/jobController.js';
import {
  applyToJob,
  getJobApplications,
} from '../controllers/applicationController.js';
import { authorize, optionalAuth, protect } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, getJobs);
router.post('/', protect, authorize('recruiter'), createJob);
router.get('/:id', optionalAuth, getJobById);
router.put('/:id', protect, authorize('recruiter'), updateJob);
router.delete('/:id', protect, authorize('recruiter'), deleteJob);

// Job-scoped application routes
router.post('/:id/apply', protect, authorize('student'), applyToJob);
router.get('/:id/applications', protect, authorize('recruiter'), getJobApplications);

export default router;
