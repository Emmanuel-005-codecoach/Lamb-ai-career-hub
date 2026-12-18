import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusAlert from '../components/StatusAlert.jsx';

const STATUS_OPTIONS = ['applied', 'shortlisted', 'interview', 'rejected', 'hired'];

/**
 * Full Job Details page with student application flow and recruiter applicant management.
 */
export default function JobDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [job, setJob] = useState(null);
  const [myApplication, setMyApplication] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [applicants, setApplicants] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isOwner = Boolean(user && job?.postedBy?._id === user._id);

  const loadJob = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/jobs/${id}`);
      setJob(data.job);
      setMyApplication(data.myApplication || null);

      if (user?.role === 'student') {
        const resData = await apiRequest('/resumes');
        setResumes(resData.resumes || []);
        if (resData.resumes?.[0]) {
          setSelectedResumeId(resData.resumes[0]._id);
        }
      }

      if (user?.role === 'recruiter' && data.job?.postedBy?._id === user._id) {
        const appData = await apiRequest(`/jobs/${id}/applications`);
        setApplicants(appData.applications || []);
      }
    } catch (err) {
      setError(err.message || 'Unable to load job details.');
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  const handleApply = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const res = await apiRequest(`/jobs/${id}/apply`, {
        method: 'POST',
        body: JSON.stringify({
          resumeId: selectedResumeId || null,
          coverNote: coverNote.trim(),
        }),
      });
      setMyApplication(res.application);
      setJob((prev) => ({
        ...prev,
        hasApplied: true,
        applicantsCount: (prev?.applicantsCount || 0) + 1,
      }));
      setSuccess('Your application has been submitted!');
    } catch (err) {
      setError(err.message || 'Could not submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (applicationId, newStatus) => {
    setError('');
    try {
      await apiRequest(`/applications/${applicationId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setApplicants((prev) =>
        prev.map((app) =>
          app._id === applicationId ? { ...app, status: newStatus } : app
        )
      );
      setSuccess('Applicant status updated.');
    } catch (err) {
      setError(err.message || 'Failed to update applicant status.');
    }
  };

  const handleDeleteJob = async () => {
    if (!window.confirm('Delete this job posting permanently?')) return;
    try {
      await apiRequest(`/jobs/${id}`, { method: 'DELETE' });
      navigate('/jobs');
    } catch (err) {
      setError(err.message || 'Failed to delete job.');
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
        <p className="text-muted mt-2">Loading job details...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="container py-5">
        <StatusAlert message={error || 'Job not found.'} />
        <Link to="/jobs" className="btn btn-outline-primary">
          Back to Jobs
        </Link>
      </div>
    );
  }

  return (
    <section className="py-4">
      <div className="container">
        <div className="mb-3">
          <Link to="/jobs" className="text-decoration-none small">
            ← Back to all jobs
          </Link>
        </div>

        <StatusAlert type="danger" message={error} onClose={() => setError('')} />
        <StatusAlert type="success" message={success} onClose={() => setSuccess('')} />

        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body p-4 p-md-5">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                  <div>
                    <h2 className="fw-bold mb-1">{job.title}</h2>
                    <h5 className="text-primary mb-2">{job.company}</h5>
                  </div>
                  <span
                    className={`badge text-bg-${
                      job.status === 'open' ? 'success' : 'secondary'
                    } text-capitalize px-3 py-2`}
                  >
                    {job.status}
                  </span>
                </div>

                <p className="text-muted mb-4">
                  📍 {job.location} • 💼 {job.jobType} • 💰 {job.salary || 'Competitive'} • 👥{' '}
                  {job.applicantsCount ?? 0} applicant{job.applicantsCount === 1 ? '' : 's'}
                </p>

                <h5 className="fw-bold">Role Overview</h5>
                <p className="text-secondary mb-4" style={{ whiteSpace: 'pre-line' }}>
                  {job.description}
                </p>

                {Array.isArray(job.requirements) && job.requirements.length > 0 && (
                  <>
                    <h5 className="fw-bold">Requirements</h5>
                    <ul className="text-secondary mb-4">
                      {job.requirements.map((reqItem, idx) => (
                        <li key={idx}>{reqItem}</li>
                      ))}
                    </ul>
                  </>
                )}

                {Array.isArray(job.skills) && job.skills.length > 0 && (
                  <>
                    <h5 className="fw-bold mb-2">Skills</h5>
                    <div className="d-flex flex-wrap gap-2">
                      {job.skills.map((skill) => (
                        <span key={skill} className="badge my-badge text-dark p-2">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Recruiter Applicants Management Panel */}
            {isOwner && (
              <div className="card border-0 shadow-sm rounded-4 mt-4">
                <div className="card-body p-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h4 className="fw-bold mb-0">Applicants ({applicants.length})</h4>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={handleDeleteJob}
                    >
                      Delete Posting
                    </button>
                  </div>

                  {applicants.length === 0 ? (
                    <p className="text-muted mb-0">No candidates have applied yet.</p>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {applicants.map((app) => (
                        <div key={app._id} className="border rounded-3 p-3 bg-white">
                          <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                            <div>
                              <h6 className="fw-bold mb-0">{app.applicant?.fullName}</h6>
                              <small className="text-muted d-block">
                                {app.applicant?.email}
                                {app.applicant?.headline ? ` • ${app.applicant.headline}` : ''}
                              </small>
                            </div>
                            <select
                              className="form-select form-select-sm w-auto text-capitalize"
                              value={app.status}
                              onChange={(e) => handleStatusChange(app._id, e.target.value)}
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>

                          {app.applicant?.skills?.length > 0 && (
                            <div className="d-flex flex-wrap gap-1 mt-2">
                              {app.applicant.skills.map((skill) => (
                                <span key={skill} className="badge text-bg-light border">
                                  {skill}
                                </span>
                              ))}
                            </div>
                          )}

                          {app.coverNote && (
                            <p className="small text-secondary mt-2 mb-1">
                              <strong>Cover Note:</strong> {app.coverNote}
                            </p>
                          )}

                          {app.resume && (
                            <p className="small text-primary mb-0">
                              📄 Attached Resume: <strong>{app.resume.title}</strong>
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Application / Posted By */}
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm rounded-4 mb-4">
              <div className="card-body p-4">
                <h5 className="fw-bold mb-3">Application</h5>

                {!isAuthenticated ? (
                  <>
                    <p className="text-muted small">
                      Sign in with a student account to apply for this position.
                    </p>
                    <Link to="/login" className="btn btn-primary w-100">
                      Login to Apply
                    </Link>
                  </>
                ) : user.role === 'recruiter' ? (
                  <p className="text-muted small mb-0">
                    {isOwner
                      ? 'You own this listing. Review and update applicant statuses below.'
                      : 'Recruiter accounts cannot apply to job postings.'}
                  </p>
                ) : myApplication ? (
                  <div>
                    <div className="alert alert-success mb-3">
                      You applied on{' '}
                      {new Date(myApplication.createdAt).toLocaleDateString()}.
                    </div>
                    <p className="mb-1">
                      <strong>Status:</strong>{' '}
                      <span className="badge text-bg-primary text-capitalize">
                        {myApplication.status}
                      </span>
                    </p>
                    {myApplication.coverNote && (
                      <p className="small text-muted mt-2 mb-0">
                        <strong>Your Note:</strong> {myApplication.coverNote}
                      </p>
                    )}
                  </div>
                ) : job.status !== 'open' ? (
                  <p className="text-muted mb-0">
                    This position is currently closed to new applications.
                  </p>
                ) : (
                  <form onSubmit={handleApply}>
                    <div className="mb-3">
                      <label className="form-label fw-semibold small">
                        Attach Saved Resume (Optional)
                      </label>
                      <select
                        className="form-select"
                        value={selectedResumeId}
                        onChange={(e) => setSelectedResumeId(e.target.value)}
                      >
                        <option value="">No resume attached</option>
                        {resumes.map((r) => (
                          <option key={r._id} value={r._id}>
                            {r.title}
                          </option>
                        ))}
                      </select>
                      {resumes.length === 0 && (
                        <small className="text-muted d-block mt-1">
                          <Link to="/resume">Create a resume</Link> to attach it here.
                        </small>
                      )}
                    </div>

                    <div className="mb-3">
                      <label className="form-label fw-semibold small">
                        Cover Note
                      </label>
                      <textarea
                        rows="4"
                        className="form-control"
                        placeholder="Highlight relevant projects or skills..."
                        value={coverNote}
                        onChange={(e) => setCoverNote(e.target.value)}
                      />
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary w-100"
                      disabled={submitting}
                    >
                      {submitting ? 'Submitting...' : '🚀 Submit Application'}
                    </button>
                  </form>
                )}
              </div>
            </div>

            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body p-4">
                <h6 className="fw-bold mb-2">Posted By</h6>
                <p className="mb-1 fw-semibold">{job.postedBy?.fullName}</p>
                <p className="text-muted small mb-0">
                  {job.postedBy?.headline || job.postedBy?.company || 'Recruiter'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
