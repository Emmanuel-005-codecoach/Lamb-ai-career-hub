import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import JobCard from '../components/JobCard.jsx';
import StatusAlert from '../components/StatusAlert.jsx';

const EMPTY_JOB_FORM = {
  title: '',
  company: '',
  location: '',
  jobType: 'Internship',
  salary: '',
  skills: '',
  requirements: '',
  description: '',
};

/**
 * Job listings & recruiter job management page connected to /api/jobs.
 */
export default function JobsPage() {
  const { user } = useAuth();
  const isRecruiter = user?.role === 'recruiter';
  const [searchParams] = useSearchParams();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [locationFilter, setLocationFilter] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState('All');
  const [mineOnly, setMineOnly] = useState(searchParams.get('mine') === 'true');

  const [showForm, setShowForm] = useState(searchParams.get('post') === 'true');
  const [editingId, setEditingId] = useState(null);
  const [jobForm, setJobForm] = useState({
    ...EMPTY_JOB_FORM,
    company: user?.company || '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) setSearch(q);
  }, [searchParams]);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (locationFilter.trim()) params.set('location', locationFilter.trim());
      if (jobTypeFilter && jobTypeFilter !== 'All') params.set('jobType', jobTypeFilter);
      if (isRecruiter && mineOnly) {
        params.set('mine', 'true');
        params.set('status', 'all');
      }

      const res = await apiRequest(`/jobs?${params.toString()}`);
      setJobs(res.jobs || []);
    } catch (err) {
      setError(err.message || 'Unable to load job listings.');
    } finally {
      setLoading(false);
    }
  }, [search, locationFilter, jobTypeFilter, isRecruiter, mineOnly]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const openCreateForm = () => {
    setEditingId(null);
    setJobForm({ ...EMPTY_JOB_FORM, company: user?.company || '' });
    setShowForm(true);
  };

  const handleEditJob = (job) => {
    setEditingId(job._id);
    setJobForm({
      title: job.title || '',
      company: job.company || '',
      location: job.location || '',
      jobType: job.jobType || 'Internship',
      salary: job.salary || '',
      skills: Array.isArray(job.skills) ? job.skills.join(', ') : '',
      requirements: Array.isArray(job.requirements) ? job.requirements.join('\n') : '',
      description: job.description || '',
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveJob = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!jobForm.title.trim() || !jobForm.company.trim() || !jobForm.location.trim() || !jobForm.description.trim()) {
      setError('Title, company, location, and description are required.');
      return;
    }

    const payload = {
      title: jobForm.title.trim(),
      company: jobForm.company.trim(),
      location: jobForm.location.trim(),
      jobType: jobForm.jobType,
      salary: jobForm.salary.trim() || 'Competitive',
      description: jobForm.description.trim(),
      skills: jobForm.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      requirements: jobForm.requirements
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean),
    };

    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/jobs/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSuccess('Job updated successfully.');
      } else {
        await apiRequest('/jobs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSuccess('Job posted successfully.');
      }
      setShowForm(false);
      setEditingId(null);
      await fetchJobs();
    } catch (err) {
      setError(err.message || 'Failed to save job.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (job) => {
    setError('');
    try {
      const nextStatus = job.status === 'open' ? 'closed' : 'open';
      await apiRequest(`/jobs/${job._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      await fetchJobs();
    } catch (err) {
      setError(err.message || 'Failed to update job status.');
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm('Delete this job posting and its applications?')) return;
    setError('');
    try {
      await apiRequest(`/jobs/${jobId}`, { method: 'DELETE' });
      setSuccess('Job deleted successfully.');
      await fetchJobs();
    } catch (err) {
      setError(err.message || 'Failed to delete job.');
    }
  };

  return (
    <section className="py-4">
      <div className="container">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h2 className="fw-bold mb-1">Find Your Dream Job 💼</h2>
            <p className="text-muted mb-0">
              Browse verified openings from recruiters or manage your postings
            </p>
          </div>
          {isRecruiter && (
            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className={`btn ${mineOnly ? 'btn-dark' : 'btn-outline-dark'}`}
                onClick={() => setMineOnly((prev) => !prev)}
              >
                {mineOnly ? 'Showing My Jobs' : 'My Posted Jobs'}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
              >
                {showForm ? 'Close Form' : '+ Post New Job'}
              </button>
            </div>
          )}
        </div>

        <StatusAlert type="danger" message={error} onClose={() => setError('')} />
        <StatusAlert type="success" message={success} onClose={() => setSuccess('')} />

        {/* Recruiter Create / Edit Job Form */}
        {isRecruiter && showForm && (
          <div className="card border-0 shadow-sm mb-4 rounded-4">
            <div className="card-body p-4">
              <h5 className="fw-bold mb-3">
                {editingId ? 'Edit Job Posting' : 'Create a New Job Posting'}
              </h5>
              <form onSubmit={handleSaveJob}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Job Title</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Frontend Developer Intern"
                      value={jobForm.title}
                      onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Company</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Company name"
                      value={jobForm.company}
                      onChange={(e) => setJobForm({ ...jobForm, company: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">Location</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Kochi, Bangalore, Remote"
                      value={jobForm.location}
                      onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">Job Type</label>
                    <select
                      className="form-select"
                      value={jobForm.jobType}
                      onChange={(e) => setJobForm({ ...jobForm, jobType: e.target.value })}
                    >
                      <option value="Internship">Internship</option>
                      <option value="Full Time">Full Time</option>
                      <option value="Part Time">Part Time</option>
                      <option value="Remote">Remote</option>
                      <option value="Contract">Contract</option>
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">Salary / Stipend</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. ₹25,000/month"
                      value={jobForm.salary}
                      onChange={(e) => setJobForm({ ...jobForm, salary: e.target.value })}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-semibold">
                      Skills (comma-separated)
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="React, JavaScript, Node.js, MongoDB"
                      value={jobForm.skills}
                      onChange={(e) => setJobForm({ ...jobForm, skills: e.target.value })}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-semibold">Description</label>
                    <textarea
                      rows="3"
                      className="form-control"
                      placeholder="Role responsibilities and team overview..."
                      value={jobForm.description}
                      onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-semibold">
                      Requirements (one per line)
                    </label>
                    <textarea
                      rows="3"
                      className="form-control"
                      placeholder="Strong foundation in JavaScript&#10;Experience building REST APIs"
                      value={jobForm.requirements}
                      onChange={(e) => setJobForm({ ...jobForm, requirements: e.target.value })}
                    />
                  </div>
                  <div className="col-12 d-flex gap-2">
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                      {saving ? 'Saving...' : editingId ? 'Update Job' : 'Publish Job'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowForm(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="row g-3 mb-4">
          <div className="col-md-5">
            <input
              type="text"
              className="form-control"
              placeholder="Search job title, company, or skill..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <input
              type="text"
              className="form-control"
              placeholder="Filter by location (e.g. Kochi, Remote)"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
            />
          </div>
          <div className="col-md-3">
            <select
              className="form-select"
              value={jobTypeFilter}
              onChange={(e) => setJobTypeFilter(e.target.value)}
            >
              <option value="All">All Job Types</option>
              <option value="Internship">Internship</option>
              <option value="Full Time">Full Time</option>
              <option value="Part Time">Part Time</option>
              <option value="Remote">Remote</option>
              <option value="Contract">Contract</option>
            </select>
          </div>
        </div>

        {/* Job List */}
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status" />
            <p className="text-muted mt-2">Loading opportunities...</p>
          </div>
        ) : jobs.length === 0 ? (
          <div className="card border-0 shadow-sm text-center py-5">
            <div className="card-body">
              <h5 className="fw-bold mb-2">No jobs match your filters</h5>
              <p className="text-muted mb-3">
                Try clearing your search filters or check back later for new postings.
              </p>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => {
                  setSearch('');
                  setLocationFilter('');
                  setJobTypeFilter('All');
                  setMineOnly(false);
                }}
              >
                Reset Filters
              </button>
            </div>
          </div>
        ) : (
          jobs.map((job) => (
            <JobCard
              key={job._id}
              job={job}
              isOwner={Boolean(user && job.postedBy?._id === user._id)}
              onEdit={handleEditJob}
              onToggleStatus={handleToggleStatus}
              onDelete={handleDeleteJob}
            />
          ))
        )}
      </div>
    </section>
  );
}
