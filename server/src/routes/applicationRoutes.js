import { Router } from 'express';
import {
  getMyApplications,
  updateApplicationStatus,
} from '../controllers/applicationController.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.get('/me', protect, authorize('student'), getMyApplications);
router.patch('/:id/status', protect, authorize('recruiter'), updateApplicationStatus);

export default router;
