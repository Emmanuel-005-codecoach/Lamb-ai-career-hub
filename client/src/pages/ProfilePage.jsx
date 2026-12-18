import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusAlert from '../components/StatusAlert.jsx';

/**
 * User Profile page migrated from profile.html with full MongoDB editing
 * for skills, education, projects, and account password.
 */
export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    headline: '',
    bio: '',
    location: '',
    phone: '',
    company: '',
    skills: [],
    education: [],
    projects: [],
  });
  const [newSkill, setNewSkill] = useState('');

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        fullName: user.fullName || '',
        headline: user.headline || '',
        bio: user.bio || '',
        location: user.location || '',
        phone: user.phone || '',
        company: user.company || '',
        skills: Array.isArray(user.skills) ? user.skills : [],
        education: Array.isArray(user.education) ? user.education : [],
        projects: Array.isArray(user.projects) ? user.projects : [],
      });
    }
  }, [user]);

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (!form.skills.includes(trimmed)) {
      setForm((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    }
    setNewSkill('');
  };

  const handleRemoveSkill = (skillToRemove) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
  };

  const handleAddEducation = () => {
    setForm((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        { institution: '', degree: '', field: '', year: '', description: '' },
      ],
    }));
  };

  const handleEduChange = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      education: prev.education.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleRemoveEducation = (index) => {
    setForm((prev) => ({
      ...prev,
      education: prev.education.filter((_, idx) => idx !== index),
    }));
  };

  const handleAddProject = () => {
    setForm((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        { title: '', description: '', link: '', technologies: [] },
      ],
    }));
  };

  const handleProjectChange = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      projects: prev.projects.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleRemoveProject = (index) => {
    setForm((prev) => ({
      ...prev,
      projects: prev.projects.filter((_, idx) => idx !== index),
    }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleanedEducation = form.education.filter(
      (edu) => edu.institution.trim() && edu.degree.trim()
    );
    const cleanedProjects = form.projects
      .filter((proj) => proj.title.trim())
      .map((proj) => ({
        ...proj,
        technologies: Array.isArray(proj.technologies)
          ? proj.technologies
          : String(proj.technologies || '')
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean),
      }));

    setSaving(true);
    try {
      const res = await apiRequest('/users/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          education: cleanedEducation,
          projects: cleanedProjects,
        }),
      });
      setUser(res.user);
      setSuccess('Profile saved to your account.');
      setEditing(false);
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setPwSaving(true);
    try {
      const res = await apiRequest('/auth/password', {
        method: 'PUT',
        body: JSON.stringify(passwordForm),
      });
      setSuccess(res.message || 'Password updated.');
      setPasswordForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setError(err.message || 'Failed to update password.');
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <section className="py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-9">
            <StatusAlert type="danger" message={error} onClose={() => setError('')} />
            <StatusAlert type="success" message={success} onClose={() => setSuccess('')} />

            {/* Profile Header Card preserving profile.html */}
            <div className="card shadow-sm border-0 rounded-4 mb-4">
              <div className="card-body text-center p-4">
                <img
                  src={user?.avatarUrl || '/images/logo.png.jpeg'}
                  className="rounded-circle mb-3 border"
                  width="110"
                  height="110"
                  alt="Profile"
                />
                <h3 className="fw-bold mb-1">{user?.fullName}</h3>
                <p className="text-muted mb-2">
                  {user?.headline || `${user?.role === 'recruiter' ? 'Recruiter' : 'Student'} on LAMB`}
                  {user?.location ? ` • 📍 ${user.location}` : ''}
                </p>
                {user?.bio && <p className="text-secondary small mx-auto mb-3" style={{ maxWidth: '600px' }}>{user.bio}</p>}

                <button
                  type="button"
                  className={`btn ${editing ? 'btn-outline-secondary' : 'btn-primary'}`}
                  onClick={() => setEditing((prev) => !prev)}
                >
                  {editing ? 'Cancel Editing' : 'Edit Profile'}
                </button>
              </div>
            </div>

            {editing ? (
              <form onSubmit={handleSaveProfile}>
                {/* Basic Info */}
                <div className="card shadow-sm border-0 rounded-4 mb-4">
                  <div className="card-body p-4">
                    <h5 className="fw-bold mb-3">Basic Information</h5>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label fw-semibold">Full Name</label>
                        <input
                          type="text"
                          className="form-control"
                          value={form.fullName}
                          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label fw-semibold">Headline</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Web Developer | B.Tech Student"
                          value={form.headline}
                          onChange={(e) => setForm({ ...form, headline: e.target.value })}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label fw-semibold">Location</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="City, Country"
                          value={form.location}
                          onChange={(e) => setForm({ ...form, location: e.target.value })}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label fw-semibold">
                          {user?.role === 'recruiter' ? 'Company' : 'Phone (Optional)'}
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          value={user?.role === 'recruiter' ? form.company : form.phone}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              [user?.role === 'recruiter' ? 'company' : 'phone']: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="col-12">
                        <label className="form-label fw-semibold">Bio</label>
                        <textarea
                          rows="3"
                          className="form-control"
                          value={form.bio}
                          onChange={(e) => setForm({ ...form, bio: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Skills Editor */}
                <div className="card shadow-sm border-0 rounded-4 mb-4">
                  <div className="card-body p-4">
                    <h5 className="fw-bold mb-3">Skills</h5>
                    <div className="input-group mb-3">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Add a skill (e.g. React, MongoDB)"
                        value={newSkill}
                        onChange={(e) => setNewSkill(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSkill();
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={handleAddSkill}
                      >
                        Add Skill
                      </button>
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      {form.skills.map((skill) => (
                        <span key={skill} className="badge bg-primary p-2 d-flex align-items-center gap-2">
                          {skill}
                          <button
                            type="button"
                            className="btn-close btn-close-white"
                            style={{ fontSize: '0.6rem' }}
                            aria-label={`Remove ${skill}`}
                            onClick={() => handleRemoveSkill(skill)}
                          />
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Education Editor */}
                <div className="card shadow-sm border-0 rounded-4 mb-4">
                  <div className="card-body p-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h5 className="fw-bold mb-0">Education</h5>
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        onClick={handleAddEducation}
                      >
                        + Add Education
                      </button>
                    </div>
                    {form.education.map((edu, idx) => (
                      <div key={idx} className="border rounded-3 p-3 mb-3">
                        <div className="row g-2">
                          <div className="col-md-6">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Institution"
                              value={edu.institution}
                              onChange={(e) => handleEduChange(idx, 'institution', e.target.value)}
                            />
                          </div>
                          <div className="col-md-4">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Degree (e.g. B.Tech)"
                              value={edu.degree}
                              onChange={(e) => handleEduChange(idx, 'degree', e.target.value)}
                            />
                          </div>
                          <div className="col-md-2">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Year"
                              value={edu.year}
                              onChange={(e) => handleEduChange(idx, 'year', e.target.value)}
                            />
                          </div>
                          <div className="col-md-6">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Field of study"
                              value={edu.field}
                              onChange={(e) => handleEduChange(idx, 'field', e.target.value)}
                            />
                          </div>
                          <div className="col-md-6 d-flex justify-content-end">
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleRemoveEducation(idx)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Projects Editor */}
                <div className="card shadow-sm border-0 rounded-4 mb-4">
                  <div className="card-body p-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h5 className="fw-bold mb-0">Projects</h5>
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        onClick={handleAddProject}
                      >
                        + Add Project
                      </button>
                    </div>
                    {form.projects.map((proj, idx) => (
                      <div key={idx} className="border rounded-3 p-3 mb-3">
                        <div className="row g-2">
                          <div className="col-md-6">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Project Title"
                              value={proj.title}
                              onChange={(e) => handleProjectChange(idx, 'title', e.target.value)}
                            />
                          </div>
                          <div className="col-md-6">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Technologies (comma-separated)"
                              value={
                                Array.isArray(proj.technologies)
                                  ? proj.technologies.join(', ')
                                  : proj.technologies || ''
                              }
                              onChange={(e) =>
                                handleProjectChange(idx, 'technologies', e.target.value)
                              }
                            />
                          </div>
                          <div className="col-12">
                            <textarea
                              rows="2"
                              className="form-control form-control-sm"
                              placeholder="Short description..."
                              value={proj.description}
                              onChange={(e) =>
                                handleProjectChange(idx, 'description', e.target.value)
                              }
                            />
                          </div>
                          <div className="col-12 d-flex justify-content-end">
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleRemoveProject(idx)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="d-flex gap-2 mb-4">
                  <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
                    {saving ? 'Saving Profile...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-lg"
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                {/* Read View matching profile.html cards */}
                <div className="card shadow-sm border-0 rounded-4 mb-4">
                  <div className="card-body p-4">
                    <h4 className="fw-bold mb-3">Skills</h4>
                    {user?.skills?.length > 0 ? (
                      <div className="d-flex flex-wrap gap-2">
                        {user.skills.map((skill) => (
                          <span key={skill} className="badge bg-primary p-2">
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted mb-0">
                        No skills added yet. Click &ldquo;Edit Profile&rdquo; to add your skills.
                      </p>
                    )}
                  </div>
                </div>

                <div className="card shadow-sm border-0 rounded-4 mb-4">
                  <div className="card-body p-4">
                    <h4 className="fw-bold mb-3">Education</h4>
                    {user?.education?.length > 0 ? (
                      user.education.map((edu, idx) => (
                        <div key={edu._id || idx} className={idx > 0 ? 'mt-3 pt-3 border-top' : ''}>
                          <h6 className="fw-semibold mb-1">
                            {edu.degree}
                            {edu.field ? ` - ${edu.field}` : ''}
                          </h6>
                          <p className="text-muted mb-0">
                            {edu.institution}
                            {edu.year ? ` (${edu.year})` : ''}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted mb-0">No education entries added yet.</p>
                    )}
                  </div>
                </div>

                <div className="card shadow-sm border-0 rounded-4 mb-4">
                  <div className="card-body p-4">
                    <h4 className="fw-bold mb-3">Projects</h4>
                    {user?.projects?.length > 0 ? (
                      user.projects.map((proj, idx) => (
                        <div key={proj._id || idx} className={idx > 0 ? 'mt-3 pt-3 border-top' : ''}>
                          <h6 className="fw-semibold mb-1">{proj.title}</h6>
                          <p className="text-muted mb-2">{proj.description}</p>
                          {proj.technologies?.length > 0 && (
                            <div className="d-flex flex-wrap gap-1">
                              {proj.technologies.map((tech) => (
                                <span key={tech} className="badge my-badge text-dark">
                                  {tech}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-muted mb-0">No projects added yet.</p>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Security: Change Password */}
            <div className="card shadow-sm border-0 rounded-4">
              <div className="card-body p-4">
                <h5 className="fw-bold mb-3">Change Password</h5>
                <form onSubmit={handlePasswordSubmit} className="row g-3 align-items-end">
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Current Password</label>
                    <input
                      type="password"
                      className="form-control"
                      value={passwordForm.currentPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="col-md-5">
                    <label className="form-label small fw-semibold">New Password</label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Min 8 chars, upper, lower, digit, symbol"
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="col-md-3 d-grid">
                    <button type="submit" className="btn btn-outline-dark" disabled={pwSaving}>
                      {pwSaving ? 'Updating...' : 'Update Password'}
                    </button>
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
