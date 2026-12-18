import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusAlert from '../components/StatusAlert.jsx';

const STATUS_BADGE = {
  applied: 'secondary',
  shortlisted: 'info',
  interview: 'warning',
  rejected: 'danger',
  hired: 'success',
};

/**
 * Role-aware Dashboard connected to GET /api/dashboard.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/dashboard');
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
        <p className="text-muted mt-3">Loading your dashboard...</p>
      </div>
    );
  }

  const firstName = user?.fullName?.split(' ')[0] || 'there';
  const isRecruiter = user?.role === 'recruiter';
  const stats = data?.stats || {};

  return (
    <section className="py-4">
      <div className="container">
        <div className="card border-0 shadow-sm mb-4 rounded-4">
          <div className="card-body p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <h2 className="welcome-message fw-bold mb-1">
                Welcome Back, {firstName} 👋
              </h2>
              <p className="text-muted mb-0">
                {isRecruiter
                  ? `Recruiter Workspace${user?.company ? ` • ${user.company}` : ''}`
                  : user?.headline || 'Student & Fresher Career Workspace'}
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              {isRecruiter ? (
                <>
                  <Link to="/jobs?post=true" className="btn btn-primary">
                    + Post New Job
                  </Link>
                  <Link to="/feed" className="btn btn-outline-primary">
                    Community Feed
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/jobs" className="btn btn-primary">
                    Browse Jobs
                  </Link>
                  <Link to="/resume" className="btn btn-outline-primary">
                    Resume Builder
                  </Link>
                  <Link to="/ai-assistant" className="btn btn-outline-dark">
                    AI Assistant
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        <StatusAlert message={error} onClose={() => setError('')} />

        {/* Stats Row */}
        <div className="row g-3 mb-4">
          {isRecruiter ? (
            <>
              <div className="col-6 col-lg-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body">
                    <small className="text-muted">Posted Jobs</small>
                    <h3 className="fw-bold mt-1 mb-0">{stats.postedJobsCount ?? 0}</h3>
                  </div>
                </div>
              </div>
              <div className="col-6 col-lg-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body">
                    <small className="text-muted">Open Positions</small>
                    <h3 className="fw-bold mt-1 mb-0 text-primary">
                      {stats.openJobsCount ?? 0}
                    </h3>
                  </div>
                </div>
              </div>
              <div className="col-6 col-lg-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body">
                    <small className="text-muted">Total Applicants</small>
                    <h3 className="fw-bold mt-1 mb-0">{stats.totalApplicationsCount ?? 0}</h3>
                  </div>
                </div>
              </div>
              <div className="col-6 col-lg-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body">
                    <small className="text-muted">Shortlisted / Hired</small>
                    <h3 className="fw-bold mt-1 mb-0 text-success">
                      {stats.shortlistedCount ?? 0}
                    </h3>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="col-6 col-lg-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body">
                    <small className="text-muted">My Applications</small>
                    <h3 className="fw-bold mt-1 mb-0 text-primary">
                      {stats.applicationsCount ?? 0}
                    </h3>
                  </div>
                </div>
              </div>
              <div className="col-6 col-lg-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body">
                    <small className="text-muted">Saved Resumes</small>
                    <h3 className="fw-bold mt-1 mb-0">{stats.resumesCount ?? 0}</h3>
                  </div>
                </div>
              </div>
              <div className="col-6 col-lg-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body">
                    <small className="text-muted">Interview Sessions</small>
                    <h3 className="fw-bold mt-1 mb-0">{stats.interviewSessionsCount ?? 0}</h3>
                  </div>
                </div>
              </div>
              <div className="col-6 col-lg-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body">
                    <small className="text-muted">Community Posts</small>
                    <h3 className="fw-bold mt-1 mb-0">{stats.postsCount ?? 0}</h3>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Role-specific panels */}
        {isRecruiter ? (
          <div className="row g-4">
            <div className="col-lg-6">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body p-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold mb-0">Your Job Postings</h5>
                    <Link to="/jobs?mine=true" className="small text-decoration-none">
                      Manage all
                    </Link>
                  </div>
                  {data?.myJobs?.length > 0 ? (
                    <div className="list-group list-group-flush">
                      {data.myJobs.map((job) => (
                        <Link
                          key={job._id}
                          to={`/jobs/${job._id}`}
                          className="list-group-item list-group-item-action px-0 d-flex justify-content-between align-items-center"
                        >
                          <div>
                            <div className="fw-semibold">{job.title}</div>
                            <small className="text-muted">
                              {job.location} • {job.jobType}
                            </small>
                          </div>
                          <div className="text-end">
                            <span className="badge text-bg-primary me-2">
                              {job.applicantsCount} applicants
                            </span>
                            <span
                              className={`badge text-bg-${
                                job.status === 'open' ? 'success' : 'secondary'
                              }`}
                            >
                              {job.status}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted mb-0">
                      You haven&apos;t posted any jobs yet. Click &ldquo;Post New Job&rdquo; to
                      create your first listing.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body p-4">
                  <h5 className="fw-bold mb-3">Recent Applicants</h5>
                  {data?.recentApplications?.length > 0 ? (
                    <div className="list-group list-group-flush">
                      {data.recentApplications.map((app) => (
                        <Link
                          key={app._id}
                          to={`/jobs/${app.job?._id}`}
                          className="list-group-item list-group-item-action px-0"
                        >
                          <div className="d-flex justify-content-between align-items-center">
                            <strong>{app.applicant?.fullName}</strong>
                            <span
                              className={`badge text-bg-${
                                STATUS_BADGE[app.status] || 'secondary'
                              } text-capitalize`}
                            >
                              {app.status}
                            </span>
                          </div>
                          <small className="text-muted d-block">
                            Applied for {app.job?.title}
                          </small>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted mb-0">
                      No applications received yet.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="row g-4">
            <div className="col-lg-6">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body p-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold mb-0">Recent Applications</h5>
                    <Link to="/jobs" className="small text-decoration-none">
                      Find jobs
                    </Link>
                  </div>
                  {data?.recentApplications?.length > 0 ? (
                    <div className="list-group list-group-flush">
                      {data.recentApplications.map((app) => (
                        <Link
                          key={app._id}
                          to={`/jobs/${app.job?._id}`}
                          className="list-group-item list-group-item-action px-0 d-flex justify-content-between align-items-center"
                        >
                          <div>
                            <div className="fw-semibold">{app.job?.title}</div>
                            <small className="text-muted">
                              {app.job?.company} • {app.job?.location}
                            </small>
                          </div>
                          <span
                            className={`badge text-bg-${
                              STATUS_BADGE[app.status] || 'secondary'
                            } text-capitalize`}
                          >
                            {app.status}
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted mb-0">
                      You haven&apos;t applied to any jobs yet. Explore open roles to get
                      started!
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body p-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold mb-0">Recommended Jobs</h5>
                    <Link to="/profile" className="small text-decoration-none">
                      Update skills
                    </Link>
                  </div>
                  {data?.recommendedJobs?.length > 0 ? (
                    <div className="list-group list-group-flush">
                      {data.recommendedJobs.map((job) => (
                        <Link
                          key={job._id}
                          to={`/jobs/${job._id}`}
                          className="list-group-item list-group-item-action px-0 d-flex justify-content-between align-items-center"
                        >
                          <div>
                            <div className="fw-semibold">{job.title}</div>
                            <small className="text-muted">
                              {job.company} • {job.location} • {job.jobType}
                            </small>
                          </div>
                          {job.matchCount > 0 && (
                            <span className="badge my-badge text-dark">
                              {job.matchCount} skill match
                            </span>
                          )}
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted mb-0">
                      No open recommendations available right now. Check back soon!
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
