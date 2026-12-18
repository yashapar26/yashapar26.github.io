// Education data - Verifiably sourced from professional profile & resume
export interface Education {
  id: string
  degree: string
  institution: string
  branch: string
  duration: string
  expectedGraduation?: string
  status: 'completed' | 'current' | 'expected'
  cgpa?: string
  achievements?: string[]
  order?: number
}

export const education: Education[] = [
  {
    id: 'bachelor-of-engineering-it',
    degree: 'Bachelor of Engineering (B.E.)',
    institution: 'Anuradha College of Engineering & Technology, Chikhli',
    branch: 'Information Technology',
    duration: '2024-2028',
    expectedGraduation: '2028',
    status: 'current',
    achievements: [
      'Third-year Information Technology Engineering student',
      'Coursework in software development, web technologies, and programming',
      'Looks after campus computer labs alongside coursework and technical events',
    ],
    order: 1,
  },
  {
    id: 'iti-copa-buldhana',
    degree: 'ITI (Industrial Training Institute)',
    institution: 'Government Industrial Training Institute (GITI), Buldhana',
    branch: 'Computer Operator and Programming Assistant (COPA)',
    duration: 'Completed',
    status: 'completed',
    achievements: [
      'Vocational trade certificate in Computer Operator and Programming Assistant (COPA)',
      'Trained in programming basics, operating systems, and office software',
      'Practiced hardware troubleshooting, data entry, and basic networking',
    ],
    order: 2,
  },
]

export const getCurrentEducation = (): Education | undefined => {
  return education.find((edu) => edu.status === 'current')
}

export const getAllEducation = (): Education[] => {
  return education.sort((a, b) => (a.order || 0) - (b.order || 0))
}
