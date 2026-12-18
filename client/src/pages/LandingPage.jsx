import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Landing page migrated directly from the original home.html design.
 * Preserves the LAMB hero, illustration, colors, and "WHY CHOOSE LAMB?" cards.
 */
export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <>
      {/* Hero Section */}
      <section className="hero py-5 bg-white">
        <div className="container">
          <div className="row align-items-center gy-4">
            <div className="col-lg-6">
              <span className="badge my-badge rounded-pill text-black p-3 fw-semibold mb-3">
                🚀 AI-Powered Career Platform
              </span>

              <h1 className="display-3 fw-bold mb-0">
                Find opportunities,
                <br />
                Build Skills,
              </h1>
              <h1 className="get-hired display-3 fw-bold">Get Hired.</h1>

              <p className="lead mt-4 text-secondary">
                LAMB helps students/freshers discover jobs, internships, build resumes,
                prepare for interviews, and grow their careers using AI.
              </p>

              <div className="d-flex flex-wrap gap-3 py-4">
                <Link
                  to={isAuthenticated ? '/dashboard' : '/register'}
                  className="btn btn-primary btn-lg px-5"
                >
                  {isAuthenticated ? 'Go to Dashboard' : 'Get Started'}
                </Link>
                <Link
                  to="/jobs"
                  className="btn btn-outline-primary btn-lg px-5"
                >
                  Explore Jobs
                </Link>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="text-center">
                <img
                  src="/images/undraw_morning-news_h9nz.svg"
                  className="img-fluid hero-illustration"
                  alt="LAMB Career Illustration"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features py-5">
        <div className="container">
          <h2 className="text-center fw-bold mb-5">WHY CHOOSE LAMB?</h2>
          <div className="row g-4">
            <div className="col-lg-4">
              <Link to="/ai-assistant" className="text-decoration-none text-reset">
                <div className="card h-100 shadow border-0 feature-card">
                  <div className="card-body p-4">
                    <div className="d-flex align-items-start">
                      <div className="bg-info text-white rounded-pill p-3 me-3 fs-2 lh-1">
                        🤖
                      </div>
                      <div>
                        <h4 className="fw-bold mb-2">AI Career Assistant</h4>
                        <p className="text-muted mb-0">
                          Get personalized career guidance, interview preparation, and
                          learning recommendations powered by AI.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </div>

            <div className="col-lg-4">
              <Link to="/resume" className="text-decoration-none text-reset">
                <div className="card h-100 shadow border-0 feature-card">
                  <div className="card-body p-4">
                    <div className="d-flex align-items-start">
                      <div className="bg-info text-white rounded-pill p-3 me-3 fs-2 lh-1">
                        📃
                      </div>
                      <div>
                        <h4 className="fw-bold mb-2">Resume Builder</h4>
                        <p className="text-muted mb-0">
                          Create professional, ATS-friendly resumes in minutes with our
                          smart builder.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </div>

            <div className="col-lg-4">
              <Link to="/jobs" className="text-decoration-none text-reset">
                <div className="card h-100 shadow border-0 feature-card">
                  <div className="card-body p-4">
                    <div className="d-flex align-items-start">
                      <div className="bg-info text-white rounded-pill p-3 me-3 fs-2 lh-1">
                        💼
                      </div>
                      <div>
                        <h4 className="fw-bold mb-2">Job &amp; Internship Portal</h4>
                        <p className="text-muted mb-0">
                          Discover the best jobs and internship opportunities all in one
                          place.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
