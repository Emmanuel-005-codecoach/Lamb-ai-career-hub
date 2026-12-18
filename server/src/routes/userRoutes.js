import { Router } from 'express';
import { getMyProfile, getUserById, updateMyProfile } from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/profile', protect, getMyProfile);
router.put('/profile', protect, updateMyProfile);
router.get('/:id', getUserById);

export default router;
