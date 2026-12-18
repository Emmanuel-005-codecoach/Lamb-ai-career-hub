import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import PostCard from '../components/PostCard.jsx';
import StatusAlert from '../components/StatusAlert.jsx';

/**
 * Community Feed page migrated from feed.html and powered by MongoDB (/api/posts).
 */
export default function FeedPage() {
  const { user, isAuthenticated } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [content, setContent] = useState('');
  const [category, setCategory] = useState('general');
  const [tags, setTags] = useState('');
  const [posting, setPosting] = useState(false);

  const [searchFilter, setSearchFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (searchFilter.trim()) params.set('search', searchFilter.trim());
      if (categoryFilter && categoryFilter !== 'all') params.set('category', categoryFilter);

      const res = await apiRequest(`/posts?${params.toString()}`);
      setPosts(res.posts || []);
    } catch (err) {
      setError(err.message || 'Unable to load community feed.');
    } finally {
      setLoading(false);
    }
  }, [searchFilter, categoryFilter]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    setError('');
    if (!content.trim()) {
      setError("Please share what's on your mind before posting!");
      return;
    }

    setPosting(true);
    try {
      const res = await apiRequest('/posts', {
        method: 'POST',
        body: JSON.stringify({
          content: content.trim(),
          category,
          tags: tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });
      setPosts((prev) => [res.post, ...prev]);
      setContent('');
      setTags('');
    } catch (err) {
      setError(err.message || 'Failed to publish post.');
    } finally {
      setPosting(false);
    }
  };

  const handleToggleLike = async (postId) => {
    try {
      const res = await apiRequest(`/posts/${postId}/like`, { method: 'POST' });
      setPosts((prev) => prev.map((p) => (p._id === postId ? res.post : p)));
    } catch (err) {
      setError(err.message || 'Could not update like.');
    }
  };

  const handleAddComment = async (postId, text) => {
    try {
      const res = await apiRequest(`/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      setPosts((prev) => prev.map((p) => (p._id === postId ? res.post : p)));
    } catch (err) {
      setError(err.message || 'Could not add comment.');
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await apiRequest(`/posts/${postId}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p._id !== postId));
    } catch (err) {
      setError(err.message || 'Could not delete post.');
    }
  };

  const firstName = user?.fullName?.split(' ')[0];

  return (
    <section className="py-4">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-9">
            {/* Composer Card preserving feed.html greeting */}
            <div className="card shadow-sm border-0 mb-4 rounded-4">
              <div className="card-body p-4">
                {isAuthenticated ? (
                  <>
                    <h2 className="welcome-message fw-light mb-2">
                      Welcome Back {firstName} 👋
                    </h2>
                    <h5 className="fw-bold">What&apos;s on your mind?</h5>
                    <form onSubmit={handleCreatePost}>
                      <textarea
                        className="form-control my-3"
                        rows="3"
                        placeholder="Share a career tip, internship update, or question..."
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                      />
                      <div className="row g-2 align-items-center">
                        <div className="col-sm-4">
                          <select
                            className="form-select form-select-sm"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                          >
                            <option value="general">General</option>
                            <option value="career-tip">Career Tip</option>
                            <option value="job-share">Job Share</option>
                            <option value="question">Question</option>
                            <option value="achievement">Achievement</option>
                          </select>
                        </div>
                        <div className="col-sm-5">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Tags (comma-separated)"
                            value={tags}
                            onChange={(e) => setTags(e.target.value)}
                          />
                        </div>
                        <div className="col-sm-3 d-grid">
                          <button
                            type="submit"
                            className="btn btn-primary btn-sm"
                            disabled={posting}
                          >
                            {posting ? 'Posting...' : 'Post'}
                          </button>
                        </div>
                      </div>
                    </form>
                  </>
                ) : (
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                    <div>
                      <h5 className="fw-bold mb-1">LAMB Community Feed</h5>
                      <p className="text-muted mb-0">
                        Sign in to share updates, like posts, and join career discussions.
                      </p>
                    </div>
                    <Link to="/login" className="btn btn-primary">
                      Login to Post
                    </Link>
                  </div>
                )}
              </div>
            </div>

            <StatusAlert message={error} onClose={() => setError('')} />

            {/* Feed Filters */}
            <div className="row g-2 mb-4">
              <div className="col-md-8">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search community discussions..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                />
              </div>
              <div className="col-md-4">
                <select
                  className="form-select"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  <option value="career-tip">Career Tips</option>
                  <option value="job-share">Job Shares</option>
                  <option value="question">Questions</option>
                  <option value="achievement">Achievements</option>
                  <option value="general">General</option>
                </select>
              </div>
            </div>

            {/* Posts List */}
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status" />
                <p className="text-muted mt-2">Loading community feed...</p>
              </div>
            ) : posts.length === 0 ? (
              <div className="card border-0 shadow-sm text-center py-5">
                <div className="card-body">
                  <h5 className="fw-bold mb-2">No posts yet</h5>
                  <p className="text-muted mb-0">
                    Be the first to share a career tip or milestone with the LAMB community!
                  </p>
                </div>
              </div>
            ) : (
              posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  currentUser={user}
                  onToggleLike={handleToggleLike}
                  onAddComment={handleAddComment}
                  onDeletePost={handleDeletePost}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
