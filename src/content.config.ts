import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { TOPIC_IDS } from './data/resource-topics';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      category: z.enum([
        'Instructional Design',
        'AI & Workforce',
        'Teaching',
        'Cloud & Infra',
        'Research',
        'Notes',
      ]),
      heroImage: image().optional(),
      resources: z.array(reference('resources')).default([]), // shown under the post
      draft: z.boolean().default(false),
    }),
});

const speakingTopics = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/speaking-topics' }),
  schema: z.object({
    title: z.string(),
    audienceFit: z.string(),
    abstract: z.string(),
    formats: z.array(z.enum(['Keynote', 'Panel', 'Half-day workshop', 'Full-day workshop', 'Podcast guest', 'Webinar'])),
    takeaways: z.array(z.string()).min(1).max(5),
    featured: z.boolean().default(false),
    nsfFunded: z.boolean().default(false),
    order: z.number().default(99),
    icon: z.string().default('fa-solid fa-microphone-lines'),
    tag: z.string(),
  }),
});

const testimonials = defineCollection({
  loader: glob({ pattern: '**/*.{json,yaml,yml}', base: './src/content/testimonials' }),
  schema: z.object({
    name: z.string(),
    role: z.string(),
    quote: z.string(),
    highlightedPhrase: z.string().optional(),
    initials: z.string().regex(/^[A-Z]{1,3}$/, 'Initials must be 1–3 uppercase letters'),
    relationship: z.string().optional(),
    linkedInUrl: z.string().url().optional(),
    placeholder: z.boolean().default(false),
    order: z.number().default(99),
  }),
});

const talksGiven = defineCollection({
  loader: glob({ pattern: '**/*.{json,yaml,yml}', base: './src/content/talks-given' }),
  schema: z.object({
    event: z.string(),
    date: z.coerce.date(),
    location: z.string().optional(),
    talkTitle: z.string(),
    format: z.enum(['Keynote', 'Panel', 'Workshop', 'Podcast', 'Webinar', 'Guest lecture']),
    slidesUrl: z.string().url().optional(),
    recordingUrl: z.string().url().optional(),
    eventUrl: z.string().url().optional(),
    notes: z.string().optional(),
    upcoming: z.boolean().default(false),
  }),
});

const courses = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/courses' }),
  schema: z.object({
    code: z.string(),
    title: z.string(),
    institution: z.enum(['Central Piedmont', 'UNC Charlotte', 'Wingate', 'Wake Tech', 'Wayne CC', 'Lenoir CC', 'East Carolina University', 'Point University']),
    level: z.enum(['Associate', 'Bachelor', 'Graduate', 'Honors']),
    lastTaught: z.string(), // a term, or 'Scheduled for <term>' for a course that has not started
    description: z.string().optional(),
    syllabusUrl: z.string().url().optional(),
    resources: z.array(reference('resources')).default([]), // linked under the course on /teaching
    current: z.boolean().default(false), // lists the course first, and on the home page
  }),
});

const press = defineCollection({
  loader: glob({ pattern: '**/*.{json,yaml,yml}', base: './src/content/press' }),
  schema: z.object({
    kind: z.enum(['Podcast', 'News', 'Award', 'Talk']),
    title: z.string(),
    org: z.string().optional(),
    url: z.string().url().optional(),
    year: z.string().optional(),
    order: z.number().default(99),
  }),
});

const career = defineCollection({
  loader: glob({ pattern: '**/*.{json,yaml,yml}', base: './src/content/career' }),
  schema: z.object({
    years: z.string(),
    title: z.string(),
    org: z.string(),
    order: z.number(),
    highlights: z.array(z.string()).optional(),
  }),
});

const resources = defineCollection({
  loader: glob({ pattern: '**/*.{json,yaml,yml}', base: './src/content/resources' }),
  schema: z.object({
    title: z.string(),
    // One sentence, always visible on the card. `description` opens under "Details".
    summary: z.string().max(120),
    topic: z.enum(TOPIC_IDS),
    description: z.string(),
    url: z.string().url(),
    // Label for the primary `url` link (defaults to "View resource").
    urlLabel: z.string().default('View resource'),
    // Additional artifacts on the same card (e.g. a slide deck alongside a
    // handout), listed under "Details".
    links: z.array(z.object({ label: z.string(), url: z.string().url() })).optional(),
    kind: z.enum(['Study Guide', 'Guide', 'Template', 'Tool', 'Dataset', 'Repository']),
    audience: z.string().optional(),
    order: z.number().default(99),
  }),
});

// Written by scripts/fetch-linkedin.mjs (scheduled GitHub Action), not by hand.
const linkedinPosts = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/linkedin-posts' }),
  schema: ({ image }) =>
    z.object({
      url: z.string().url(),
      date: z.coerce.date(),
      text: z.string(),
      image: image().optional(),
      imageAlt: z.string().optional(),
    }),
});

export const collections = { posts, speakingTopics, testimonials, talksGiven, courses, press, career, resources, linkedinPosts };
