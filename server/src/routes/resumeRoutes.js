import { Router } from 'express';
import {
  createResume,
  deleteResume,
  getMyResumes,
  getResumeById,
  updateResume,
} from '../controllers/resumeController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/', getMyResumes);
router.post('/', createResume);
router.get('/:id', getResumeById);
router.put('/:id', updateResume);
router.delete('/:id', deleteResume);

export default router;
