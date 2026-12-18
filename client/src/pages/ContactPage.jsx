import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusAlert from '../components/StatusAlert.jsx';

/**
 * Contact page replacing the empty contact.html placeholder.
 * Persists inquiries in MongoDB via POST /api/contact.
 */
export default function ContactPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || user.fullName || '',
        email: prev.email || user.email || '',
      }));
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || !form.message.trim()) {
      setError('Please fill in all fields before sending your message.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSuccess(res.message || 'Message sent successfully.');
      setForm((prev) => ({ ...prev, subject: '', message: '' }));
    } catch (err) {
      setError(err.message || 'Failed to send message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-5">
      <div className="container">
        <div className="row justify-content-center g-4">
          <div className="col-lg-5">
            <span className="badge my-badge rounded-pill text-black px-3 py-2 fw-semibold mb-3">
              Get in Touch
            </span>
            <h1 className="fw-bold mb-3">Contact LAMB</h1>
            <p className="text-muted mb-4">
              Have questions about internships, recruiter partnerships, or AI career tools?
              Send us a message and our team will store and review your inquiry.
            </p>
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4">
                <p className="mb-2">
                  <strong>Platform:</strong> LAMB — AI Career Hub
                </p>
                <p className="mb-2">
                  <strong>Support Hours:</strong> Mon – Fri, 9:00 AM – 6:00 PM IST
                </p>
                <p className="mb-0">
                  <strong>Location:</strong> Kochi &amp; Remote
                </p>
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="card border-0 shadow rounded-4">
              <div className="card-body p-4 p-md-5">
                <h4 className="fw-bold mb-4">Send a Message</h4>
                <StatusAlert type="danger" message={error} onClose={() => setError('')} />
                <StatusAlert type="success" message={success} onClose={() => setSuccess('')} />

                <form onSubmit={handleSubmit} noValidate>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label htmlFor="contactName" className="form-label fw-semibold">
                        Your Name
                      </label>
                      <input
                        id="contactName"
                        type="text"
                        className="form-control"
                        placeholder="Full name"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="contactEmail" className="form-label fw-semibold">
                        Email Address
                      </label>
                      <input
                        id="contactEmail"
                        type="email"
                        className="form-control"
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-12">
                      <label htmlFor="contactSubject" className="form-label fw-semibold">
                        Subject
                      </label>
                      <input
                        id="contactSubject"
                        type="text"
                        className="form-control"
                        placeholder="How can we help?"
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-12">
                      <label htmlFor="contactMessage" className="form-label fw-semibold">
                        Message
                      </label>
                      <textarea
                        id="contactMessage"
                        rows="5"
                        className="form-control"
                        placeholder="Write your message here..."
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-12">
                      <button
                        type="submit"
                        className="btn btn-primary btn-lg px-4"
                        disabled={submitting}
                      >
                        {submitting ? 'Sending...' : 'Send Message'}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
