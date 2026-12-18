import { Link } from 'react-router-dom';

/**
 * Reusable job listing card preserving the clean Bootstrap 5 layout from jobs.html.
 */
export default function JobCard({ job, isOwner = false, onEdit, onToggleStatus, onDelete }) {
  return (
    <div className="card shadow-sm border-0 mb-3 rounded-3">
      <div className="card-body p-4">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
          <div>
            <h4 className="fw-bold mb-1">
              <Link to={`/jobs/${job._id}`} className="text-decoration-none text-dark">
                {job.title}
              </Link>
            </h4>
            <p className="text-primary fw-semibold mb-1">{job.company}</p>
          </div>
          <div className="d-flex align-items-center gap-2">
            {job.status === 'closed' && (
              <span className="badge text-bg-secondary">Closed</span>
            )}
            {job.hasApplied && (
              <span className="badge text-bg-success">Applied</span>
            )}
            <span className="badge text-bg-light border">{job.jobType}</span>
          </div>
        </div>

        <p className="text-muted small mb-2">
          📍 {job.location} • {job.jobType} • {job.salary || 'Competitive'} •{' '}
          {job.applicantsCount ?? 0} applicant{job.applicantsCount === 1 ? '' : 's'}
        </p>

        <p className="text-secondary mb-3">
          {job.description.length > 200
            ? `${job.description.slice(0, 200)}...`
            : job.description}
        </p>

        {Array.isArray(job.skills) && job.skills.length > 0 && (
          <div className="d-flex flex-wrap gap-1 mb-3">
            {job.skills.slice(0, 6).map((skill) => (
              <span key={skill} className="badge my-badge text-dark fw-normal">
                {skill}
              </span>
            ))}
          </div>
        )}

        <div className="d-flex flex-wrap gap-2">
          <Link to={`/jobs/${job._id}`} className="btn btn-primary btn-sm px-3">
            {isOwner ? 'View Details & Applicants' : job.hasApplied ? 'View Application' : 'View & Apply'}
          </Link>

          {isOwner && (
            <>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => onEdit?.(job)}
              >
                Edit
              </button>
              <button
                type="button"
                className="btn btn-outline-warning btn-sm"
                onClick={() => onToggleStatus?.(job)}
              >
                {job.status === 'open' ? 'Close Job' : 'Reopen Job'}
              </button>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={() => onDelete?.(job._id)}
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
