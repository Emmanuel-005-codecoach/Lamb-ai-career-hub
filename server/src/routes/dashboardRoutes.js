import { Router } from 'express';
import { getDashboardData } from '../controllers/dashboardController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, getDashboardData);

export default router;
