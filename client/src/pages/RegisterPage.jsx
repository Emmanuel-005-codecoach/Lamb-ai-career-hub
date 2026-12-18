import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import StatusAlert from '../components/StatusAlert.jsx';

const PASSWORD_REGEX = {
  uppercase: /[A-Z]/,
  lowercase: /[a-z]/,
  number: /\d/,
  special: /[!@#$%^&*(),.?":{}|<>]/,
};

/**
 * Registration page migrated from register.html with student/recruiter role selection
 * and connected to POST /api/auth/register.
 */
export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    role: 'student',
    company: '',
    headline: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!form.fullName.trim()) return 'Please enter your full name.';
    if (!form.email.trim()) return 'Please enter your email address.';
    if (!form.email.includes('@') || !form.email.includes('.')) {
      return 'Please enter a valid email address.';
    }
    if (!form.password) return 'Please enter your password.';
    if (form.password.length < 8) {
      return 'Password is too short (minimum 8 characters).';
    }
    if (
      !PASSWORD_REGEX.uppercase.test(form.password) ||
      !PASSWORD_REGEX.lowercase.test(form.password) ||
      !PASSWORD_REGEX.number.test(form.password) ||
      !PASSWORD_REGEX.special.test(form.password)
    ) {
      return 'Password must include uppercase letters, lowercase letters, digits, and special characters.';
    }
    if (!form.confirmPassword) return 'Please confirm your password.';
    if (form.password !== form.confirmPassword) return "Passwords don't match.";
    if (form.role === 'recruiter' && !form.company.trim()) {
      return 'Please enter your company or organization name.';
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        company: form.role === 'recruiter' ? form.company.trim() : '',
        headline: form.headline.trim(),
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-9 col-lg-6">
            <div className="card shadow border-0 rounded-4">
              <div className="card-body p-4 p-md-5">
                <h2 className="text-center fw-bold">Create Your Account 🚀</h2>
                <p className="text-center text-muted mb-4">
                  Join LAMB and start your AI-powered career journey today
                </p>

                <StatusAlert message={error} onClose={() => setError('')} />

                <form onSubmit={handleSubmit} noValidate>
                  {/* Student / Recruiter Role Selection */}
                  <div className="mb-3">
                    <label className="form-label fw-semibold">I am joining as a</label>
                    <div className="row g-2">
                      <div className="col-6">
                        <input
                          type="radio"
                          className="btn-check"
                          name="role"
                          id="roleStudent"
                          value="student"
                          checked={form.role === 'student'}
                          onChange={(e) => updateField('role', e.target.value)}
                        />
                        <label
                          className="btn btn-outline-primary w-100 py-2 fw-semibold"
                          htmlFor="roleStudent"
                        >
                          🎓 Student / Fresher
                        </label>
                      </div>
                      <div className="col-6">
                        <input
                          type="radio"
                          className="btn-check"
                          name="role"
                          id="roleRecruiter"
                          value="recruiter"
                          checked={form.role === 'recruiter'}
                          onChange={(e) => updateField('role', e.target.value)}
                        />
                        <label
                          className="btn btn-outline-primary w-100 py-2 fw-semibold"
                          htmlFor="roleRecruiter"
                        >
                          💼 Recruiter
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label htmlFor="fullName" className="form-label fw-semibold">
                      Full Name
                    </label>
                    <input
                      type="text"
                      id="fullName"
                      className="form-control form-control-lg"
                      placeholder="Enter your full name"
                      value={form.fullName}
                      onChange={(e) => updateField('fullName', e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="email" className="form-label fw-semibold">
                      Email Address
                    </label>
                    <input
                      type="email"
                      id="email"
                      className="form-control form-control-lg"
                      placeholder="Enter your email"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      required
                    />
                  </div>

                  {form.role === 'recruiter' && (
                    <div className="mb-3">
                      <label htmlFor="company" className="form-label fw-semibold">
                        Company Name
                      </label>
                      <input
                        type="text"
                        id="company"
                        className="form-control form-control-lg"
                        placeholder="e.g. TechNova Labs"
                        value={form.company}
                        onChange={(e) => updateField('company', e.target.value)}
                        required
                      />
                    </div>
                  )}

                  <div className="mb-3">
                    <label htmlFor="headline" className="form-label fw-semibold">
                      Headline <span className="text-muted fw-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      id="headline"
                      className="form-control"
                      placeholder={
                        form.role === 'recruiter'
                          ? 'e.g. Technical Recruiter'
                          : 'e.g. Web Developer | B.Tech CS Student'
                      }
                      value={form.headline}
                      onChange={(e) => updateField('headline', e.target.value)}
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="password" className="form-label fw-semibold">
                      Password
                    </label>
                    <input
                      type="password"
                      id="password"
                      className="form-control form-control-lg"
                      placeholder="Min 8 chars, upper, lower, digit, symbol"
                      value={form.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label htmlFor="confirmPassword" className="form-label fw-semibold">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      id="confirmPassword"
                      className="form-control form-control-lg"
                      placeholder="Confirm your password"
                      value={form.confirmPassword}
                      onChange={(e) => updateField('confirmPassword', e.target.value)}
                      required
                    />
                  </div>

                  <div className="d-grid mb-4">
                    <button
                      type="submit"
                      className="btn btn-primary btn-lg"
                      disabled={submitting}
                    >
                      {submitting ? 'Creating Account...' : 'Create Account'}
                    </button>
                  </div>
                </form>

                <p className="text-center mb-0">
                  Already have an account?{' '}
                  <Link to="/login" className="text-decoration-none fw-semibold">
                    Login
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
