import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusAlert from '../components/StatusAlert.jsx';

/**
 * AI Career Assistant connected to real server-side Gemini/OpenAI endpoints.
 * Displays transparent server configuration status instead of faking responses.
 */
export default function AIAssistantPage() {
  const { user } = useAuth();
  const [aiStatus, setAiStatus] = useState(null);
  const [activeTab, setActiveTab] = useState('recommendations');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Tab 1: Career Recommendations
  const [careerGoal, setCareerGoal] = useState('');
  const [interests, setInterests] = useState('');
  const [skillsInput, setSkillsInput] = useState((user?.skills || []).join(', '));
  const [recommendations, setRecommendations] = useState(null);

  // Tab 2: Skill Gap Suggestions
  const [targetRole, setTargetRole] = useState('Full Stack MERN Developer');
  const [skillAnalysis, setSkillAnalysis] = useState(null);

  // Tab 3: Resume Feedback
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [resumeTargetRole, setResumeTargetRole] = useState('Software Engineer Intern');
  const [resumeFeedback, setResumeFeedback] = useState(null);

  useEffect(() => {
    apiRequest('/ai/status')
      .then(setAiStatus)
      .catch(() => setAiStatus({ configured: false, message: 'Unable to check AI status.' }));

    apiRequest('/resumes')
      .then((res) => {
        const list = res.resumes || [];
        setResumes(list);
        if (list[0]) setSelectedResumeId(list[0]._id);
      })
      .catch(() => {});
  }, []);

  const handleRecommendations = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest('/ai/recommendations', {
        method: 'POST',
        body: JSON.stringify({
          careerGoal,
          interests,
          currentSkills: skillsInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      setRecommendations(res.recommendations);
    } catch (err) {
      setError(err.message || 'Unable to generate recommendations.');
    } finally {
      setLoading(false);
    }
  };

  const handleSkillSuggestions = async (e) => {
    e.preventDefault();
    setError('');
    if (!targetRole.trim()) {
      setError('Please enter a target role.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest('/ai/skill-suggestions', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: targetRole.trim(),
          currentSkills: skillsInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      setSkillAnalysis(res.analysis);
    } catch (err) {
      setError(err.message || 'Unable to analyze skills.');
    } finally {
      setLoading(false);
    }
  };

  const handleResumeFeedback = async (e) => {
    e.preventDefault();
    setError('');
    if (!selectedResumeId) {
      setError('Please create and save a resume in the Resume Builder first.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest('/ai/resume-feedback', {
        method: 'POST',
        body: JSON.stringify({
          resumeId: selectedResumeId,
          targetRole: resumeTargetRole,
        }),
      });
      setResumeFeedback(res.feedback);
    } catch (err) {
      setError(err.message || 'Unable to analyze resume.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-4">
      <div className="container">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h2 className="fw-bold mb-1">AI Career Assistant 🤖</h2>
            <p className="text-muted mb-0">
              Server-side AI career roadmaps, skill gap analysis, and resume feedback
            </p>
          </div>
          {aiStatus && (
            <span
              className={`badge px-3 py-2 ${
                aiStatus.configured ? 'text-bg-success' : 'text-bg-warning'
              }`}
            >
              {aiStatus.configured
                ? `Connected: ${aiStatus.provider} (${aiStatus.model})`
                : 'AI Key Not Configured'}
            </span>
          )}
        </div>

        {aiStatus && !aiStatus.configured && (
          <div className="alert alert-warning">
            <strong>Server AI Setup Required:</strong> {aiStatus.message}
          </div>
        )}

        <StatusAlert message={error} onClose={() => setError('')} />

        {/* Navigation Tabs */}
        <ul className="nav nav-pills mb-4 gap-2">
          <li className="nav-item">
            <button
              type="button"
              className={`nav-link ${activeTab === 'recommendations' ? 'active' : ''}`}
              onClick={() => setActiveTab('recommendations')}
            >
              Career Recommendations
            </button>
          </li>
          <li className="nav-item">
            <button
              type="button"
              className={`nav-link ${activeTab === 'skills' ? 'active' : ''}`}
              onClick={() => setActiveTab('skills')}
            >
              Skill Improvement Plan
            </button>
          </li>
          <li className="nav-item">
            <button
              type="button"
              className={`nav-link ${activeTab === 'resume' ? 'active' : ''}`}
              onClick={() => setActiveTab('resume')}
            >
              Resume Feedback
            </button>
          </li>
        </ul>

        {activeTab === 'recommendations' && (
          <div className="row g-4">
            <div className="col-lg-5">
              <form onSubmit={handleRecommendations} className="card border-0 shadow-sm rounded-4">
                <div className="card-body p-4">
                  <h5 className="fw-bold mb-3">Your Career Profile</h5>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Career Goal</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Full Stack Engineer at a product startup"
                      value={careerGoal}
                      onChange={(e) => setCareerGoal(e.target.value)}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Interests</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Web UI, APIs, Cloud, AI apps"
                      value={interests}
                      onChange={(e) => setInterests(e.target.value)}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Current Skills</label>
                    <textarea
                      rows="2"
                      className="form-control"
                      placeholder="React, JavaScript, Node.js, MongoDB"
                      value={skillsInput}
                      onChange={(e) => setSkillsInput(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                    {loading ? 'Generating Roadmap...' : 'Generate Career Recommendations'}
                  </button>
                </div>
              </form>
            </div>

            <div className="col-lg-7">
              {recommendations ? (
                <div className="card border-0 shadow-sm rounded-4">
                  <div className="card-body p-4">
                    <h5 className="fw-bold mb-3">Recommended Roles</h5>
                    {(recommendations.recommendedRoles || []).map((role, idx) => (
                      <div key={idx} className="border rounded-3 p-3 mb-2">
                        <div className="d-flex justify-content-between">
                          <strong>{role.title}</strong>
                          <span className="badge my-badge text-dark">{role.salaryRange}</span>
                        </div>
                        <p className="small text-muted mb-0 mt-1">{role.fitReason}</p>
                      </div>
                    ))}

                    <h6 className="fw-bold mt-4">Roadmap Steps</h6>
                    <ul className="small">
                      {(recommendations.roadmapSteps || []).map((step, idx) => (
                        <li key={idx} className="mb-1">
                          <strong>{step.step}</strong> ({step.timeline}): {step.details}
                        </li>
                      ))}
                    </ul>

                    {recommendations.projectIdeas?.length > 0 && (
                      <>
                        <h6 className="fw-bold mt-3">Project Ideas</h6>
                        <ul className="small mb-0">
                          {recommendations.projectIdeas.map((p, idx) => (
                            <li key={idx}>{p}</li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="card border-0 shadow-sm rounded-4 h-100 d-flex align-items-center justify-content-center p-5 text-center text-muted">
                  Submit your goals and skills to receive AI-tailored roles, project ideas, and a learning roadmap.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'skills' && (
          <div className="row g-4">
            <div className="col-lg-5">
              <form onSubmit={handleSkillSuggestions} className="card border-0 shadow-sm rounded-4">
                <div className="card-body p-4">
                  <h5 className="fw-bold mb-3">Target Role Analysis</h5>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Target Role</label>
                    <input
                      type="text"
                      className="form-control"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Current Skills</label>
                    <textarea
                      rows="3"
                      className="form-control"
                      value={skillsInput}
                      onChange={(e) => setSkillsInput(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                    {loading ? 'Analyzing Skills...' : 'Analyze Skill Gaps'}
                  </button>
                </div>
              </form>
            </div>

            <div className="col-lg-7">
              {skillAnalysis ? (
                <div className="card border-0 shadow-sm rounded-4">
                  <div className="card-body p-4">
                    <h5 className="fw-bold mb-3">
                      Skill Gap Report: {skillAnalysis.targetRole}
                    </h5>
                    <h6 className="fw-bold">Priority Missing Skills</h6>
                    {(skillAnalysis.missingSkills || []).map((item, idx) => (
                      <div key={idx} className="border rounded-3 p-2 px-3 mb-2">
                        <div className="d-flex justify-content-between">
                          <strong>{item.skill}</strong>
                          <span className="badge text-bg-warning">{item.priority}</span>
                        </div>
                        <small className="text-muted">{item.reason}</small>
                      </div>
                    ))}

                    <h6 className="fw-bold mt-4">Action Plan</h6>
                    <ul className="small mb-0">
                      {(skillAnalysis.actionPlan || []).map((step, idx) => (
                        <li key={idx} className="mb-1">
                          <strong>{step.week}:</strong> {step.focus} — <em>{step.deliverable}</em>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="card border-0 shadow-sm rounded-4 h-100 d-flex align-items-center justify-content-center p-5 text-center text-muted">
                  Choose a target role to identify high-impact missing skills and a week-by-week plan.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'resume' && (
          <div className="row g-4">
            <div className="col-lg-5">
              <form onSubmit={handleResumeFeedback} className="card border-0 shadow-sm rounded-4">
                <div className="card-body p-4">
                  <h5 className="fw-bold mb-3">Analyze Saved Resume</h5>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Select Resume</label>
                    <select
                      className="form-select"
                      value={selectedResumeId}
                      onChange={(e) => setSelectedResumeId(e.target.value)}
                    >
                      {resumes.length === 0 && <option value="">No saved resumes found</option>}
                      {resumes.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Target Role</label>
                    <input
                      type="text"
                      className="form-control"
                      value={resumeTargetRole}
                      onChange={(e) => setResumeTargetRole(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    disabled={loading || resumes.length === 0}
                  >
                    {loading ? 'Reviewing Resume...' : 'Get AI Resume Feedback'}
                  </button>
                </div>
              </form>
            </div>

            <div className="col-lg-7">
              {resumeFeedback ? (
                <div className="card border-0 shadow-sm rounded-4">
                  <div className="card-body p-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h5 className="fw-bold mb-0">ATS &amp; Recruiter Feedback</h5>
                      <span className="badge text-bg-primary fs-6">
                        Est. Score: {resumeFeedback.atsScoreEstimate}/100
                      </span>
                    </div>
                    <p>{resumeFeedback.summary}</p>
                    <h6 className="fw-bold text-success">Strengths</h6>
                    <ul className="small">
                      {(resumeFeedback.strengths || []).map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                    <h6 className="fw-bold text-danger">Recommended Improvements</h6>
                    <ul className="small">
                      {(resumeFeedback.improvements || []).map((imp, idx) => (
                        <li key={idx}>{imp}</li>
                      ))}
                    </ul>
                    {resumeFeedback.keywordSuggestions?.length > 0 && (
                      <div className="d-flex flex-wrap gap-1 mt-3">
                        {resumeFeedback.keywordSuggestions.map((kw) => (
                          <span key={kw} className="badge my-badge text-dark">
                            +{kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="card border-0 shadow-sm rounded-4 h-100 d-flex align-items-center justify-content-center p-5 text-center text-muted">
                  Select one of your saved resumes to receive actionable ATS feedback stored right on your resume.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
