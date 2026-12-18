// Technical skills data - Verifiably based on professional profile and interests
export interface Skill {
  id: string;
  name: string;
  icon?: string;
  category: 'languages' | 'frontend' | 'backend' | 'databases' | 'analytics' | 'tools';
  level?: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  order?: number;
}

export const skills: Skill[] = [
  // Programming Languages
  {
    id: 'python',
    name: 'Python',
    icon: '🐍',
    category: 'languages',
    level: 'intermediate',
    order: 1,
  },
  {
    id: 'c',
    name: 'C',
    icon: '🔷',
    category: 'languages',
    level: 'intermediate',
    order: 2,
  },
  {
    id: 'cpp',
    name: 'C++',
    icon: '⚡',
    category: 'languages',
    level: 'intermediate',
    order: 3,
  },
  {
    id: 'java',
    name: 'Java',
    icon: '☕',
    category: 'languages',
    level: 'intermediate',
    order: 4,
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    icon: '🟨',
    category: 'languages',
    level: 'intermediate',
    order: 5,
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    icon: '🔷',
    category: 'languages',
    level: 'beginner',
    order: 6,
  },

  // Frontend Development
  {
    id: 'html',
    name: 'HTML',
    icon: '🌐',
    category: 'frontend',
    level: 'intermediate',
    order: 1,
  },
  {
    id: 'css',
    name: 'CSS',
    icon: '🎨',
    category: 'frontend',
    level: 'intermediate',
    order: 2,
  },
  {
    id: 'react',
    name: 'React.js',
    icon: '⚛️',
    category: 'frontend',
    level: 'beginner',
    order: 3,
  },
  {
    id: 'jsx',
    name: 'JSX',
    icon: '🔄',
    category: 'frontend',
    level: 'beginner',
    order: 4,
  },

  // Backend Development
  {
    id: 'nodejs',
    name: 'Node.js',
    icon: '🟢',
    category: 'backend',
    level: 'beginner',
    order: 1,
  },
  {
    id: 'express',
    name: 'Express.js',
    icon: '🚂',
    category: 'backend',
    level: 'beginner',
    order: 2,
  },

  // Databases
  {
    id: 'sql',
    name: 'SQL',
    icon: '🗃️',
    category: 'databases',
    level: 'intermediate',
    order: 1,
  },
  {
    id: 'mysql',
    name: 'MySQL',
    icon: '🐬',
    category: 'databases',
    level: 'intermediate',
    order: 2,
  },
  {
    id: 'mongodb',
    name: 'MongoDB',
    icon: '🍃',
    category: 'databases',
    level: 'beginner',
    order: 3,
  },

  // Data Analytics
  {
    id: 'power-bi',
    name: 'Power BI',
    icon: '📊',
    category: 'analytics',
    level: 'intermediate',
    order: 1,
  },
  {
    id: 'excel',
    name: 'Microsoft Excel',
    icon: '📈',
    category: 'analytics',
    level: 'intermediate',
    order: 2,
  },
  {
    id: 'data-analytics',
    name: 'Data Analytics',
    icon: '📈',
    category: 'analytics',
    level: 'intermediate',
    order: 3,
  },

  // Developer Tools
  {
    id: 'git',
    name: 'Git',
    icon: '📝',
    category: 'tools',
    level: 'intermediate',
    order: 1,
  },
  {
    id: 'github',
    name: 'GitHub',
    icon: '🐙',
    category: 'tools',
    level: 'intermediate',
    order: 2,
  },
];

export const getSkillsByCategory = (category: Skill['category']): Skill[] => {
  return skills.filter(skill => skill.category === category).sort((a, b) => (a.order || 0) - (b.order || 0));
};

export const getAllSkillCategories = (): Skill['category'][] => {
  return ['languages', 'frontend', 'backend', 'databases', 'analytics', 'tools'];
};