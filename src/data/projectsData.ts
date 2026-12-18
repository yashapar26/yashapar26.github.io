// Portfolio projects data - Verifiably sourced from GitHub repositories
export interface Project {
  id: string;
  title: string;
  description: string;
  technologies: string[];
  githubUrl: string;
  liveUrl?: string; // Only if live demo exists
  imageUrl: string;
  featured?: boolean;
  order?: number;
  achievements?: string[];
  timeframe?: string;
  role?: string;
}

export const projects: Project[] = [
  {
    id: 'acet-attendance-system',
    title: 'ACET Attendance Management System',
    description: 'Attendance web app for Anuradha College of Engineering and Technology (ACET). Handles student registration, course setup, daily roll tracking, and summary reports.',
    technologies: ['Python', 'Django', 'HTML', 'CSS', 'JavaScript', 'SQLite'],
    githubUrl: 'https://github.com/rajkumar70/ACET-Attendance-Management-system',
    imageUrl: '/images/projects/acet-attendance.webp',
    featured: true,
    order: 1,
    achievements: [
      'Built the full-stack Django app for ACET',
      'Added student enrollment and course setup views',
      'Created daily attendance tracking and report export pages',
      'Stored student records in SQLite',
    ],
    timeframe: 'Academic Project - 2024',
    role: 'Full-Stack Developer',
  },
  {
    id: 'next-gen-college-website',
    title: 'Royal Imperial College Website',
    description: 'College website for Royal Imperial College with course catalogs, department navigation, and dynamic content served from Node.js and Express.',
    technologies: ['React.js', 'Node.js', 'Express.js', 'HTML', 'CSS', 'JavaScript'],
    githubUrl: 'https://github.com/rajkumar70/Next-Gen-College-Website-ROYAL-IMPERIAL-College-A-Legacy-of-Excellence',
    imageUrl: '/images/projects/royal-college.webp',
    featured: true,
    order: 2,
    achievements: [
      'Built mobile-friendly React pages in HTML, CSS, and JavaScript',
      'Added a Node.js and Express backend for site content updates',
      'Structured department and course pages for quick browsing',
      'Combined campus history pages with active program details',
    ],
    timeframe: 'Academic Project - 2023',
    role: 'Frontend Developer & UI Designer',
  },
  {
    id: 'openai-gemini-integration',
    title: 'OpenAI and Gemini API Integration',
    description: 'Flask and JavaScript service connecting the OpenAI and Gemini APIs with prompt templates and multi-turn conversation state.',
    technologies: ['Python', 'OpenAI API', 'Gemini API', 'Flask', 'JavaScript'],
    githubUrl: 'https://github.com/rajkumar70/openai-gemini',
    imageUrl: '/images/projects/openai-gemini.webp',
    order: 3,
    achievements: [
      'Integrated OpenAI and Gemini API clients in a Python Flask server',
      'Added custom prompt templates and request validation',
      'Maintained conversation context across sequential calls',
      'Built a JavaScript frontend to send prompts and display replies',
    ],
    timeframe: 'Personal Project - 2024',
    role: 'Backend Developer & AI Integration Specialist',
  },
];

export const getFeaturedProjects = (): Project[] => {
  return projects.filter(project => project.featured).sort((a, b) => (a.order || 0) - (b.order || 0));
};

export const getAllProjects = (): Project[] => {
  return projects.sort((a, b) => (a.order || 0) - (b.order || 0));
};