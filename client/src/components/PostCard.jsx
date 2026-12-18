import { useState } from 'react';
import { Link } from 'react-router-dom';

const CATEGORY_LABELS = {
  general: 'General',
  'career-tip': 'Career Tip',
  'job-share': 'Job Share',
  question: 'Question',
  achievement: 'Achievement',
};

/**
 * Reusable community feed post card with MongoDB-backed likes and comments.
 */
export default function PostCard({
  post,
  currentUser,
  onToggleLike,
  onAddComment,
  onDeletePost,
}) {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commenting, setCommenting] = useState(false);

  const isAuthor =
    currentUser && post.author && currentUser._id === post.author._id;

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setCommenting(true);
    try {
      await onAddComment(post._id, commentText.trim());
      setCommentText('');
      setShowComments(true);
    } finally {
      setCommenting(false);
    }
  };

  return (
    <div className="card shadow-sm border-0 mb-3 rounded-3">
      <div className="card-body p-4">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <div className="d-flex align-items-center gap-2">
            <img
              src={post.author?.avatarUrl || '/images/logo.png.jpeg'}
              alt={post.author?.fullName || 'Member'}
              width="42"
              height="42"
              className="rounded-circle object-fit-contain bg-white p-1 border"
            />
            <div>
              <h6 className="fw-bold mb-0">{post.author?.fullName || 'LAMB Member'}</h6>
              <small className="text-muted">
                {post.author?.headline || post.author?.company || post.author?.role} •{' '}
                {new Date(post.createdAt).toLocaleDateString()}
              </small>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <span className="badge my-badge text-dark">
              {CATEGORY_LABELS[post.category] || post.category}
            </span>
            {isAuthor && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={() => onDeletePost(post._id)}
              >
                Delete
              </button>
            )}
          </div>
        </div>

        <p className="mt-3 mb-2" style={{ whiteSpace: 'pre-line' }}>
          {post.content}
        </p>

        {Array.isArray(post.tags) && post.tags.length > 0 && (
          <div className="d-flex flex-wrap gap-1 mb-3">
            {post.tags.map((tag) => (
              <span key={tag} className="badge text-bg-light border text-secondary">
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="d-flex flex-wrap gap-2 pt-2 border-top">
          {currentUser ? (
            <button
              type="button"
              className={`btn btn-sm ${
                post.likedByMe ? 'btn-primary' : 'btn-outline-primary'
              }`}
              onClick={() => onToggleLike(post._id)}
            >
              ❤️ {post.likedByMe ? 'Liked' : 'Like'} ({post.likesCount ?? 0})
            </button>
          ) : (
            <Link to="/login" className="btn btn-outline-primary btn-sm">
              ❤️ Like ({post.likesCount ?? 0})
            </Link>
          )}

          <button
            type="button"
            className={`btn btn-sm ${
              showComments ? 'btn-secondary' : 'btn-outline-secondary'
            }`}
            onClick={() => setShowComments((prev) => !prev)}
          >
            💬 Comments ({post.commentsCount ?? post.comments?.length ?? 0})
          </button>
        </div>

        {showComments && (
          <div className="mt-3 pt-3 border-top">
            {Array.isArray(post.comments) && post.comments.length > 0 ? (
              <div className="mb-3 d-flex flex-column gap-2">
                {post.comments.map((comment) => (
                  <div key={comment._id} className="bg-light rounded p-2 px-3">
                    <div className="d-flex justify-content-between align-items-center">
                      <strong className="small">
                        {comment.author?.fullName || 'Member'}
                      </strong>
                      <small className="text-muted">
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </small>
                    </div>
                    <p className="mb-0 small mt-1">{comment.text}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted small mb-3">No comments yet. Start the discussion!</p>
            )}

            {currentUser ? (
              <form onSubmit={handleCommentSubmit} className="d-flex gap-2">
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Write a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={commenting || !commentText.trim()}
                >
                  {commenting ? '...' : 'Reply'}
                </button>
              </form>
            ) : (
              <Link to="/login" className="small text-decoration-none">
                Log in to add a comment
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
