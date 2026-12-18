import { Post } from '../models/Post.js';

function formatPost(post, currentUserId) {
  const plain = post.toObject ? post.toObject() : post;
  const likes = Array.isArray(plain.likes) ? plain.likes : [];
  return {
    ...plain,
    likesCount: likes.length,
    commentsCount: Array.isArray(plain.comments) ? plain.comments.length : 0,
    likedByMe: currentUserId
      ? likes.some((id) => id.toString() === currentUserId.toString())
      : false,
  };
}

/**
 * GET /api/posts
 * Fetches community feed posts sorted newest first with optional search/category filter.
 */
export async function getPosts(req, res, next) {
  try {
    const { search, category } = req.query;
    const filter = {};

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.content = { $regex: escaped, $options: 'i' };
    }

    const posts = await Post.find(filter)
      .populate('author', 'fullName role headline company avatarUrl')
      .populate('comments.author', 'fullName role headline avatarUrl')
      .sort({ createdAt: -1 });

    const formatted = posts.map((post) => formatPost(post, req.user?._id));
    res.json({ posts: formatted });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/posts
 * Creates a new community post for the authenticated user.
 */
export async function createPost(req, res, next) {
  try {
    const { content, category = 'general', tags = [] } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Post content cannot be empty.' });
    }

    const normalizedTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean)
      : String(tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

    const post = await Post.create({
      author: req.user._id,
      content: content.trim(),
      category,
      tags: normalizedTags,
    });

    const populated = await Post.findById(post._id)
      .populate('author', 'fullName role headline company avatarUrl')
      .populate('comments.author', 'fullName role headline avatarUrl');

    res.status(201).json({
      message: 'Post published.',
      post: formatPost(populated, req.user._id),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/posts/:id/like
 * Toggles the authenticated user's like on a post.
 */
export async function toggleLikePost(req, res, next) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const userId = req.user._id.toString();
    const alreadyLiked = post.likes.some((id) => id.toString() === userId);

    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== userId);
    } else {
      post.likes.push(req.user._id);
    }

    await post.save();
    const populated = await Post.findById(post._id)
      .populate('author', 'fullName role headline company avatarUrl')
      .populate('comments.author', 'fullName role headline avatarUrl');

    res.json({
      post: formatPost(populated, req.user._id),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/posts/:id/comments
 * Appends a comment from the authenticated user to a post.
 */
export async function addCommentToPost(req, res, next) {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text cannot be empty.' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    post.comments.push({
      author: req.user._id,
      text: text.trim(),
    });
    await post.save();

    const populated = await Post.findById(post._id)
      .populate('author', 'fullName role headline company avatarUrl')
      .populate('comments.author', 'fullName role headline avatarUrl');

    res.status(201).json({
      message: 'Comment added.',
      post: formatPost(populated, req.user._id),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/posts/:id
 * Deletes a post (author only).
 */
export async function deletePost(req, res, next) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own posts.' });
    }

    await post.deleteOne();
    res.json({ message: 'Post deleted.' });
  } catch (err) {
    next(err);
  }
}
