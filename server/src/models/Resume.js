import mongoose from 'mongoose';

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Resume title is required'],
      trim: true,
      default: 'My Career Resume',
    },
    personalInfo: {
      fullName: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      location: { type: String, trim: true, default: '' },
      linkedin: { type: String, trim: true, default: '' },
      github: { type: String, trim: true, default: '' },
      portfolio: { type: String, trim: true, default: '' },
      summary: { type: String, trim: true, maxlength: 2000, default: '' },
    },
    skills: [{ type: String, trim: true }],
    education: [
      {
        institution: { type: String, trim: true, default: '' },
        degree: { type: String, trim: true, default: '' },
        field: { type: String, trim: true, default: '' },
        startYear: { type: String, trim: true, default: '' },
        endYear: { type: String, trim: true, default: '' },
        grade: { type: String, trim: true, default: '' },
      },
    ],
    experience: [
      {
        company: { type: String, trim: true, default: '' },
        role: { type: String, trim: true, default: '' },
        startDate: { type: String, trim: true, default: '' },
        endDate: { type: String, trim: true, default: '' },
        description: { type: String, trim: true, default: '' },
      },
    ],
    projects: [
      {
        title: { type: String, trim: true, default: '' },
        techStack: { type: String, trim: true, default: '' },
        link: { type: String, trim: true, default: '' },
        description: { type: String, trim: true, default: '' },
      },
    ],
    aiFeedback: {
      summary: { type: String, default: '' },
      strengths: [{ type: String }],
      improvements: [{ type: String }],
      updatedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

export const Resume = mongoose.model('Resume', resumeSchema);
