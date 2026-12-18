import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Responsive LAMB navigation bar.
 * Preserves the original LAMB logo + Poppins brand styling while adapting cleanly
 * for public visitors vs authenticated students/recruiters.
 */
export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/jobs?search=${encodeURIComponent(q)}` : '/jobs');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar navbar-expand-lg bg-white shadow-sm sticky-top">
      <div className="container">
        <Link
          className="navbar-brand d-flex align-items-center fs-4"
          to={isAuthenticated ? '/dashboard' : '/'}
        >
          <img
            src="/images/logo.png.jpeg"
            alt="LAMB Career Hub logo"
            width="48"
            height="48"
            className="rounded"
          />
          <span className="logo-text ms-2">LAMB</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#lambNavbarContent"
          aria-controls="lambNavbarContent"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div className="collapse navbar-collapse" id="lambNavbarContent">
          {isAuthenticated ? (
            <>
              <form
                className="d-flex mx-lg-auto my-2 my-lg-0 nav-search-form"
                role="search"
                onSubmit={handleSearch}
              >
                <input
                  className="form-control"
                  type="search"
                  placeholder="Search jobs, companies..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </form>

              <ul className="navbar-nav ms-lg-auto align-items-lg-center gap-lg-2">
                <li className="nav-item">
                  <NavLink className="nav-link" to="/dashboard">
                    Dashboard
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/feed">
                    Feed
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/jobs">
                    Jobs
                  </NavLink>
                </li>
                <li className="nav-item dropdown">
                  <a
                    className="nav-link dropdown-toggle"
                    href="#ai-tools"
                    role="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    AI Tools
                  </a>
                  <ul className="dropdown-menu">
                    <li>
                      <Link className="dropdown-item" to="/ai-assistant">
                        AI Career Assistant
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/interview">
                        Interview Preparation
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/resume">
                        Resume Builder
                      </Link>
                    </li>
                  </ul>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/profile">
                    Profile
                  </NavLink>
                </li>
                <li className="nav-item d-flex align-items-center ms-lg-2 mt-2 mt-lg-0 gap-2">
                  <span className="badge text-bg-light border text-capitalize">
                    {user?.role}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </li>
              </ul>
            </>
          ) : (
            <>
              <ul className="navbar-nav m-auto mb-2 mb-lg-0 gap-lg-3">
                <li className="nav-item">
                  <NavLink className="nav-link" to="/" end>
                    Home
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/about">
                    About Us
                  </NavLink>
                </li>
                <li className="nav-item dropdown">
                  <a
                    className="nav-link dropdown-toggle"
                    href="#explore"
                    role="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    Explore
                  </a>
                  <ul className="dropdown-menu">
                    <li>
                      <Link className="dropdown-item" to="/jobs">
                        Jobs & Internships
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/feed">
                        Community Feed
                      </Link>
                    </li>
                    <li>
                      <hr className="dropdown-divider" />
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/ai-assistant">
                        AI Career Roadmaps
                      </Link>
                    </li>
                  </ul>
                </li>
                <li className="nav-item dropdown">
                  <a
                    className="nav-link dropdown-toggle"
                    href="#resources"
                    role="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    Resources
                  </a>
                  <ul className="dropdown-menu">
                    <li>
                      <Link className="dropdown-item" to="/resume">
                        Resume Builder
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/interview">
                        Interview Prep
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/about">
                        Platform Guide
                      </Link>
                    </li>
                  </ul>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/contact">
                    Contact
                  </NavLink>
                </li>
              </ul>

              <div className="d-flex gap-2 mt-2 mt-lg-0">
                <Link className="btn btn-outline-primary rounded-3" to="/login">
                  Login
                </Link>
                <Link className="btn btn-primary rounded-3 my-btn d-flex align-items-center" to="/register">
                  Sign Up
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
