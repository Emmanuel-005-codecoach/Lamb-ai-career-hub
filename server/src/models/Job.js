import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: 120,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: 120,
    },
    location: {
      type: String,
      required: [true, 'Job location is required'],
      trim: true,
    },
    jobType: {
      type: String,
      enum: {
        values: ['Internship', 'Full Time', 'Part Time', 'Remote', 'Contract'],
        message: 'Invalid job type',
      },
      required: [true, 'Job type is required'],
    },
    salary: {
      type: String,
      trim: true,
      default: 'Competitive',
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      maxlength: 5000,
    },
    requirements: [{ type: String, trim: true }],
    skills: [{ type: String, trim: true }],
    status: {
      type: String,
      enum: ['open', 'closed'],
      default: 'open',
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

jobSchema.index({ title: 'text', company: 'text', location: 'text', description: 'text' });

export const Job = mongoose.model('Job', jobSchema);
