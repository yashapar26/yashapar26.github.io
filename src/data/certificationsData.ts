// Certifications data — verified from provided credentials
export interface Certification {
  id: string
  title: string
  issuer: string
  issueDate: string
  credentialId?: string
  verificationUrl?: string
  imageUrl?: string
  category: 'ai-ml' | 'cybersecurity' | 'business' | 'cloud' | 'database' | 'analytics'
  priority: number
}

export const certifications: Certification[] = [
  {
    id: 'deloitte-forage-technology-job-simulation',
    title: 'Technology Job Simulation',
    issuer: 'Deloitte / Forage',
    issueDate: '2026-11-02',
    category: 'business',
    priority: 1,
  },
  {
    id: 'python-essentials-1',
    title: 'Python Essentials 1',
    issuer: 'Cisco Networking Academy',
    issueDate: '2026-11-02',
    credentialId: '647692824311',
    category: 'business',
    priority: 2,
  },
  {
    id: 'fundamentals-of-cybersecurity',
    title: 'Fundamentals of Cybersecurity I',
    issuer: 'Cisco Networking Academy',
    issueDate: '2026-11-02',
    credentialId: '648774228701',
    category: 'cybersecurity',
    priority: 3,
  },
  {
    id: 'mongodb-basics-for-students',
    title: 'MongoDB Basics for Students',
    issuer: 'MongoDB University',
    issueDate: '2026-11-04',
    verificationUrl: 'https://www.credly.com/badges/de204cc7-aa66-453b-8cb0-994ceb11d47f',
    category: 'database',
    priority: 4,
  },
  {
    id: 'mongodb-core-concepts-architecture',
    title: 'MongoDB Overview: Core Concepts and Architecture',
    issuer: 'MongoDB University',
    issueDate: '2026-11-05',
    verificationUrl: 'https://www.credly.com/badges/db9367f3-5bf1-4b15-b441-5e99293c542b',
    category: 'database',
    priority: 5,
  },
  {
    id: 'introduction-to-gen-ai',
    title: 'Introduction to Gen AI',
    issuer: 'Unstop',
    issueDate: '2026-11-02',
    category: 'ai-ml',
    priority: 6,
  },
  {
    id: 'cloud-computing-ai',
    title: 'Cloud Computing with AI',
    issuer: 'Unstop',
    issueDate: '2026-11-02',
    category: 'cloud',
    priority: 7,
  },
  {
    id: 'node-js-unstop',
    title: 'Node JS',
    issuer: 'Unstop',
    issueDate: '2026-11-02',
    category: 'business',
    priority: 8,
  },
  {
    id: 'power-bi-micro-course',
    title: '30 Days Power BI Micro Course',
    issuer: 'SkillCourse',
    issueDate: '2026-11-02',
    category: 'analytics',
    priority: 9,
  },
]

export const getCertificationsByCategory = (category: Certification['category']): Certification[] => {
  return certifications
    .filter((cert) => cert.category === category)
    .sort((a, b) => a.priority - b.priority)
}

export const getAllCertifications = (): Certification[] => {
  return certifications.sort((a, b) => a.priority - b.priority)
}