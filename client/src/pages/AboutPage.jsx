import { Link } from 'react-router-dom';

/**
 * About page replacing the empty about.html placeholder.
 */
export default function AboutPage() {
  return (
    <section className="py-5">
      <div className="container">
        <div className="row align-items-center gy-4 mb-5">
          <div className="col-lg-7">
            <span className="badge my-badge rounded-pill text-black px-3 py-2 fw-semibold mb-3">
              About LAMB
            </span>
            <h1 className="fw-bold display-5 mb-3">
              Empowering Students &amp; Recruiters in One Career Hub
            </h1>
            <p className="lead text-secondary">
              LAMB (AI Career Hub) brings together job discovery, community networking,
              structured ATS-friendly resume creation, and AI-assisted interview &amp; skill
              coaching into a unified full-stack platform.
            </p>
            <div className="d-flex flex-wrap gap-3 mt-4">
              <Link to="/register" className="btn btn-primary px-4">
                Join LAMB
              </Link>
              <Link to="/contact" className="btn btn-outline-primary px-4">
                Contact Us
              </Link>
            </div>
          </div>
          <div className="col-lg-5 text-center">
            <img
              src="/images/logo.png.jpeg"
              alt="LAMB Brand"
              className="img-fluid rounded-4 shadow-sm"
              style={{ maxWidth: '240px' }}
            />
          </div>
        </div>

        <div className="row g-4">
          <div className="col-md-4">
            <div className="card h-100 border-0 shadow-sm">
              <div className="card-body p-4">
                <h5 className="fw-bold mb-2">🎓 For Students &amp; Freshers</h5>
                <p className="text-muted mb-0">
                  Discover internships and entry-level roles, build and store resumes, get
                  AI career recommendations, and practice role-specific interviews.
                </p>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card h-100 border-0 shadow-sm">
              <div className="card-body p-4">
                <h5 className="fw-bold mb-2">💼 For Recruiters</h5>
                <p className="text-muted mb-0">
                  Publish job listings, review student profiles and saved resumes, and track
                  applicants cleanly through shortlisted, interview, and hired stages.
                </p>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card h-100 border-0 shadow-sm">
              <div className="card-body p-4">
                <h5 className="fw-bold mb-2">🤝 Peer Community</h5>
                <p className="text-muted mb-0">
                  Share career tips, project milestones, and job leads on the community feed
                  with real-time likes and discussions.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
