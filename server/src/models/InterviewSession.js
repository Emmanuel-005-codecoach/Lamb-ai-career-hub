import mongoose from 'mongoose';

const interviewQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    topic: { type: String, trim: true, default: 'General' },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
    },
    sampleAnswerTips: { type: String, trim: true, default: '' },
    userAnswer: { type: String, trim: true, default: '' },
    aiFeedback: { type: String, trim: true, default: '' },
    score: { type: Number, min: 0, max: 10, default: null },
  },
  { _id: true }
);

const interviewSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    targetRole: {
      type: String,
      required: [true, 'Target role is required'],
      trim: true,
    },
    experienceLevel: {
      type: String,
      enum: ['Fresher', 'Internship', 'Junior', 'Mid-Level'],
      default: 'Fresher',
    },
    focusArea: {
      type: String,
      trim: true,
      default: 'Technical & Behavioral',
    },
    questions: [interviewQuestionSchema],
  },
  { timestamps: true }
);

export const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);
