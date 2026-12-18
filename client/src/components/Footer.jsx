import { Link } from 'react-router-dom';

/**
 * Responsive site footer preserving the LAMB brand identity.
 */
export default function Footer() {
  return (
    <footer className="bg-white border-top mt-auto py-4">
      <div className="container">
        <div className="row align-items-center gy-3">
          <div className="col-md-5 d-flex align-items-center">
            <img
              src="/images/logo.png.jpeg"
              alt="LAMB Logo"
              width="36"
              height="36"
              className="rounded me-2"
            />
            <div>
              <span className="fw-bold logo-text">LAMB</span>
              <span className="text-muted small ms-2">AI Career Hub</span>
            </div>
          </div>

          <div className="col-md-7">
            <ul className="nav justify-content-md-end flex-wrap gap-2 small">
              <li className="nav-item">
                <Link className="nav-link px-2 text-muted" to="/">
                  Home
                </Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link px-2 text-muted" to="/jobs">
                  Jobs
                </Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link px-2 text-muted" to="/feed">
                  Community
                </Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link px-2 text-muted" to="/about">
                  About
                </Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link px-2 text-muted" to="/contact">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="text-center text-muted small mt-3 pt-3 border-top">
          © {new Date().getFullYear()} LAMB — AI Career Hub. Built for students, freshers, and recruiters.
        </div>
      </div>
    </footer>
  );
}
