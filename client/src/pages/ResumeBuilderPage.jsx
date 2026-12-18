import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusAlert from '../components/StatusAlert.jsx';

function buildStarterResume(user) {
  return {
    _id: null,
    title: 'My Career Resume',
    personalInfo: {
      fullName: user?.fullName || '',
      email: user?.email || '',
      phone: user?.phone || '',
      location: user?.location || '',
      linkedin: '',
      github: '',
      portfolio: '',
      summary: user?.bio || '',
    },
    skills: Array.isArray(user?.skills) ? [...user.skills] : [],
    education: Array.isArray(user?.education)
      ? user.education.map((e) => ({
          institution: e.institution || '',
          degree: e.degree || '',
          field: e.field || '',
          startYear: '',
          endYear: e.year || '',
          grade: '',
        }))
      : [],
    experience: [],
    projects: Array.isArray(user?.projects)
      ? user.projects.map((p) => ({
          title: p.title || '',
          techStack: Array.isArray(p.technologies) ? p.technologies.join(', ') : '',
          link: p.link || '',
          description: p.description || '',
        }))
      : [],
    aiFeedback: null,
  };
}

/**
 * Structured Resume Builder with MongoDB persistence, live ATS preview,
 * browser PDF export (print stylesheet), and optional AI resume review.
 */
