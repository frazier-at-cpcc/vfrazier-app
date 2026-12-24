// Groups on /resources, in page order. Each card in src/content/resources names one of these ids as its `topic`.
export const RESOURCE_TOPICS = [
  { id: 'exam-prep', label: 'Exam prep', intro: 'Course notes and practice for CompTIA and AWS certifications.' },
  { id: 'linux', label: 'Linux and servers', intro: 'Practice labs, course materials, and references for Linux and Proxmox VE.' },
  { id: 'ai-teaching', label: 'AI for educators', intro: 'Prompts, policy language, and workshop materials for teaching with and about AI.' },
  { id: 'courses', label: 'Courses and labs', intro: 'Complete course content and lab designs to adapt for your own classes.' },
  { id: 'tools', label: 'Apps and tools', intro: 'Software to try or build on.' },
] as const;

export const TOPIC_IDS = RESOURCE_TOPICS.map((t) => t.id) as [string, ...string[]];
