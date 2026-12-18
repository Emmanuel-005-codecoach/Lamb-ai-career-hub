import { Router } from 'express';
import {
  deleteInterviewSession,
  evaluateInterviewAnswer,
  generateInterviewQuestions,
  getAiStatus,
  getCareerRecommendations,
  getInterviewSessions,
  getResumeFeedback,
  getSkillSuggestions,
} from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/status', getAiStatus);

router.use(protect);
router.post('/recommendations', getCareerRecommendations);
router.post('/skill-suggestions', getSkillSuggestions);
router.post('/resume-feedback', getResumeFeedback);
router.post('/interview-questions', generateInterviewQuestions);
router.get('/interview-sessions', getInterviewSessions);
router.post('/interview-sessions/:sessionId/evaluate', evaluateInterviewAnswer);
router.delete('/interview-sessions/:sessionId', deleteInterviewSession);

export default router;
