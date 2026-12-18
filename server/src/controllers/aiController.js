import { Resume } from '../models/Resume.js';
import { InterviewSession } from '../models/InterviewSession.js';
import { generateStructuredAiJson, getAiConfiguration } from '../services/aiService.js';

/**
 * GET /api/ai/status
 * Reports whether a real AI API key is configured on the server.
 */
export function getAiStatus(_req, res) {
  res.json(getAiConfiguration());
}

/**
 * POST /api/ai/recommendations
 * Generates personalized career role recommendations and a learning roadmap.
 */
export async function getCareerRecommendations(req, res, next) {
  try {
    const {
      careerGoal = '',
      interests = '',
      currentSkills = req.user.skills || [],
    } = req.body;

    const skillsList = Array.isArray(currentSkills)
      ? currentSkills
      : String(currentSkills)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const systemPrompt =
      'You are LAMB AI Career Coach for students and early-career engineers. Respond strictly in JSON with keys: recommendedRoles (array of {title, fitReason, salaryRange}), roadmapSteps (array of {step, timeline, details}), projectIdeas (array of string), learningResources (array of string).';

    const userPrompt = JSON.stringify({
      candidateName: req.user.fullName,
      headline: req.user.headline,
      education: req.user.education,
      currentSkills: skillsList,
      careerGoal: careerGoal || 'Software / Tech Career Growth',
      interests: interests || 'Full-stack web development and AI',
    });

    const result = await generateStructuredAiJson({ systemPrompt, userPrompt });
    res.json({ recommendations: result });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/ai/skill-suggestions
 * Analyzes missing skills for a target role and suggests a prioritized improvement plan.
 */
export async function getSkillSuggestions(req, res, next) {
  try {
    const { targetRole, currentSkills = req.user.skills || [] } = req.body;
    if (!targetRole || !targetRole.trim()) {
      return res.status(400).json({ message: 'Target role is required.' });
    }

    const skillsList = Array.isArray(currentSkills)
      ? currentSkills
      : String(currentSkills)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const systemPrompt =
      'You are LAMB AI Technical Mentor. Respond strictly in JSON with keys: targetRole (string), currentStrengths (array of string), missingSkills (array of {skill, priority, reason}), actionPlan (array of {week, focus, deliverable}).';

    const userPrompt = JSON.stringify({
      targetRole: targetRole.trim(),
      currentSkills: skillsList,
      education: req.user.education,
    });

    const result = await generateStructuredAiJson({ systemPrompt, userPrompt });
    res.json({ analysis: result });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/ai/resume-feedback
 * Evaluates a saved MongoDB resume (or submitted resumeData) and persists feedback when resumeId is provided.
 */
export async function getResumeFeedback(req, res, next) {
  try {
    const { resumeId, targetRole = 'Software Engineer', resumeData } = req.body;
    let resumeDoc = null;
    let payloadToReview = resumeData;

    if (resumeId) {
      resumeDoc = await Resume.findById(resumeId);
      if (!resumeDoc) {
        return res.status(404).json({ message: 'Resume not found.' });
      }
      if (resumeDoc.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'You can only review your own resumes.' });
      }
      payloadToReview = {
        title: resumeDoc.title,
        personalInfo: resumeDoc.personalInfo,
        skills: resumeDoc.skills,
        education: resumeDoc.education,
        experience: resumeDoc.experience,
        projects: resumeDoc.projects,
      };
    }

    if (!payloadToReview) {
      return res.status(400).json({ message: 'Provide a resumeId or resumeData to analyze.' });
    }

    const systemPrompt =
      'You are an ATS and technical recruiter reviewing a candidate resume. Respond strictly in JSON with keys: summary (string), atsScoreEstimate (number 0-100), strengths (array of string), improvements (array of string), keywordSuggestions (array of string).';

    const userPrompt = JSON.stringify({
      targetRole,
      resume: payloadToReview,
    });

    const feedback = await generateStructuredAiJson({ systemPrompt, userPrompt });

    if (resumeDoc) {
      resumeDoc.aiFeedback = {
        summary: feedback.summary || '',
        strengths: Array.isArray(feedback.strengths) ? feedback.strengths : [],
        improvements: Array.isArray(feedback.improvements) ? feedback.improvements : [],
        updatedAt: new Date(),
      };
      await resumeDoc.save();
    }

    res.json({ feedback, resume: resumeDoc });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/ai/interview-questions
 * Generates role-specific interview questions via AI and stores the session in MongoDB.
 */
export async function generateInterviewQuestions(req, res, next) {
  try {
    const {
      targetRole,
      experienceLevel = 'Fresher',
      focusArea = 'Technical & Behavioral',
      count = 5,
    } = req.body;

    if (!targetRole || !targetRole.trim()) {
      return res.status(400).json({ message: 'Target role is required.' });
    }

    const questionCount = Math.min(Math.max(Number(count) || 5, 1), 10);

    const systemPrompt =
      'You are an experienced technical interviewer. Respond strictly in JSON with key: questions (array of {question, topic, difficulty ("Easy"|"Medium"|"Hard"), sampleAnswerTips}).';

    const userPrompt = JSON.stringify({
      targetRole: targetRole.trim(),
      experienceLevel,
      focusArea,
      count: questionCount,
      candidateSkills: req.user.skills || [],
    });

    const aiData = await generateStructuredAiJson({ systemPrompt, userPrompt });
    const rawQuestions = Array.isArray(aiData.questions) ? aiData.questions : [];
    if (rawQuestions.length === 0) {
      return res.status(502).json({ message: 'AI failed to generate interview questions.' });
    }

    const normalizedQuestions = rawQuestions.map((q) => ({
      question: String(q.question || '').trim(),
      topic: String(q.topic || focusArea).trim(),
      difficulty: ['Easy', 'Medium', 'Hard'].includes(q.difficulty) ? q.difficulty : 'Medium',
      sampleAnswerTips: String(q.sampleAnswerTips || '').trim(),
    }));

    const session = await InterviewSession.create({
      user: req.user._id,
      targetRole: targetRole.trim(),
      experienceLevel,
      focusArea,
      questions: normalizedQuestions,
    });

    res.status(201).json({
      message: 'Interview practice session created.',
      session,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/ai/interview-sessions/:sessionId/evaluate
 * Evaluates a candidate's answer to a specific question and saves feedback + score in MongoDB.
 */
export async function evaluateInterviewAnswer(req, res, next) {
  try {
    const { questionId, userAnswer } = req.body;
    if (!questionId || !userAnswer || !userAnswer.trim()) {
      return res.status(400).json({ message: 'Question ID and your answer are required.' });
    }

    const session = await InterviewSession.findById(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Interview session not found.' });
    }

    if (session.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied to this interview session.' });
    }

    const questionItem = session.questions.id(questionId);
    if (!questionItem) {
      return res.status(404).json({ message: 'Question not found in this session.' });
    }

    const systemPrompt =
      'You are an interview coach evaluating a candidate answer. Respond strictly in JSON with keys: score (number 0 to 10), feedback (string covering strengths and specific improvements).';

    const userPrompt = JSON.stringify({
      targetRole: session.targetRole,
      experienceLevel: session.experienceLevel,
      question: questionItem.question,
      sampleAnswerTips: questionItem.sampleAnswerTips,
      candidateAnswer: userAnswer.trim(),
    });

    const evaluation = await generateStructuredAiJson({ systemPrompt, userPrompt });
    const parsedScore = Math.min(Math.max(Number(evaluation.score) || 0, 0), 10);

    questionItem.userAnswer = userAnswer.trim();
    questionItem.aiFeedback = String(evaluation.feedback || '').trim();
    questionItem.score = parsedScore;

    await session.save();
    res.json({
      message: 'Answer evaluated successfully.',
      evaluatedQuestion: questionItem,
      session,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/ai/interview-sessions
 * Lists the user's saved interview preparation sessions.
 */
export async function getInterviewSessions(req, res, next) {
  try {
    const sessions = await InterviewSession.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    res.json({ sessions });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/ai/interview-sessions/:sessionId
 * Deletes an interview session owned by the user.
 */
export async function deleteInterviewSession(req, res, next) {
  try {
    const session = await InterviewSession.findById(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Interview session not found.' });
    }

    if (session.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own sessions.' });
    }

    await session.deleteOne();
    res.json({ message: 'Interview session deleted.' });
  } catch (err) {
    next(err);
  }
}
