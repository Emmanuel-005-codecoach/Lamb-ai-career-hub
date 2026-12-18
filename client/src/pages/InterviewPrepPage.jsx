import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import StatusAlert from '../components/StatusAlert.jsx';

/**
 * Interview Preparation page replacing empty interview.html.
 * Generates AI questions, persists InterviewSessions in MongoDB, and evaluates answers.
 */
export default function InterviewPrepPage() {
  const [aiStatus, setAiStatus] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [answers, setAnswers] = useState({});

  const [targetRole, setTargetRole] = useState('Frontend Developer');
  const [experienceLevel, setExperienceLevel] = useState('Fresher');
  const [focusArea, setFocusArea] = useState('Technical & Behavioral');
  const [count, setCount] = useState(5);

  const [loadingSessions, setLoadingSessions] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [evaluatingId, setEvaluatingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/ai/status')
      .then(setAiStatus)
      .catch(() => setAiStatus({ configured: false }));

    apiRequest('/ai/interview-sessions')
      .then((res) => {
        const list = res.sessions || [];
        setSessions(list);
        if (list[0]) setActiveSession(list[0]);
      })
      .catch((err) => setError(err.message || 'Unable to load interview sessions.'))
      .finally(() => setLoadingSessions(false));
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    if (!targetRole.trim()) {
      setError('Target role is required.');
      return;
    }

    setGenerating(true);
    try {
      const res = await apiRequest('/ai/interview-questions', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: targetRole.trim(),
          experienceLevel,
          focusArea: focusArea.trim(),
          count: Number(count),
        }),
      });
      setSessions((prev) => [res.session, ...prev]);
      setActiveSession(res.session);
    } catch (err) {
      setError(err.message || 'Failed to generate interview questions.');
    } finally {
      setGenerating(false);
    }
  };

  const handleEvaluateAnswer = async (questionId) => {
    const userAnswer = answers[questionId] || '';
    if (!userAnswer.trim()) {
      setError('Please write an answer before submitting for evaluation.');
      return;
    }

    setError('');
    setEvaluatingId(questionId);
    try {
      const res = await apiRequest(
        `/ai/interview-sessions/${activeSession._id}/evaluate`,
        {
          method: 'POST',
          body: JSON.stringify({ questionId, userAnswer: userAnswer.trim() }),
        }
      );
      setActiveSession(res.session);
      setSessions((prev) =>
        prev.map((s) => (s._id === res.session._id ? res.session : s))
      );
    } catch (err) {
      setError(err.message || 'Failed to evaluate answer.');
    } finally {
      setEvaluatingId(null);
    }
  };

  const handleDeleteSession = async (sessionId) => {
    if (!window.confirm('Delete this interview practice session?')) return;
    try {
      await apiRequest(`/ai/interview-sessions/${sessionId}`, { method: 'DELETE' });
      const remaining = sessions.filter((s) => s._id !== sessionId);
      setSessions(remaining);
      if (activeSession?._id === sessionId) {
        setActiveSession(remaining[0] || null);
      }
    } catch (err) {
      setError(err.message || 'Failed to delete session.');
    }
  };

  return (
    <section className="py-4">
      <div className="container">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h2 className="fw-bold mb-1">Interview Preparation 🎯</h2>
            <p className="text-muted mb-0">
              Generate role-specific questions, practice answers, and get AI scoring stored in MongoDB
            </p>
          </div>
          {aiStatus && (
            <span
              className={`badge px-3 py-2 ${
                aiStatus.configured ? 'text-bg-success' : 'text-bg-warning'
              }`}
            >
              {aiStatus.configured
                ? `AI Ready (${aiStatus.provider})`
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

        <div className="row g-4">
          {/* Left Column: Generator + Saved Sessions */}
          <div className="col-lg-4">
            <form onSubmit={handleGenerate} className="card border-0 shadow-sm rounded-4 mb-4">
              <div className="card-body p-4">
                <h5 className="fw-bold mb-3">New Practice Session</h5>
                <div className="mb-3">
                  <label className="form-label fw-semibold small">Target Role</label>
                  <input
                    type="text"
                    className="form-control"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold small">Experience Level</label>
                  <select
                    className="form-select"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                  >
                    <option value="Fresher">Fresher</option>
                    <option value="Internship">Internship</option>
                    <option value="Junior">Junior</option>
                    <option value="Mid-Level">Mid-Level</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold small">Focus Area</label>
                  <input
                    type="text"
                    className="form-control"
                    value={focusArea}
                    onChange={(e) => setFocusArea(e.target.value)}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold small">Questions</label>
                  <select
                    className="form-select"
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                  >
                    <option value={3}>3 Questions</option>
                    <option value={5}>5 Questions</option>
                    <option value={8}>8 Questions</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-primary w-100" disabled={generating}>
                  {generating ? 'Generating Questions...' : 'Start Interview Session'}
                </button>
              </div>
            </form>

            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body p-4">
                <h6 className="fw-bold mb-3">Saved Sessions ({sessions.length})</h6>
                {loadingSessions ? (
                  <p className="text-muted small mb-0">Loading sessions...</p>
                ) : sessions.length === 0 ? (
                  <p className="text-muted small mb-0">
                    No saved sessions yet. Generate your first practice set above.
                  </p>
                ) : (
                  <div className="list-group list-group-flush">
                    {sessions.map((sess) => (
                      <div
                        key={sess._id}
                        className={`list-group-item px-0 d-flex justify-content-between align-items-center ${
                          activeSession?._id === sess._id ? 'fw-bold text-primary' : ''
                        }`}
                      >
                        <button
                          type="button"
                          className="btn btn-link text-start text-decoration-none p-0 flex-grow-1"
                          onClick={() => setActiveSession(sess)}
                        >
                          <div>{sess.targetRole}</div>
                          <small className="text-muted">
                            {sess.experienceLevel} • {sess.questions?.length || 0} Qs
                          </small>
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm ms-2"
                          onClick={() => handleDeleteSession(sess._id)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Active Session Questions */}
          <div className="col-lg-8">
            {activeSession ? (
              <div>
                <div className="card border-0 shadow-sm rounded-4 mb-3">
                  <div className="card-body p-4">
                    <h4 className="fw-bold mb-1">{activeSession.targetRole}</h4>
                    <p className="text-muted small mb-0">
                      {activeSession.experienceLevel} • {activeSession.focusArea}
                    </p>
                  </div>
                </div>

                {(activeSession.questions || []).map((q, idx) => (
                  <div key={q._id} className="card border-0 shadow-sm rounded-4 mb-3">
                    <div className="card-body p-4">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <span className="badge my-badge text-dark">
                          Q{idx + 1} • {q.topic}
                        </span>
                        <span
                          className={`badge text-bg-${
                            q.difficulty === 'Hard'
                              ? 'danger'
                              : q.difficulty === 'Easy'
                              ? 'success'
                              : 'warning'
                          }`}
                        >
                          {q.difficulty}
                        </span>
                      </div>

                      <h6 className="fw-bold mb-2">{q.question}</h6>

                      {q.sampleAnswerTips && (
                        <details className="mb-3 small text-muted">
                          <summary className="cursor-pointer fw-semibold">
                            View Answer Tips
                          </summary>
                          <p className="mt-1 mb-0">{q.sampleAnswerTips}</p>
                        </details>
                      )}

                      <textarea
                        rows="3"
                        className="form-control mb-2"
                        placeholder="Write your practice answer here..."
                        value={
                          answers[q._id] !== undefined ? answers[q._id] : q.userAnswer || ''
                        }
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [q._id]: e.target.value }))
                        }
                      />

                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        disabled={evaluatingId === q._id}
                        onClick={() => handleEvaluateAnswer(q._id)}
                      >
                        {evaluatingId === q._id
                          ? 'Evaluating...'
                          : 'Evaluate Answer with AI'}
                      </button>

                      {q.aiFeedback && (
                        <div className="alert alert-info mt-3 mb-0">
                          <div className="fw-bold mb-1">
                            AI Evaluation Score: {q.score ?? '-'}/10
                          </div>
                          <p className="small mb-0">{q.aiFeedback}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="card border-0 shadow-sm rounded-4 p-5 text-center text-muted">
                Start a new interview practice session on the left to generate questions and receive AI feedback.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
