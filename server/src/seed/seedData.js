import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Job } from '../models/Job.js';
import { Post } from '../models/Post.js';
import { Resume } from '../models/Resume.js';

/**
 * Seeds realistic sample accounts, jobs, community posts, and a resume.
 * Safe to run repeatedly; skips creation if sample users already exist.
 */
export async function seedDatabase() {
  const existingStudent = await User.findOne({ email: 'student@lamb.dev' });
  if (existingStudent) {
    return { skipped: true, message: 'Sample data already exists.' };
  }

  const student = await User.create({
    fullName: 'Emmanuel George',
    email: 'student@lamb.dev',
    password: 'Password@123',
    role: 'student',
    headline: 'Web Developer | B.Tech Computer Science Student',
    location: 'Kochi, India',
    bio: 'Building full-stack web applications and exploring AI-assisted developer tooling.',
    skills: ['HTML', 'CSS', 'Bootstrap', 'JavaScript', 'React', 'Node.js', 'MongoDB'],
    education: [
      {
        institution: 'Cochin University of Science and Technology',
        degree: 'B.Tech',
        field: 'Computer Science & Engineering',
        year: '2027',
        description: 'Third Year Student',
      },
    ],
    projects: [
      {
        title: 'LAMB - AI Career Hub',
        description:
          'LinkedIn-style AI career platform built with React, Bootstrap 5, Node.js, Express, and MongoDB.',
        technologies: ['React', 'Express', 'MongoDB', 'Bootstrap'],
      },
    ],
  });

  const recruiterOne = await User.create({
    fullName: 'Ananya Menon',
    email: 'recruiter@lamb.dev',
    password: 'Password@123',
    role: 'recruiter',
    company: 'TechNova Labs',
    headline: 'Technical Recruiter at TechNova Labs',
    location: 'Bangalore, India',
  });

  const recruiterTwo = await User.create({
    fullName: 'Rohan Nair',
    email: 'hiring@cloudscale.dev',
    password: 'Password@123',
    role: 'recruiter',
    company: 'CloudScale Systems',
    headline: 'Engineering Talent Partner',
    location: 'Remote',
  });

  const jobs = await Job.insertMany([
    {
      title: 'Frontend Developer Intern',
      company: 'TechNova Labs',
      location: 'Kochi',
      jobType: 'Internship',
      salary: '₹25,000/month',
      description:
        'Work with our product engineering team to build accessible, responsive React interfaces using Bootstrap 5 and REST APIs.',
      requirements: [
        'Strong foundation in HTML5, CSS3, and modern JavaScript (ES6+)',
        'Hands-on projects using React and Bootstrap',
        'Understanding of REST APIs and Git workflows',
      ],
      skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Bootstrap'],
      postedBy: recruiterOne._id,
    },
    {
      title: 'Backend Node.js Developer',
      company: 'CloudScale Systems',
      location: 'Bangalore',
      jobType: 'Full Time',
      salary: '₹8 - 12 LPA',
      description:
        'Design and maintain scalable REST services using Node.js, Express, and MongoDB with clean authentication and automated test suites.',
      requirements: [
        'Experience with Express.js and Mongoose schema design',
        'Knowledge of JWT authentication and RBAC',
        'Familiarity with unit and integration testing',
      ],
      skills: ['Node.js', 'Express', 'MongoDB', 'JWT', 'REST APIs'],
      postedBy: recruiterTwo._id,
    },
    {
      title: 'Full Stack MERN Intern',
      company: 'TechNova Labs',
      location: 'Remote',
      jobType: 'Internship',
      salary: '₹30,000/month',
      description:
        'End-to-end feature ownership across our React frontend and Express/MongoDB backend with mentorship from senior engineers.',
      requirements: [
        'Full-stack academic or personal projects in MERN',
        'Good problem-solving and communication skills',
      ],
      skills: ['React', 'Node.js', 'Express', 'MongoDB'],
      postedBy: recruiterOne._id,
    },
    {
      title: 'Junior Data Analyst',
      company: 'CloudScale Systems',
      location: 'Kochi',
      jobType: 'Full Time',
      salary: '₹6 - 8 LPA',
      description:
        'Analyze product adoption metrics, build dashboards, and partner with engineering teams to surface actionable insights.',
      requirements: [
        'Strong SQL and Python data analysis skills',
        'Experience communicating metrics clearly to stakeholders',
      ],
      skills: ['Python', 'SQL', 'Data Visualization', 'Excel'],
      postedBy: recruiterTwo._id,
    },
    {
      title: 'AI Product Engineering Intern',
      company: 'TechNova Labs',
      location: 'Remote',
      jobType: 'Remote',
      salary: '₹35,000/month',
      description:
        'Integrate LLM-powered workflows, prompt evaluation pipelines, and interactive user experiences for career tools.',
      requirements: [
        'Experience integrating REST APIs in JavaScript or Python',
        'Curiosity about prompt engineering and structured outputs',
      ],
      skills: ['JavaScript', 'Python', 'APIs', 'React'],
      postedBy: recruiterOne._id,
    },
  ]);

  await Post.insertMany([
    {
      author: recruiterOne._id,
      category: 'job-share',
      tags: ['internship', 'react', 'kochi'],
      content:
        'We just opened applications for Frontend & Full Stack MERN Internships at TechNova Labs! Build clean portfolio projects and apply directly on the Jobs tab.',
      likes: [student._id],
      comments: [
        {
          author: student._id,
          text: 'Excited to apply! Are live portfolio links helpful in the cover note?',
        },
      ],
    },
    {
      author: student._id,
      category: 'achievement',
      tags: ['mern', 'lamb', 'learning'],
      content:
        'Just shipped JWT authentication and MongoDB persistence for LAMB AI Career Hub! Clean separation between models, controllers, and React routes makes a huge difference.',
      likes: [recruiterOne._id, recruiterTwo._id],
      comments: [],
    },
    {
      author: recruiterTwo._id,
      category: 'career-tip',
      tags: ['resume', 'fresher', 'interviews'],
      content:
        'Recruiter tip for freshers: Quantify impact on your project bullets (e.g., "Reduced API response time by 35%" or "Built 12 automated tests") instead of only listing tech stacks.',
      likes: [student._id],
      comments: [],
    },
  ]);

  await Resume.create({
    user: student._id,
    title: 'Full Stack Developer Intern Resume',
    personalInfo: {
      fullName: 'Emmanuel George',
      email: 'student@lamb.dev',
      location: 'Kochi, India',
      summary:
        'B.Tech Computer Science student passionate about building user-centric MERN web applications and practical AI tools.',
    },
    skills: ['HTML', 'CSS', 'Bootstrap', 'JavaScript', 'React', 'Node.js', 'Express', 'MongoDB'],
    education: [
      {
        institution: 'Cochin University of Science and Technology',
        degree: 'B.Tech',
        field: 'Computer Science & Engineering',
        startYear: '2023',
        endYear: '2027',
        grade: '8.7 CGPA',
      },
    ],
    projects: [
      {
        title: 'LAMB - AI Career Hub',
        techStack: 'React, Bootstrap 5, Node.js, Express, MongoDB',
        description:
          'Built a role-based career portal featuring job applications, community feed, resume builder, and AI career assistant.',
      },
    ],
  });

  return {
    skipped: false,
    usersCreated: 3,
    jobsCreated: jobs.length,
    postsCreated: 3,
  };
}

const isCliRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCliRun) {
  connectDB()
    .then(() => seedDatabase())
    .then((result) => {
      console.log('Seed result:', result);
      return mongoose.disconnect();
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
