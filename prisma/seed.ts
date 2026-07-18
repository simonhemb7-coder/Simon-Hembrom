import { PrismaClient, Role, Difficulty, OrderStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { computeOrderPricing } from "../src/lib/pricing";

const prisma = new PrismaClient();

async function hash(pw: string) {
  return bcrypt.hash(pw, 10);
}

interface QuestionSeed {
  text: string;
  options: string[];
  correctIndex: number;
}

interface QuizSeed {
  title: string;
  questions: QuestionSeed[];
}

interface LessonSeed {
  title: string;
  content: string;
  durationMinutes: number;
  videoUrl?: string;
}

interface ModuleSeed {
  title: string;
  lessons: LessonSeed[];
  quiz?: QuizSeed;
}

interface CourseSeed {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  priceRupees: number;
  isFree?: boolean;
  isBundle?: boolean;
  published: boolean;
  featured: boolean;
  coverColorFrom: string;
  coverColorTo: string;
  coverEmoji: string;
  instructorEmail: string;
  modules: ModuleSeed[];
  bundleSlugs?: string[];
}

const genericQuiz = (topic: string): QuizSeed => ({
  title: `${topic} Checkpoint`,
  questions: [
    {
      text: `Which statement best describes the core idea of ${topic}?`,
      options: [
        "It is unrelated to the module content",
        "It builds directly on the concepts covered in this module",
        "It only applies to advanced learners",
        "It has no practical use case",
      ],
      correctIndex: 1,
    },
    {
      text: `A common mistake beginners make when learning about ${topic} is:`,
      options: [
        "Practicing with small, real examples",
        "Reading the official documentation",
        "Skipping the fundamentals and jumping to advanced topics",
        "Asking for feedback",
      ],
      correctIndex: 2,
    },
    {
      text: `What is the best next step after completing this module on ${topic}?`,
      options: [
        "Immediately forget the material",
        "Apply the concepts in a small hands-on project",
        "Avoid revisiting the notes",
        "Skip the quiz",
      ],
      correctIndex: 1,
    },
  ],
});

const courses: CourseSeed[] = [
  {
    slug: "fullstack-nextjs",
    title: "Full-Stack Web Development with Next.js",
    subtitle: "Build and ship production-grade React apps end to end",
    description:
      "A hands-on course covering the App Router, server components, REST API routes, authentication, and deploying a real full-stack product with Next.js and a relational database.",
    category: "Web Development",
    difficulty: Difficulty.INTERMEDIATE,
    priceRupees: 2999,
    published: true,
    featured: true,
    coverColorFrom: "#2E2318",
    coverColorTo: "#C9A227",
    coverEmoji: "🧑‍💻",
    instructorEmail: "meera.nair@digitaluniversity.test",
    modules: [
      {
        title: "Foundations of the App Router",
        lessons: [
          {
            title: "Why Next.js: rendering models explained",
            content:
              "Next.js blends server-side rendering, static generation, and client interactivity in a single framework. In this lesson we compare traditional client-side SPAs with the App Router's server-first model, and why that matters for performance and SEO.",
            durationMinutes: 8,
          },
          {
            title: "Routing, layouts, and nested pages",
            content:
              "The `app/` directory maps folders to URL segments. We walk through creating nested layouts that persist across navigations, dynamic segments like `[slug]`, and how loading.tsx and error.tsx provide automatic UX boundaries.",
            durationMinutes: 10,
          },
          {
            title: "Server components vs client components",
            content:
              "By default every component is a Server Component: it renders on the server and ships no JavaScript to the browser. We explore when to opt into `'use client'` for interactivity, and patterns for composing the two.",
            durationMinutes: 9,
          },
        ],
        quiz: genericQuiz("the App Router"),
      },
      {
        title: "Building the data layer",
        lessons: [
          {
            title: "Modeling data with Prisma",
            content:
              "Prisma gives us a type-safe query builder on top of SQL. We define a schema, run migrations, and generate a client that autocompletes queries against our actual database shape.",
            durationMinutes: 11,
          },
          {
            title: "Writing REST route handlers",
            content:
              "Route handlers in `app/api/**/route.ts` respond to the standard Web Request/Response APIs. We build GET and POST handlers backed by Prisma, including input validation and consistent error responses.",
            durationMinutes: 10,
          },
          {
            title: "Server-side data fetching patterns",
            content:
              "Server Components can `await` data directly — no client-side loading spinners required for the initial render. We cover parallel fetching, caching considerations, and streaming with Suspense.",
            durationMinutes: 9,
          },
        ],
        quiz: genericQuiz("server-side data fetching"),
      },
      {
        title: "Auth, roles, and shipping to production",
        lessons: [
          {
            title: "Password hashing and sessions",
            content:
              "Never store plaintext passwords. We hash with bcrypt, issue a signed session token in an httpOnly cookie, and read it on the server to identify the current user on every request.",
            durationMinutes: 12,
          },
          {
            title: "Enforcing role-based access control",
            content:
              "Hiding a button is not security. Every protected route handler re-checks the caller's role server-side and returns a real 403 when the check fails, regardless of what the client sent.",
            durationMinutes: 9,
          },
          {
            title: "Deploying and monitoring your app",
            content:
              "We close the course with a deployment checklist: environment variables, running migrations against production data, and what to watch in your logs during the first 24 hours live.",
            durationMinutes: 7,
          },
        ],
        quiz: genericQuiz("authentication and deployment"),
      },
    ],
  },
  {
    slug: "python-data-science",
    title: "Python for Data Science",
    subtitle: "From spreadsheets to your first predictive model",
    description:
      "Learn Python fundamentals, pandas for data wrangling, and how to explore, clean, and visualize real datasets before building your first regression model.",
    category: "Data Science",
    difficulty: Difficulty.BEGINNER,
    priceRupees: 1999,
    published: true,
    featured: true,
    coverColorFrom: "#1E3A2F",
    coverColorTo: "#8FBF9F",
    coverEmoji: "📊",
    instructorEmail: "arjun.kapoor@digitaluniversity.test",
    modules: [
      {
        title: "Python essentials for data work",
        lessons: [
          {
            title: "Variables, types, and control flow",
            content:
              "We cover Python's core building blocks — variables, lists, dictionaries, loops, and conditionals — using small examples drawn from everyday data problems.",
            durationMinutes: 10,
          },
          {
            title: "Functions and writing reusable code",
            content:
              "Functions let us package logic once and reuse it across a notebook. We look at default arguments, return values, and how to keep analysis scripts readable.",
            durationMinutes: 8,
          },
          {
            title: "Setting up your notebook environment",
            content:
              "A quick tour of Jupyter notebooks: cells, kernels, and the workflow of iterating on data exploration interactively rather than re-running whole scripts.",
            durationMinutes: 6,
          },
        ],
        quiz: genericQuiz("Python fundamentals"),
      },
      {
        title: "Wrangling data with pandas",
        lessons: [
          {
            title: "DataFrames and Series",
            content:
              "pandas' DataFrame is the workhorse of Python data analysis. We load a CSV, inspect columns and dtypes, and select rows and columns with `.loc` and `.iloc`.",
            durationMinutes: 11,
          },
          {
            title: "Cleaning messy real-world data",
            content:
              "Real datasets have missing values, inconsistent casing, and duplicate rows. We build a repeatable cleaning pipeline using `fillna`, `drop_duplicates`, and string methods.",
            durationMinutes: 10,
          },
          {
            title: "Grouping and aggregating",
            content:
              "`groupby` lets us answer questions like 'average sales per region.' We practice chaining group, aggregate, and sort operations to summarize a dataset.",
            durationMinutes: 9,
          },
        ],
        quiz: genericQuiz("data wrangling with pandas"),
      },
      {
        title: "Visualization and your first model",
        lessons: [
          {
            title: "Plotting with matplotlib",
            content:
              "Charts turn numbers into insight. We build line, bar, and scatter plots, and discuss when each chart type communicates a finding most clearly.",
            durationMinutes: 8,
          },
          {
            title: "Train/test splits and overfitting",
            content:
              "Before fitting any model we split data into training and test sets, so we can honestly measure how well the model generalizes to data it hasn't seen.",
            durationMinutes: 9,
          },
          {
            title: "Fitting a linear regression",
            content:
              "We fit a simple linear regression with scikit-learn, interpret the coefficients, and evaluate it with mean absolute error on the held-out test set.",
            durationMinutes: 12,
          },
        ],
        quiz: genericQuiz("visualization and modeling"),
      },
    ],
  },
  {
    slug: "uiux-foundations",
    title: "UI/UX Design Foundations",
    subtitle: "Design interfaces people actually enjoy using",
    description:
      "A practical introduction to user-centered design: wireframing, visual hierarchy, color and typography systems, and running lightweight usability tests.",
    category: "Design",
    difficulty: Difficulty.BEGINNER,
    priceRupees: 1499,
    published: true,
    featured: false,
    coverColorFrom: "#3B2340",
    coverColorTo: "#D89ED8",
    coverEmoji: "🎨",
    instructorEmail: "meera.nair@digitaluniversity.test",
    modules: [
      {
        title: "Thinking like a designer",
        lessons: [
          {
            title: "What user-centered design means",
            content:
              "Good design starts with a real user problem, not a blank canvas. We look at how to frame a design brief around user needs rather than aesthetics alone.",
            durationMinutes: 7,
          },
          {
            title: "Wireframing before pixels",
            content:
              "Low-fidelity wireframes let you test layout and flow before investing in visual polish. We sketch a mobile screen flow using boxes, labels, and arrows.",
            durationMinutes: 9,
          },
        ],
        quiz: genericQuiz("user-centered design"),
      },
      {
        title: "Visual systems",
        lessons: [
          {
            title: "Typography and hierarchy",
            content:
              "Type size, weight, and spacing guide the eye through a screen. We build a simple type scale and apply it consistently across a sample interface.",
            durationMinutes: 8,
          },
          {
            title: "Color systems and accessibility",
            content:
              "A good color palette is more than 'looks nice' — it needs sufficient contrast for readability. We check contrast ratios and build an accessible palette.",
            durationMinutes: 9,
          },
          {
            title: "Spacing, grids, and alignment",
            content:
              "Consistent spacing and grid alignment are what separate a professional layout from an amateur one. We apply an 8px spacing scale to a real screen.",
            durationMinutes: 7,
          },
        ],
        quiz: genericQuiz("visual design systems"),
      },
      {
        title: "Validating your design",
        lessons: [
          {
            title: "Running a 5-user usability test",
            content:
              "You don't need a lab — five users completing a few tasks while thinking aloud will surface most usability issues. We plan a lightweight test script.",
            durationMinutes: 10,
          },
          {
            title: "Turning feedback into iterations",
            content:
              "Raw feedback needs prioritization. We group findings by severity and frequency, and decide what to fix before the next design pass.",
            durationMinutes: 8,
          },
        ],
        quiz: genericQuiz("usability testing"),
      },
    ],
  },
  {
    slug: "advanced-machine-learning",
    title: "Advanced Machine Learning",
    subtitle: "Beyond linear models: trees, boosting, and neural nets",
    description:
      "For learners who already know the ML basics. Covers decision trees, gradient boosting, an introduction to neural networks, and how to evaluate models rigorously.",
    category: "Data Science",
    difficulty: Difficulty.ADVANCED,
    priceRupees: 4999,
    published: true,
    featured: true,
    coverColorFrom: "#1A2A3A",
    coverColorTo: "#6FA3D8",
    coverEmoji: "🧠",
    instructorEmail: "arjun.kapoor@digitaluniversity.test",
    modules: [
      {
        title: "Tree-based models",
        lessons: [
          {
            title: "Decision trees from first principles",
            content:
              "Decision trees split data on the feature that most reduces impurity at each step. We build intuition for Gini impurity and entropy with a worked example.",
            durationMinutes: 12,
          },
          {
            title: "Random forests and bagging",
            content:
              "A single tree overfits easily; averaging many trees trained on bootstrapped samples reduces variance. We explore how random forests trade bias for stability.",
            durationMinutes: 11,
          },
          {
            title: "Gradient boosting essentials",
            content:
              "Boosting builds trees sequentially, each correcting the previous ensemble's errors. We cover learning rate, tree depth, and why boosting often wins on tabular data.",
            durationMinutes: 13,
          },
        ],
        quiz: genericQuiz("tree-based models"),
      },
      {
        title: "Model evaluation done right",
        lessons: [
          {
            title: "Cross-validation strategies",
            content:
              "A single train/test split can mislead you. K-fold cross-validation gives a more reliable estimate of how a model performs across different data slices.",
            durationMinutes: 9,
          },
          {
            title: "Precision, recall, and the ROC curve",
            content:
              "Accuracy alone hides a lot on imbalanced datasets. We unpack precision, recall, F1, and how to read an ROC curve when choosing a classification threshold.",
            durationMinutes: 11,
          },
        ],
        quiz: genericQuiz("model evaluation"),
      },
      {
        title: "An introduction to neural networks",
        lessons: [
          {
            title: "Perceptrons and activation functions",
            content:
              "A neural network is built from simple units that combine weighted inputs and pass them through a non-linear activation. We trace the math on a tiny example.",
            durationMinutes: 12,
          },
          {
            title: "Backpropagation intuition",
            content:
              "Backpropagation efficiently computes how much each weight contributed to the error, using the chain rule, so gradient descent can update every layer.",
            durationMinutes: 13,
          },
          {
            title: "When to reach for deep learning",
            content:
              "Neural networks shine with large, unstructured datasets like images and text, but often lose to gradient boosting on small tabular datasets. We discuss when each tool fits.",
            durationMinutes: 8,
          },
        ],
        quiz: genericQuiz("neural network fundamentals"),
      },
    ],
  },
  {
    slug: "digital-marketing-intro",
    title: "Intro to Digital Marketing",
    subtitle: "A free primer on reaching customers online",
    description:
      "A free, beginner-friendly overview of SEO, social media, and email marketing fundamentals — a great starting point before diving into paid specialist tracks.",
    category: "Marketing",
    difficulty: Difficulty.BEGINNER,
    priceRupees: 0,
    isFree: true,
    published: true,
    featured: false,
    coverColorFrom: "#3A1E1E",
    coverColorTo: "#E38B6B",
    coverEmoji: "📣",
    instructorEmail: "meera.nair@digitaluniversity.test",
    modules: [
      {
        title: "Marketing channels 101",
        lessons: [
          {
            title: "Owned, earned, and paid media",
            content:
              "Every marketing channel falls into one of three buckets: owned (your website), earned (word of mouth, press), and paid (ads). We map common tactics onto each.",
            durationMinutes: 6,
          },
          {
            title: "Search engine optimization basics",
            content:
              "SEO is about matching content to what people are already searching for. We cover keyword intent, on-page basics, and why site speed matters for rankings.",
            durationMinutes: 8,
          },
          {
            title: "An intro to email marketing",
            content:
              "Email remains one of the highest-ROI channels. We cover list building, a simple welcome sequence, and the metrics worth tracking (open rate, click rate).",
            durationMinutes: 7,
          },
        ],
        quiz: genericQuiz("digital marketing channels"),
      },
    ],
  },
  {
    slug: "cloud-devops-essentials",
    title: "Cloud & DevOps Essentials",
    subtitle: "Ship and operate software reliably in the cloud",
    description:
      "Covers core cloud concepts, containerization with Docker, CI/CD pipelines, and the monitoring practices that keep production systems healthy.",
    category: "Cloud Computing",
    difficulty: Difficulty.INTERMEDIATE,
    priceRupees: 3499,
    published: true,
    featured: false,
    coverColorFrom: "#0F2A3A",
    coverColorTo: "#5FC7C0",
    coverEmoji: "☁️",
    instructorEmail: "arjun.kapoor@digitaluniversity.test",
    modules: [
      {
        title: "Cloud fundamentals",
        lessons: [
          {
            title: "IaaS, PaaS, and SaaS explained",
            content:
              "Cloud services sit on a spectrum of how much infrastructure you manage yourself. We compare raw virtual machines, managed platforms, and fully hosted software.",
            durationMinutes: 8,
          },
          {
            title: "Compute, storage, and networking basics",
            content:
              "Every cloud provider offers the same three primitives under different names: compute instances, object/block storage, and virtual networks connecting them.",
            durationMinutes: 9,
          },
        ],
        quiz: genericQuiz("cloud fundamentals"),
      },
      {
        title: "Containers with Docker",
        lessons: [
          {
            title: "Why containers, not just VMs",
            content:
              "Containers package an app with its dependencies into a portable, lightweight unit that runs consistently across environments — no more 'works on my machine.'",
            durationMinutes: 9,
          },
          {
            title: "Writing your first Dockerfile",
            content:
              "We build a Dockerfile step by step: base image, copying source, installing dependencies, and defining the container's start command.",
            durationMinutes: 10,
          },
          {
            title: "Multi-container apps with Compose",
            content:
              "Real apps usually need more than one container — an app server plus a database. Docker Compose lets us define and run that whole stack with one command.",
            durationMinutes: 9,
          },
        ],
        quiz: genericQuiz("containerization"),
      },
      {
        title: "CI/CD and observability",
        lessons: [
          {
            title: "Building a CI pipeline",
            content:
              "A CI pipeline runs your tests automatically on every push, catching regressions before they reach production. We sketch a minimal pipeline configuration.",
            durationMinutes: 10,
          },
          {
            title: "Deploying with zero downtime",
            content:
              "Rolling deployments and health checks let you ship new versions without dropping user traffic. We cover the core pattern behind zero-downtime releases.",
            durationMinutes: 9,
          },
          {
            title: "Logs, metrics, and alerting",
            content:
              "You can't fix what you can't see. We cover the difference between logs, metrics, and traces, and how to set an alert threshold that avoids noisy false positives.",
            durationMinutes: 8,
          },
        ],
        quiz: genericQuiz("CI/CD and observability"),
      },
    ],
  },
  {
    slug: "career-launch-bundle",
    title: "Career Launch Bundle",
    subtitle: "Three in-demand courses, one discounted price",
    description:
      "Bundle and save: get full access to Full-Stack Web Development with Next.js, UI/UX Design Foundations, and Cloud & DevOps Essentials together at a discount versus buying separately.",
    category: "Bundles",
    difficulty: Difficulty.INTERMEDIATE,
    priceRupees: 4999,
    isBundle: true,
    published: true,
    featured: true,
    coverColorFrom: "#2E2318",
    coverColorTo: "#C9A227",
    coverEmoji: "🎁",
    instructorEmail: "meera.nair@digitaluniversity.test",
    modules: [],
    bundleSlugs: ["fullstack-nextjs", "uiux-foundations", "cloud-devops-essentials"],
  },
];

async function main() {
  console.log("Seeding database...");

  // ---- Users ----
  const [meera, arjun] = await Promise.all([
    prisma.user.upsert({
      where: { email: "meera.nair@digitaluniversity.test" },
      update: {},
      create: {
        name: "Dr. Meera Nair",
        email: "meera.nair@digitaluniversity.test",
        passwordHash: await hash("password123"),
        role: Role.INSTRUCTOR,
        bio: "Former engineering lead turned educator, teaching full-stack development and design.",
        avatarColor: "#C9A227",
      },
    }),
    prisma.user.upsert({
      where: { email: "arjun.kapoor@digitaluniversity.test" },
      update: {},
      create: {
        name: "Arjun Kapoor",
        email: "arjun.kapoor@digitaluniversity.test",
        passwordHash: await hash("password123"),
        role: Role.INSTRUCTOR,
        bio: "Data scientist and cloud architect with a decade of industry experience.",
        avatarColor: "#5FC7C0",
      },
    }),
  ]);

  const admin = await prisma.user.upsert({
    where: { email: "admin@digitaluniversity.test" },
    update: {},
    create: {
      name: "Platform Admin",
      email: "admin@digitaluniversity.test",
      passwordHash: await hash("password123"),
      role: Role.ADMIN,
      avatarColor: "#2E2318",
    },
  });

  const [priya, rohan, ananya] = await Promise.all([
    prisma.user.upsert({
      where: { email: "priya.sharma@student.test" },
      update: {},
      create: {
        name: "Priya Sharma",
        email: "priya.sharma@student.test",
        passwordHash: await hash("password123"),
        role: Role.STUDENT,
        avatarColor: "#D89ED8",
      },
    }),
    prisma.user.upsert({
      where: { email: "rohan.verma@student.test" },
      update: {},
      create: {
        name: "Rohan Verma",
        email: "rohan.verma@student.test",
        passwordHash: await hash("password123"),
        role: Role.STUDENT,
        avatarColor: "#8FBF9F",
      },
    }),
    prisma.user.upsert({
      where: { email: "ananya.iyer@student.test" },
      update: {},
      create: {
        name: "Ananya Iyer",
        email: "ananya.iyer@student.test",
        passwordHash: await hash("password123"),
        role: Role.STUDENT,
        avatarColor: "#E38B6B",
      },
    }),
  ]);

  const instructorByEmail: Record<string, string> = {
    "meera.nair@digitaluniversity.test": meera.id,
    "arjun.kapoor@digitaluniversity.test": arjun.id,
  };

  // ---- Courses (non-bundle first, so bundle can reference their ids) ----
  const courseIdBySlug: Record<string, string> = {};

  for (const c of courses) {
    if (c.isBundle) continue;
    const course = await prisma.course.upsert({
      where: { slug: c.slug },
      update: {},
      create: {
        slug: c.slug,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        category: c.category,
        difficulty: c.difficulty,
        priceInPaise: c.priceRupees * 100,
        isFree: !!c.isFree,
        isBundle: false,
        published: c.published,
        featured: c.featured,
        coverColorFrom: c.coverColorFrom,
        coverColorTo: c.coverColorTo,
        coverEmoji: c.coverEmoji,
        instructorId: instructorByEmail[c.instructorEmail],
        modules: {
          create: c.modules.map((m, mi) => ({
            title: m.title,
            order: mi,
            lessons: {
              create: m.lessons.map((l, li) => ({
                title: l.title,
                content: l.content,
                durationMinutes: l.durationMinutes,
                videoUrl: l.videoUrl,
                order: li,
              })),
            },
            ...(m.quiz
              ? {
                  quiz: {
                    create: {
                      title: m.quiz.title,
                      passPercentage: 70,
                      questions: {
                        create: m.quiz.questions.map((q, qi) => ({
                          text: q.text,
                          order: qi,
                          options: JSON.stringify(q.options),
                          correctIndex: q.correctIndex,
                        })),
                      },
                    },
                  },
                }
              : {}),
          })),
        },
      },
    });
    courseIdBySlug[c.slug] = course.id;
  }

  // ---- Bundle course(s) ----
  for (const c of courses) {
    if (!c.isBundle) continue;
    const course = await prisma.course.upsert({
      where: { slug: c.slug },
      update: {},
      create: {
        slug: c.slug,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        category: c.category,
        difficulty: c.difficulty,
        priceInPaise: c.priceRupees * 100,
        isFree: false,
        isBundle: true,
        published: c.published,
        featured: c.featured,
        coverColorFrom: c.coverColorFrom,
        coverColorTo: c.coverColorTo,
        coverEmoji: c.coverEmoji,
        instructorId: instructorByEmail[c.instructorEmail],
      },
    });
    courseIdBySlug[c.slug] = course.id;

    for (const includedSlug of c.bundleSlugs ?? []) {
      await prisma.bundleItem.upsert({
        where: {
          bundleCourseId_includedCourseId: {
            bundleCourseId: course.id,
            includedCourseId: courseIdBySlug[includedSlug],
          },
        },
        update: {},
        create: {
          bundleCourseId: course.id,
          includedCourseId: courseIdBySlug[includedSlug],
        },
      });
    }
  }

  console.log(`Seeded ${Object.keys(courseIdBySlug).length} courses.`);

  // ---- Enrollments & progress ----
  const fullstackCourse = await prisma.course.findUniqueOrThrow({
    where: { slug: "fullstack-nextjs" },
    include: { modules: { include: { lessons: true, quiz: { include: { questions: true } } }, orderBy: { order: "asc" } } },
  });
  const pythonCourse = await prisma.course.findUniqueOrThrow({
    where: { slug: "python-data-science" },
    include: { modules: { include: { lessons: true, quiz: { include: { questions: true } } }, orderBy: { order: "asc" } } },
  });
  const uiuxCourse = await prisma.course.findUniqueOrThrow({ where: { slug: "uiux-foundations" } });
  const mlCourse = await prisma.course.findUniqueOrThrow({ where: { slug: "advanced-machine-learning" } });
  const marketingCourse = await prisma.course.findUniqueOrThrow({ where: { slug: "digital-marketing-intro" } });

  // Rohan: completed the Python course fully -> certificate. Also mid-progress on ML course.
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: rohan.id, courseId: pythonCourse.id } },
    update: {},
    create: { userId: rohan.id, courseId: pythonCourse.id, completedAt: new Date() },
  });
  for (const mod of pythonCourse.modules) {
    for (const lesson of mod.lessons) {
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId: rohan.id, lessonId: lesson.id } },
        update: { completed: true, completedAt: new Date() },
        create: { userId: rohan.id, lessonId: lesson.id, completed: true, completedAt: new Date() },
      });
    }
    if (mod.quiz) {
      await prisma.quizAttempt.create({
        data: {
          quizId: mod.quiz.id,
          userId: rohan.id,
          attemptNumber: 1,
          score: 100,
          passed: true,
          answers: JSON.stringify(mod.quiz.questions.map((q) => q.correctIndex)),
        },
      });
    }
  }
  await prisma.certificate.upsert({
    where: { userId_courseId: { userId: rohan.id, courseId: pythonCourse.id } },
    update: {},
    create: {
      userId: rohan.id,
      courseId: pythonCourse.id,
      certificateCode: "DU-CERT-PY-ROHAN-001",
    },
  });
  await prisma.review.upsert({
    where: { userId_courseId: { userId: rohan.id, courseId: pythonCourse.id } },
    update: {},
    create: {
      userId: rohan.id,
      courseId: pythonCourse.id,
      rating: 5,
      comment: "Clear explanations and the pandas module finally made data cleaning click for me.",
    },
  });

  // Rohan also mid-progress on advanced ML
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: rohan.id, courseId: mlCourse.id } },
    update: {},
    create: { userId: rohan.id, courseId: mlCourse.id },
  });

  // Priya: mid-course on Full-Stack Next.js (module 1 done, module 2 in progress)
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: priya.id, courseId: fullstackCourse.id } },
    update: {},
    create: { userId: priya.id, courseId: fullstackCourse.id },
  });
  const [mod1, mod2] = fullstackCourse.modules;
  for (const lesson of mod1.lessons) {
    await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: priya.id, lessonId: lesson.id } },
      update: { completed: true, completedAt: new Date() },
      create: { userId: priya.id, lessonId: lesson.id, completed: true, completedAt: new Date() },
    });
  }
  if (mod1.quiz) {
    await prisma.quizAttempt.create({
      data: {
        quizId: mod1.quiz.id,
        userId: priya.id,
        attemptNumber: 1,
        score: 100,
        passed: true,
        answers: JSON.stringify(mod1.quiz.questions.map((q) => q.correctIndex)),
      },
    });
  }
  if (mod2.lessons[0]) {
    await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: priya.id, lessonId: mod2.lessons[0].id } },
      update: { completed: true, completedAt: new Date() },
      create: { userId: priya.id, lessonId: mod2.lessons[0].id, completed: true, completedAt: new Date() },
    });
  }

  // Priya also enrolled in the free marketing course, untouched (fresh start)
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: priya.id, courseId: marketingCourse.id } },
    update: {},
    create: { userId: priya.id, courseId: marketingCourse.id },
  });

  // Ananya: just enrolled in UI/UX course, no progress yet (fresh empty state)
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: ananya.id, courseId: uiuxCourse.id } },
    update: {},
    create: { userId: ananya.id, courseId: uiuxCourse.id },
  });

  // ---- Orders / transactions (mixed success + failed, mixed payment methods) ----
  let orderSeq = 1;
  async function seedOrder(opts: {
    user: { id: string };
    course: { id: string; title: string; priceInPaise: number };
    status: OrderStatus;
    method: string | null;
    daysAgo: number;
  }) {
    const pricing = computeOrderPricing(opts.course.priceInPaise);
    const orderNumber = `DU-2026-${String(orderSeq++).padStart(6, "0")}`;
    const createdAt = new Date(Date.now() - opts.daysAgo * 24 * 60 * 60 * 1000);
    await prisma.order.create({
      data: {
        orderNumber,
        userId: opts.user.id,
        status: opts.status,
        subtotalPaise: pricing.subtotalPaise,
        gstPaise: pricing.gstPaise,
        totalPaise: pricing.totalPaise,
        platformFeePaise: pricing.platformFeePaise,
        instructorPayoutPaise: pricing.instructorPayoutPaise,
        paymentMethod: opts.method,
        gatewayOrderId: `order_seed_${orderNumber}`,
        gatewayPaymentId: opts.status === "PAID" ? `pay_seed_${orderNumber}` : null,
        failureReason: opts.status === "FAILED" ? "Payment declined by issuing bank" : null,
        createdAt,
        updatedAt: createdAt,
        items: {
          create: {
            courseId: opts.course.id,
            titleSnapshot: opts.course.title,
            priceInPaise: opts.course.priceInPaise,
          },
        },
      },
    });
  }

  await seedOrder({ user: rohan, course: pythonCourse, status: OrderStatus.PAID, method: "upi", daysAgo: 30 });
  await seedOrder({ user: rohan, course: mlCourse, status: OrderStatus.PAID, method: "card", daysAgo: 18 });
  await seedOrder({ user: priya, course: fullstackCourse, status: OrderStatus.PAID, method: "netbanking", daysAgo: 12 });
  await seedOrder({ user: priya, course: uiuxCourse, status: OrderStatus.FAILED, method: "card", daysAgo: 11 });
  await seedOrder({ user: ananya, course: uiuxCourse, status: OrderStatus.PAID, method: "upi", daysAgo: 5 });
  await seedOrder({ user: ananya, course: mlCourse, status: OrderStatus.FAILED, method: "upi", daysAgo: 2 });

  console.log("Seed complete.");
  console.log("\nLogin with any of these (password: password123):");
  console.log("  Admin:      admin@digitaluniversity.test");
  console.log("  Instructor: meera.nair@digitaluniversity.test");
  console.log("  Instructor: arjun.kapoor@digitaluniversity.test");
  console.log("  Student:    priya.sharma@student.test  (mid-course progress)");
  console.log("  Student:    rohan.verma@student.test   (completed course + certificate)");
  console.log("  Student:    ananya.iyer@student.test   (fresh enrollment)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
