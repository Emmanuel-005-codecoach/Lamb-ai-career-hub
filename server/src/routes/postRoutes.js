import { Router } from 'express';
import {
  addCommentToPost,
  createPost,
  deletePost,
  getPosts,
  toggleLikePost,
} from '../controllers/postController.js';
import { optionalAuth, protect } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, getPosts);
router.post('/', protect, createPost);
router.post('/:id/like', protect, toggleLikePost);
router.post('/:id/comments', protect, addCommentToPost);
router.delete('/:id', protect, deletePost);

export default router;