export default function ResumeBuilderPage() {
  const { user } = useAuth();
  const [resumes, setResumes] = useState([]);
  const [draft, setDraft] = useState(() => buildStarterResume(user));
  const [skillsText, setSkillsText] = useState(
    Array.isArray(user?.skills) ? user.skills.join(', ') : ''
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectResume = useCallback((resume) => {
    setDraft(resume);
    setSkillsText((resume.skills || []).join(', '));
    setError('');
    setSuccess('');
  }, []);

  const loadResumes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/resumes');
      const list = res.resumes || [];
      setResumes(list);
      if (list.length > 0) {
        selectResume(list[0]);
      } else {
        const starter = buildStarterResume(user);
        setDraft(starter);
        setSkillsText(starter.skills.join(', '));
      }
    } catch (err) {
      setError(err.message || 'Unable to load saved resumes.');
    } finally {
      setLoading(false);
    }
  }, [user, selectResume]);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  const handleNewResume = () => {
    const starter = buildStarterResume(user);
    setDraft(starter);
    setSkillsText(starter.skills.join(', '));
    setSuccess('');
    setError('');
  };

  const updatePersonal = (field, value) => {
    setDraft((prev) => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [field]: value },
    }));
  };

  const handleSkillsInput = (value) => {
    setSkillsText(value);
    const parsed = value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setDraft((prev) => ({ ...prev, skills: parsed }));
  };

  const addListRow = (key, template) => {
    setDraft((prev) => ({ ...prev, [key]: [...(prev[key] || []), template] }));
  };

  const updateListRow = (key, index, field, value) => {
    setDraft((prev) => ({
      ...prev,
      [key]: prev[key].map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    }));
  };

  const removeListRow = (key, index) => {
    setDraft((prev) => ({
      ...prev,
      [key]: prev[key].filter((_, idx) => idx !== index),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    const payload = {
      title: draft.title || 'My Career Resume',
      personalInfo: draft.personalInfo,
      skills: draft.skills,
      education: draft.education,
      experience: draft.experience,
      projects: draft.projects,
    };

    try {
      if (draft._id) {
        const res = await apiRequest(`/resumes/${draft._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setDraft(res.resume);
        setResumes((prev) => prev.map((r) => (r._id === res.resume._id ? res.resume : r)));
        setSuccess('Resume updated in MongoDB.');
      } else {
        const res = await apiRequest('/resumes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setDraft(res.resume);
        setResumes((prev) => [res.resume, ...prev]);
        setSuccess('Resume saved to MongoDB.');
      }
    } catch (err) {
      setError(err.message || 'Failed to save resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this saved resume?')) return;
    setError('');
    try {
      await apiRequest(`/resumes/${id}`, { method: 'DELETE' });
      const remaining = resumes.filter((r) => r._id !== id);
      setResumes(remaining);
      if (remaining.length > 0) {
        selectResume(remaining[0]);
      } else {
        handleNewResume();
      }
      setSuccess('Resume deleted.');
    } catch (err) {
      setError(err.message || 'Failed to delete resume.');
    }
  };

  const handleAiFeedback = async () => {
    setError('');
    setSuccess('');
    if (!draft._id) {
      setError('Please save your resume first before running AI analysis.');
      return;
    }

    setAnalyzing(true);
    try {
      const res = await apiRequest('/ai/resume-feedback', {
        method: 'POST',
        body: JSON.stringify({
          resumeId: draft._id,
          targetRole: draft.title,
        }),
      });
      if (res.resume) {
        setDraft(res.resume);
        setResumes((prev) => prev.map((r) => (r._id === res.resume._id ? res.resume : r)));
      }
      setSuccess('AI resume feedback generated and saved.');
    } catch (err) {
      setError(err.message || 'AI resume analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
        <p className="text-muted mt-2">Loading your resumes...</p>
      </div>
    );
  }

  const p = draft.personalInfo || {};

  return (
    <section className="py-4">
      <div className="container">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 no-print">
          <div>
            <h2 className="fw-bold mb-1">Resume Builder 📃</h2>
            <p className="text-muted mb-0">
              Build an ATS-friendly resume, preview it live, save to MongoDB, and export as PDF
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline-primary" onClick={handleNewResume}>
              + New Resume
            </button>
            <button
              type="button"
              className="btn btn-dark"
              onClick={() => window.print()}
            >
              🖨️ Export PDF
            </button>
          </div>
        </div>

        <div className="no-print">
          <StatusAlert type="danger" message={error} onClose={() => setError('')} />
          <StatusAlert type="success" message={success} onClose={() => setSuccess('')} />
        </div>

        {/* Saved Resumes Selector */}
        {resumes.length > 0 && (
          <div className="d-flex flex-wrap gap-2 mb-4 no-print">
            {resumes.map((r) => (
              <div key={r._id} className="btn-group btn-group-sm">
                <button
                  type="button"
                  className={`btn ${
                    draft._id === r._id ? 'btn-primary' : 'btn-outline-primary'
                  }`}
                  onClick={() => selectResume(r)}
                >
                  {r.title}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-danger"
                  title="Delete resume"
                  onClick={() => handleDelete(r._id)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="row g-4">
          {/* Left Column: Editor */}
          <div className="col-lg-6 no-print">
            <form onSubmit={handleSave} className="card border-0 shadow-sm rounded-4">
              <div className="card-body p-4">
                <div className="mb-3">
                  <label className="form-label fw-semibold">Resume Title</label>
                  <input
                    type="text"
                    className="form-control"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    required
                  />
                </div>

                <h6 className="fw-bold text-primary mt-4 mb-2">Personal Details</h6>
                <div className="row g-2 mb-3">
                  <div className="col-md-6">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Full Name"
                      value={p.fullName || ''}
                      onChange={(e) => updatePersonal('fullName', e.target.value)}
                    />
                  </div>
                  <div className="col-md-6">
                    <input
                      type="email"
                      className="form-control form-control-sm"
                      placeholder="Email"
                      value={p.email || ''}
                      onChange={(e) => updatePersonal('email', e.target.value)}
                    />
                  </div>
                  <div className="col-md-6">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Phone"
                      value={p.phone || ''}
                      onChange={(e) => updatePersonal('phone', e.target.value)}
                    />
                  </div>
                  <div className="col-md-6">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Location"
                      value={p.location || ''}
                      onChange={(e) => updatePersonal('location', e.target.value)}
                    />
                  </div>
                  <div className="col-md-4">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="LinkedIn URL"
                      value={p.linkedin || ''}
                      onChange={(e) => updatePersonal('linkedin', e.target.value)}
                    />
                  </div>
                  <div className="col-md-4">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="GitHub URL"
                      value={p.github || ''}
                      onChange={(e) => updatePersonal('github', e.target.value)}
                    />
                  </div>
                  <div className="col-md-4">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Portfolio URL"
                      value={p.portfolio || ''}
                      onChange={(e) => updatePersonal('portfolio', e.target.value)}
                    />
                  </div>
                  <div className="col-12">
                    <textarea
                      rows="3"
                      className="form-control form-control-sm"
                      placeholder="Professional Summary..."
                      value={p.summary || ''}
                      onChange={(e) => updatePersonal('summary', e.target.value)}
                    />
                  </div>
                </div>

                <h6 className="fw-bold text-primary mt-3 mb-2">Skills (comma-separated)</h6>
                <input
                  type="text"
                  className="form-control form-control-sm mb-3"
                  placeholder="React, Node.js, Express, MongoDB, Bootstrap"
                  value={skillsText}
                  onChange={(e) => handleSkillsInput(e.target.value)}
                />

                {/* Education */}
                <div className="d-flex justify-content-between align-items-center mt-3 mb-2">
                  <h6 className="fw-bold text-primary mb-0">Education</h6>
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={() =>
                      addListRow('education', {
                        institution: '',
                        degree: '',
                        field: '',
                        startYear: '',
                        endYear: '',
                        grade: '',
                      })
                    }
                  >
                    + Add
                  </button>
                </div>
                {(draft.education || []).map((edu, idx) => (
                  <div key={idx} className="border rounded p-2 mb-2 bg-light">
                    <div className="row g-2">
                      <div className="col-md-6">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Institution"
                          value={edu.institution}
                          onChange={(e) => updateListRow('education', idx, 'institution', e.target.value)}
                        />
                      </div>
                      <div className="col-md-6">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Degree & Field"
                          value={edu.degree}
                          onChange={(e) => updateListRow('education', idx, 'degree', e.target.value)}
                        />
                      </div>
                      <div className="col-md-4">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Start Year"
                          value={edu.startYear}
                          onChange={(e) => updateListRow('education', idx, 'startYear', e.target.value)}
                        />
                      </div>
                      <div className="col-md-4">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="End Year"
                          value={edu.endYear}
                          onChange={(e) => updateListRow('education', idx, 'endYear', e.target.value)}
                        />
                      </div>
                      <div className="col-md-4 d-flex gap-1">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="CGPA/Grade"
                          value={edu.grade}
                          onChange={(e) => updateListRow('education', idx, 'grade', e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => removeListRow('education', idx)}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Experience */}
                <div className="d-flex justify-content-between align-items-center mt-3 mb-2">
                  <h6 className="fw-bold text-primary mb-0">Experience / Internships</h6>
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={() =>
                      addListRow('experience', {
                        company: '',
                        role: '',
                        startDate: '',
                        endDate: '',
                        description: '',
                      })
                    }
                  >
                    + Add
                  </button>
                </div>
                {(draft.experience || []).map((exp, idx) => (
                  <div key={idx} className="border rounded p-2 mb-2 bg-light">
                    <div className="row g-2">
                      <div className="col-md-6">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Role / Title"
                          value={exp.role}
                          onChange={(e) => updateListRow('experience', idx, 'role', e.target.value)}
                        />
                      </div>
                      <div className="col-md-6">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Company"
                          value={exp.company}
                          onChange={(e) => updateListRow('experience', idx, 'company', e.target.value)}
                        />
                      </div>
                      <div className="col-md-5">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Start (e.g. May 2025)"
                          value={exp.startDate}
                          onChange={(e) => updateListRow('experience', idx, 'startDate', e.target.value)}
                        />
                      </div>
                      <div className="col-md-5">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="End (e.g. Present)"
                          value={exp.endDate}
                          onChange={(e) => updateListRow('experience', idx, 'endDate', e.target.value)}
                        />
                      </div>
                      <div className="col-md-2 d-grid">
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => removeListRow('experience', idx)}
                        >
                          ×
                        </button>
                      </div>
                      <div className="col-12">
                        <textarea
                          rows="2"
                          className="form-control form-control-sm"
                          placeholder="Key achievements & impact..."
                          value={exp.description}
                          onChange={(e) => updateListRow('experience', idx, 'description', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {/* Projects */}
                <div className="d-flex justify-content-between align-items-center mt-3 mb-2">
                  <h6 className="fw-bold text-primary mb-0">Projects</h6>
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={() =>
                      addListRow('projects', {
                        title: '',
                        techStack: '',
                        link: '',
                        description: '',
                      })
                    }
                  >
                    + Add
                  </button>
                </div>
                {(draft.projects || []).map((proj, idx) => (
                  <div key={idx} className="border rounded p-2 mb-2 bg-light">
                    <div className="row g-2">
                      <div className="col-md-5">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Project Title"
                          value={proj.title}
                          onChange={(e) => updateListRow('projects', idx, 'title', e.target.value)}
                        />
                      </div>
                      <div className="col-md-5">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Tech Stack"
                          value={proj.techStack}
                          onChange={(e) => updateListRow('projects', idx, 'techStack', e.target.value)}
                        />
                      </div>
                      <div className="col-md-2 d-grid">
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => removeListRow('projects', idx)}
                        >
                          ×
                        </button>
                      </div>
                      <div className="col-12">
                        <textarea
                          rows="2"
                          className="form-control form-control-sm"
                          placeholder="Project summary..."
                          value={proj.description}
                          onChange={(e) => updateListRow('projects', idx, 'description', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <div className="d-flex flex-wrap gap-2 mt-4">
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : draft._id ? 'Update Resume' : 'Save Resume'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-dark"
                    onClick={handleAiFeedback}
                    disabled={analyzing}
                  >
                    {analyzing ? 'Analyzing...' : '🤖 Get AI Feedback'}
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Right Column: Live ATS Resume Preview (Print/PDF Target) */}
          <div className="col-lg-6 print-full-width">
            <div className="resume-preview-sheet shadow-sm" id="resume-print-area">
              <div className="text-center border-bottom pb-3 mb-3">
                <h2 className="fw-bold mb-1">{p.fullName || 'Your Name'}</h2>
                <div className="small text-muted">
                  {[p.email, p.phone, p.location].filter(Boolean).join(' • ')}
                </div>
                {(p.linkedin || p.github || p.portfolio) && (
                  <div className="small text-primary mt-1">
                    {[p.linkedin, p.github, p.portfolio].filter(Boolean).join(' | ')}
                  </div>
                )}
              </div>

              {p.summary && (
                <>
                  <div className="resume-section-title">Summary</div>
                  <p className="mb-2">{p.summary}</p>
                </>
              )}

              {draft.skills?.length > 0 && (
                <>
                  <div className="resume-section-title">Skills</div>
                  <p className="mb-2">{draft.skills.join(' • ')}</p>
                </>
              )}

              {draft.experience?.length > 0 && (
                <>
                  <div className="resume-section-title">Experience</div>
                  {draft.experience.map((exp, idx) => (
                    <div key={idx} className="mb-2">
                      <div className="d-flex justify-content-between fw-semibold">
                        <span>
                          {exp.role} {exp.company ? `— ${exp.company}` : ''}
                        </span>
                        <small className="text-muted">
                          {[exp.startDate, exp.endDate].filter(Boolean).join(' - ')}
                        </small>
                      </div>
                      {exp.description && <p className="small mb-1">{exp.description}</p>}
                    </div>
                  ))}
                </>
              )}

              {draft.projects?.length > 0 && (
                <>
                  <div className="resume-section-title">Projects</div>
                  {draft.projects.map((proj, idx) => (
                    <div key={idx} className="mb-2">
                      <div className="fw-semibold">
                        {proj.title}{' '}
                        {proj.techStack && (
                          <span className="text-muted fw-normal small">({proj.techStack})</span>
                        )}
                      </div>
                      {proj.description && <p className="small mb-1">{proj.description}</p>}
                    </div>
                  ))}
                </>
              )}

              {draft.education?.length > 0 && (
                <>
                  <div className="resume-section-title">Education</div>
                  {draft.education.map((edu, idx) => (
                    <div key={idx} className="mb-2 d-flex justify-content-between">
                      <div>
                        <div className="fw-semibold">{edu.institution}</div>
                        <small className="text-muted">
                          {edu.degree}
                          {edu.field ? ` • ${edu.field}` : ''}
                          {edu.grade ? ` • ${edu.grade}` : ''}
                        </small>
                      </div>
                      <small className="text-muted">
                        {[edu.startYear, edu.endYear].filter(Boolean).join(' - ')}
                      </small>
                    </div>
                  ))}
                </>
              )}
            </div>

            {draft.aiFeedback?.summary && (
              <div className="card border-0 shadow-sm mt-3 no-print">
                <div className="card-body">
                  <h6 className="fw-bold">🤖 Saved AI Resume Feedback</h6>
                  <p className="small mb-2">{draft.aiFeedback.summary}</p>
                  {draft.aiFeedback.strengths?.length > 0 && (
                    <div className="small mb-2">
                      <strong>Strengths:</strong> {draft.aiFeedback.strengths.join('; ')}
                    </div>
                  )}
                  {draft.aiFeedback.improvements?.length > 0 && (
                    <div className="small text-muted">
                      <strong>Improvements:</strong> {draft.aiFeedback.improvements.join('; ')}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
