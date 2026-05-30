/**
 * seed.ts - fill EasyLearn with realistic demo data.
 * ============================================================================
 * IMPORTANT: the whole app must already be running (`npm run dev`) because this
 * script talks to the REAL API through the gateway - exactly like a user would.
 * That means seeding also exercises the whole system: enrolling fires RabbitMQ
 * events, so the notification feed gets populated naturally too.
 *
 *   1. npm run infra:up          # start MongoDB + RabbitMQ
 *   2. npm run dev               # start all services + web
 *   3. npm run seed              # <-- this script
 *
 * Demo accounts (all use the password below):
 *   author@demo.io    (author)   - owns several courses
 *   author2@demo.io   (author)   - owns one course
 *   learner@demo.io   (learner)  - enrolled at 25% / 60% / 100%
 *   admin@demo.io     (admin)    - can see all users & courses
 *   plus learner2..learner5@demo.io for variety
 */
import axios, { AxiosInstance } from 'axios';
import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const API_URL = process.env.VITE_API_URL ?? 'http://localhost:4000/api';
const MONGO_URI = process.env.MONGO_URI ?? 'mongodb://localhost:27017';
const PASSWORD = 'Password123!';

// validateStatus: () => true  -> never throw on non-2xx; we check status ourselves.
const api: AxiosInstance = axios.create({ baseURL: API_URL, validateStatus: () => true });

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
function authed(token: string): AxiosInstance {
  return axios.create({
    baseURL: API_URL,
    validateStatus: () => true,
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function registerOrLogin(email: string, name: string, role: 'learner' | 'author') {
  let res = await api.post('/auth/register', { email, password: PASSWORD, name, role });
  if (res.status === 201) {
    return res.data as { accessToken: string; user: any };
  }
  // Already exists -> log in instead.
  res = await api.post('/auth/login', { email, password: PASSWORD });
  if (res.status === 200) {
    return res.data as { accessToken: string; user: any };
  }
  throw new Error(`Could not register/login ${email}: ${res.status} ${JSON.stringify(res.data)}`);
}

// ---------------------------------------------------------------------------
// Course definitions (data, not code - easy to edit)
// ---------------------------------------------------------------------------
interface QuestionDef {
  text: string;
  options: string[];
  correctIndex: number;
}
interface CourseDef {
  title: string;
  description: string;
  category: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  lessons: { title: string; content: string }[];
  questions: QuestionDef[];
}

const AUTHOR_COURSES: CourseDef[] = [
  {
    title: 'Introduction to Web Development',
    description: 'Understand how the web works: browsers, servers, HTML, CSS and a first taste of JavaScript.',
    category: 'Web',
    level: 'beginner',
    lessons: [
      { title: 'How the web works', content: 'A browser sends an HTTP request to a server, which responds with HTML, CSS and JavaScript. The browser renders that into the page you see.' },
      { title: 'HTML basics', content: 'HTML describes the STRUCTURE of a page using tags like <h1>, <p> and <a>. Think of it as the skeleton.' },
      { title: 'CSS basics', content: 'CSS describes the STYLE: colors, spacing, layout. It turns the bare skeleton into something pleasant to look at.' },
      { title: 'Your first script', content: 'JavaScript adds BEHAVIOUR: responding to clicks, fetching data, updating the page without a reload.' },
    ],
    questions: [
      { text: 'What does HTML mainly describe?', options: ['Behaviour', 'Structure', 'Network speed'], correctIndex: 1 },
      { text: 'What is CSS used for?', options: ['Styling', 'Databases', 'Routing'], correctIndex: 0 },
      { text: 'Which language adds interactivity in the browser?', options: ['Python', 'JavaScript', 'SQL'], correctIndex: 1 },
    ],
  },
  {
    title: 'JavaScript Fundamentals',
    description: 'Variables, functions, arrays, objects and the everyday JavaScript you use in real projects.',
    category: 'JavaScript',
    level: 'beginner',
    lessons: [
      { title: 'Variables and types', content: 'Use const by default, let when you must reassign. Core types: string, number, boolean, null, undefined, object.' },
      { title: 'Functions', content: 'Functions package reusable logic. Arrow functions (=>) are a short syntax used everywhere in modern code.' },
      { title: 'Arrays', content: 'Arrays are ordered lists. Learn map, filter and reduce - they replace most manual loops.' },
      { title: 'Objects', content: 'Objects group related data as key/value pairs. They are the backbone of JSON and API payloads.' },
      { title: 'Async basics', content: 'Promises and async/await let you work with things that take time (like network calls) without freezing the app.' },
    ],
    questions: [
      { text: 'Which keyword should you prefer for values that never change?', options: ['var', 'let', 'const'], correctIndex: 2 },
      { text: 'Which array method transforms each item into a new one?', options: ['map', 'push', 'sort'], correctIndex: 0 },
      { text: 'What does async/await help you avoid?', options: ['Types', 'Callback nesting', 'CSS'], correctIndex: 1 },
    ],
  },
  {
    title: 'Getting Started with TypeScript',
    description: 'Add types to JavaScript to catch bugs early and make large codebases maintainable.',
    category: 'TypeScript',
    level: 'intermediate',
    lessons: [
      { title: 'Why types?', content: 'Types document your intent and let the compiler catch mistakes (like passing a number where a string is expected) before you run the code.' },
      { title: 'Basic types', content: 'string, number, boolean, arrays (string[]), and union types (string | number).' },
      { title: 'Interfaces', content: 'An interface describes the shape of an object - perfect for API responses and function arguments.' },
      { title: 'Generics', content: 'Generics let you write reusable code that works with any type while staying type-safe, e.g. Array<T>.' },
    ],
    questions: [
      { text: 'What is the main benefit of TypeScript?', options: ['Faster runtime', 'Catching errors at compile time', 'Smaller files'], correctIndex: 1 },
      { text: 'Which describes the shape of an object?', options: ['interface', 'loop', 'promise'], correctIndex: 0 },
      { text: 'What does string | number mean?', options: ['A tuple', 'Either a string or a number', 'An array'], correctIndex: 1 },
    ],
  },
  {
    title: 'Build REST APIs with Node.js',
    description: 'Design clean HTTP APIs, handle requests and responses, and connect to a database.',
    category: 'Backend',
    level: 'intermediate',
    lessons: [
      { title: 'What is a REST API?', content: 'A REST API exposes resources (like /courses) over HTTP using verbs: GET to read, POST to create, PATCH to update, DELETE to remove.' },
      { title: 'Status codes', content: '200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 404 Not Found, 500 Server Error. Use them correctly.' },
      { title: 'Validation', content: 'Never trust input. Validate every request body so bad data cannot reach your database or logic.' },
      { title: 'Connecting a database', content: 'Persist data in a database (here, MongoDB). Keep DB access in a service layer, not in your controllers.' },
    ],
    questions: [
      { text: 'Which HTTP verb creates a resource?', options: ['GET', 'POST', 'DELETE'], correctIndex: 1 },
      { text: 'What status code means "Unauthorized"?', options: ['200', '404', '401'], correctIndex: 2 },
      { text: 'Where should database access live?', options: ['In the controller', 'In a service layer', 'In the frontend'], correctIndex: 1 },
    ],
  },
];

const AUTHOR2_COURSES: CourseDef[] = [
  {
    title: 'Design Thinking Basics',
    description: 'A gentle intro to user-centered design: empathize, define, ideate, prototype, test.',
    category: 'Design',
    level: 'beginner',
    lessons: [
      { title: 'Empathize', content: 'Start by understanding the people you are designing for. Talk to them; watch how they actually behave.' },
      { title: 'Define & Ideate', content: 'Turn what you learned into a clear problem statement, then brainstorm many possible solutions.' },
      { title: 'Prototype & Test', content: 'Build a cheap, rough version and put it in front of users early. Learn, then improve.' },
    ],
    questions: [
      { text: 'What is the first stage of design thinking?', options: ['Test', 'Empathize', 'Prototype'], correctIndex: 1 },
      { text: 'Why prototype early?', options: ['To impress managers', 'To learn cheaply from real users', 'To finish faster'], correctIndex: 1 },
    ],
  },
];

// ---------------------------------------------------------------------------
// Build (or reuse) a course for an author
// ---------------------------------------------------------------------------
async function ensureCourse(authorToken: string, def: CourseDef) {
  const client = authed(authorToken);

  // Idempotency: if the author already has a course with this title, reuse it.
  const mine = await client.get('/courses?mine=true');
  const existing = (mine.data as any[]).find((c) => c.title === def.title);
  if (existing) {
    console.log(`  - reusing course "${def.title}"`);
    return existing.id as string;
  }

  const created = await client.post('/courses', {
    title: def.title,
    description: def.description,
    category: def.category,
    level: def.level,
  });
  if (created.status !== 201) {
    throw new Error(`Create course failed: ${created.status} ${JSON.stringify(created.data)}`);
  }
  const courseId = created.data.id as string;

  for (let i = 0; i < def.lessons.length; i++) {
    const lesson = def.lessons[i];
    const r = await client.post(`/courses/${courseId}/lessons`, { ...lesson, order: i });
    if (r.status !== 201) {
      throw new Error(`Add lesson failed: ${r.status} ${JSON.stringify(r.data)}`);
    }
  }

  const quiz = await client.put(`/courses/${courseId}/quiz`, { questions: def.questions });
  if (quiz.status !== 200) {
    throw new Error(`Set quiz failed: ${quiz.status} ${JSON.stringify(quiz.data)}`);
  }

  const pub = await client.post(`/courses/${courseId}/publish`, {});
  if (pub.status !== 201) {
    throw new Error(`Publish failed: ${pub.status} ${JSON.stringify(pub.data)}`);
  }

  console.log(`  - created & published "${def.title}"`);
  return courseId;
}

// ---------------------------------------------------------------------------
// Enroll a learner and simulate progress
// ---------------------------------------------------------------------------
async function enrollAndProgress(
  learnerToken: string,
  courseId: string,
  options: { progressPercent: number; takeQuiz?: 'pass' | 'fail' },
  def: CourseDef,
) {
  const client = authed(learnerToken);

  const enroll = await client.post('/enrollments', { courseId });
  if (enroll.status !== 201 && enroll.status !== 200) {
    throw new Error(`Enroll failed: ${enroll.status} ${JSON.stringify(enroll.data)}`);
  }

  // Read the course (learner view) to get lesson ids.
  const course = await client.get(`/courses/${courseId}`);
  const lessons: any[] = course.data.lessons ?? [];
  const lessonsToComplete = Math.round((options.progressPercent / 100) * lessons.length);

  for (let i = 0; i < lessonsToComplete; i++) {
    const lessonId = lessons[i].id ?? lessons[i]._id;
    await client.post(`/enrollments/${courseId}/lessons/${lessonId}/complete`, {});
  }

  if (options.takeQuiz) {
    // Correct answers from the definition; for a "fail" we deliberately pick wrong.
    const answers = def.questions.map((q) =>
      options.takeQuiz === 'pass' ? q.correctIndex : (q.correctIndex + 1) % q.options.length,
    );
    await client.post(`/enrollments/${courseId}/quiz`, { answers });
  }
}

// ---------------------------------------------------------------------------
// Promote a user to admin directly in the database (admins can't self-register).
// ---------------------------------------------------------------------------
async function promoteToAdmin(email: string) {
  await mongoose.connect(`${MONGO_URI}/easylearn_auth`);
  await mongoose.connection
    .collection('users')
    .updateOne({ email: email.toLowerCase() }, { $set: { role: 'admin' } });
  await mongoose.disconnect();
  console.log(`  - promoted ${email} to admin`);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  console.log(`Seeding via ${API_URL} ...\n`);

  // Quick reachability check with a friendly error.
  const health = await api.get('/auth/login').catch(() => null);
  if (!health) {
    throw new Error(
      'Cannot reach the API. Make sure `npm run infra:up` and `npm run dev` are running first.',
    );
  }

  console.log('Creating accounts...');
  const author = await registerOrLogin('author@demo.io', 'Alex Author', 'author');
  const author2 = await registerOrLogin('author2@demo.io', 'Mia Maker', 'author');
  const learner = await registerOrLogin('learner@demo.io', 'Leo Learner', 'learner');
  const learner2 = await registerOrLogin('learner2@demo.io', 'Nora Novice', 'learner');
  const learner3 = await registerOrLogin('learner3@demo.io', 'Sam Student', 'learner');
  const learner4 = await registerOrLogin('learner4@demo.io', 'Priya Pupil', 'learner');
  const learner5 = await registerOrLogin('learner5@demo.io', 'Omar Owl', 'learner');
  await registerOrLogin('admin@demo.io', 'Ada Admin', 'learner');
  await promoteToAdmin('admin@demo.io');

  console.log('\nCreating courses (author@demo.io)...');
  const courseIds: string[] = [];
  for (const def of AUTHOR_COURSES) {
    courseIds.push(await ensureCourse(author.accessToken, def));
  }

  console.log('\nCreating courses (author2@demo.io)...');
  const author2CourseId = await ensureCourse(author2.accessToken, AUTHOR2_COURSES[0]);

  console.log('\nEnrolling learners & simulating progress...');
  // Leo (learner@demo.io): the showcase account at 25% / 60% / 100%.
  await enrollAndProgress(learner.accessToken, courseIds[0], { progressPercent: 25 }, AUTHOR_COURSES[0]);
  await enrollAndProgress(learner.accessToken, courseIds[1], { progressPercent: 60 }, AUTHOR_COURSES[1]);
  await enrollAndProgress(learner.accessToken, courseIds[2], { progressPercent: 100, takeQuiz: 'pass' }, AUTHOR_COURSES[2]);

  // Other learners for variety (this also generates author notifications).
  await enrollAndProgress(learner2.accessToken, courseIds[0], { progressPercent: 100, takeQuiz: 'pass' }, AUTHOR_COURSES[0]);
  await enrollAndProgress(learner2.accessToken, courseIds[3], { progressPercent: 50 }, AUTHOR_COURSES[3]);
  await enrollAndProgress(learner3.accessToken, courseIds[1], { progressPercent: 40, takeQuiz: 'fail' }, AUTHOR_COURSES[1]);
  await enrollAndProgress(learner4.accessToken, courseIds[2], { progressPercent: 75 }, AUTHOR_COURSES[2]);
  await enrollAndProgress(learner5.accessToken, author2CourseId, { progressPercent: 100, takeQuiz: 'pass' }, AUTHOR2_COURSES[0]);
  await enrollAndProgress(learner.accessToken, courseIds[3], { progressPercent: 20 }, AUTHOR_COURSES[3]);

  console.log('\n✅ Seed complete!\n');
  console.log('Log in at the web app with any of these (password: Password123!):');
  console.log('  author@demo.io   (author)');
  console.log('  learner@demo.io  (learner)');
  console.log('  admin@demo.io    (admin)');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('\n❌ Seed failed:', err.message);
    process.exit(1);
  });
