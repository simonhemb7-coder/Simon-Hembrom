import { config } from "dotenv";
import { PrismaClient, Role, Difficulty, EnrollmentSource, OrderStatus, PaymentMethod } from "@prisma/client";
import bcrypt from "bcryptjs";

config({ path: ".env.local" });
config();

const prisma = new PrismaClient();

const PASSWORD = "password123";

type LessonSeed = { title: string; content: string; durationMin: number; videoUrl?: string };
type QuestionSeed = { text: string; choices: [string, boolean][] };
type ModuleSeed = { title: string; lessons: LessonSeed[]; quiz?: { title: string; passScore: number; questions: QuestionSeed[] } };

function lesson(title: string, durationMin = 8): LessonSeed {
  return {
    title,
    durationMin,
    content: `In this lesson we cover "${title}". Follow along with the examples, take notes, and try the exercises before moving to the next lesson. By the end you should be able to explain the core idea in your own words and apply it to a small project.`,
  };
}

async function main() {
  console.log("Seeding database…");
  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  // ---------- Users ----------
  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@example.com",
      passwordHash,
      role: Role.ADMIN,
    },
  });

  const instructor1 = await prisma.user.upsert({
    where: { email: "instructor1@example.com" },
    update: {},
    create: {
      name: "Rahul Verma",
      email: "instructor1@example.com",
      passwordHash,
      role: Role.INSTRUCTOR,
      bio: "Full-stack engineer turned educator. 10+ years building web and data products.",
    },
  });

  const instructor2 = await prisma.user.upsert({
    where: { email: "instructor2@example.com" },
    update: {},
    create: {
      name: "Meera Iyer",
      email: "instructor2@example.com",
      passwordHash,
      role: Role.INSTRUCTOR,
      bio: "Design lead and marketing strategist helping creatives build real businesses.",
    },
  });

  const student1 = await prisma.user.upsert({
    where: { email: "student1@example.com" },
    update: {},
    create: {
      name: "Ananya Sharma",
      email: "student1@example.com",
      passwordHash,
      role: Role.STUDENT,
    },
  });

  const student2 = await prisma.user.upsert({
    where: { email: "student2@example.com" },
    update: {},
    create: {
      name: "Vikram Patel",
      email: "student2@example.com",
      passwordHash,
      role: Role.STUDENT,
    },
  });

  const student3 = await prisma.user.upsert({
    where: { email: "student3@example.com" },
    update: {},
    create: {
      name: "Priya Nair",
      email: "student3@example.com",
      passwordHash,
      role: Role.STUDENT,
    },
  });

  // ---------- Categories ----------
  const categoryDefs = [
    ["Web Development", "web-development"],
    ["Data Science", "data-science"],
    ["Design", "design"],
    ["Business", "business"],
    ["Photography", "photography"],
  ] as const;

  const categories: Record<string, string> = {};
  for (const [name, slug] of categoryDefs) {
    const cat = await prisma.category.upsert({
      where: { slug },
      update: {},
      create: { name, slug },
    });
    categories[name] = cat.id;
  }

  // ---------- Helper to build a course with modules/lessons/quizzes ----------
  async function createCourse(opts: {
    title: string;
    slug: string;
    description: string;
    priceInPaise: number;
    isFree?: boolean;
    isBundle?: boolean;
    difficulty: Difficulty;
    published?: boolean;
    featured?: boolean;
    instructorId: string;
    category: string;
    modules: ModuleSeed[];
  }) {
    const course = await prisma.course.upsert({
      where: { slug: opts.slug },
      update: {},
      create: {
        title: opts.title,
        slug: opts.slug,
        description: opts.description,
        priceInPaise: opts.priceInPaise,
        isFree: opts.isFree ?? false,
        isBundle: opts.isBundle ?? false,
        difficulty: opts.difficulty,
        published: opts.published ?? true,
        featured: opts.featured ?? false,
        instructorId: opts.instructorId,
        categoryId: categories[opts.category],
      },
    });

    // Skip re-seeding modules if the course already has them (idempotent re-runs).
    const existingModules = await prisma.module.count({ where: { courseId: course.id } });
    if (existingModules === 0) {
      for (let mi = 0; mi < opts.modules.length; mi++) {
        const m = opts.modules[mi];
        const mod = await prisma.module.create({
          data: { title: m.title, order: mi, courseId: course.id },
        });
        for (let li = 0; li < m.lessons.length; li++) {
          const l = m.lessons[li];
          await prisma.lesson.create({
            data: {
              title: l.title,
              content: l.content,
              durationMin: l.durationMin,
              videoUrl: l.videoUrl,
              order: li,
              moduleId: mod.id,
            },
          });
        }
        if (m.quiz) {
          const quiz = await prisma.quiz.create({
            data: { title: m.quiz.title, passScore: m.quiz.passScore, moduleId: mod.id },
          });
          for (let qi = 0; qi < m.quiz.questions.length; qi++) {
            const q = m.quiz.questions[qi];
            const question = await prisma.question.create({
              data: { text: q.text, order: qi, quizId: quiz.id },
            });
            for (let ci = 0; ci < q.choices.length; ci++) {
              const [text, isCorrect] = q.choices[ci];
              await prisma.choice.create({
                data: { text, isCorrect, order: ci, questionId: question.id },
              });
            }
          }
        }
      }
    }
    return course;
  }

  // ---------- Courses ----------
  const webDev = await createCourse({
    title: "Complete Web Development Bootcamp",
    slug: "complete-web-development-bootcamp",
    description:
      "Go from zero to deploying full-stack web apps. HTML, CSS, JavaScript, React, and Node.js with hands-on projects.",
    priceInPaise: 299900,
    difficulty: Difficulty.BEGINNER,
    featured: true,
    instructorId: instructor1.id,
    category: "Web Development",
    modules: [
      {
        title: "Foundations of the Web",
        lessons: [lesson("How the web works"), lesson("HTML essentials"), lesson("CSS layout and styling")],
        quiz: {
          title: "Foundations Quiz",
          passScore: 70,
          questions: [
            {
              text: "Which language is used to structure content on the web?",
              choices: [["HTML", true], ["CSS", false], ["SQL", false], ["JSON", false]],
            },
            {
              text: "What does CSS stand for?",
              choices: [["Cascading Style Sheets", true], ["Creative Style System", false], ["Computer Styled Sections", false], ["Colorful Style Syntax", false]],
            },
            {
              text: "Which HTTP method is typically used to fetch data?",
              choices: [["GET", true], ["SET", false], ["FETCH", false], ["PUSH", false]],
            },
          ],
        },
      },
      {
        title: "JavaScript Fundamentals",
        lessons: [lesson("Variables and types"), lesson("Functions and scope"), lesson("DOM manipulation")],
        quiz: {
          title: "JavaScript Quiz",
          passScore: 70,
          questions: [
            {
              text: "Which keyword declares a block-scoped variable?",
              choices: [["let", true], ["var", false], ["def", false], ["const only", false]],
            },
            {
              text: "What does DOM stand for?",
              choices: [["Document Object Model", true], ["Data Order Map", false], ["Display Object Mode", false], ["Document Order Model", false]],
            },
            {
              text: "Which method selects an element by id?",
              choices: [["document.getElementById", true], ["document.query", false], ["document.find", false], ["document.select", false]],
            },
          ],
        },
      },
      {
        title: "Building with React",
        lessons: [lesson("Components and props"), lesson("State and hooks"), lesson("Deploying your app")],
      },
    ],
  });

  const dataScience = await createCourse({
    title: "Python for Data Science",
    slug: "python-for-data-science",
    description:
      "Learn Python, pandas, and visualization to analyze real datasets and tell stories with data.",
    priceInPaise: 349900,
    difficulty: Difficulty.INTERMEDIATE,
    featured: true,
    instructorId: instructor1.id,
    category: "Data Science",
    modules: [
      {
        title: "Python Essentials",
        lessons: [lesson("Python syntax and data types"), lesson("Control flow and functions"), lesson("Working with files")],
        quiz: {
          title: "Python Essentials Quiz",
          passScore: 70,
          questions: [
            {
              text: "Which data type is immutable in Python?",
              choices: [["Tuple", true], ["List", false], ["Dict", false], ["Set", false]],
            },
            {
              text: "Which keyword defines a function?",
              choices: [["def", true], ["func", false], ["function", false], ["lambda only", false]],
            },
            {
              text: "What does len([1,2,3]) return?",
              choices: [["3", true], ["2", false], ["1", false], ["Error", false]],
            },
          ],
        },
      },
      {
        title: "Data Analysis with pandas",
        lessons: [lesson("DataFrames and Series"), lesson("Cleaning messy data"), lesson("Grouping and aggregation")],
        quiz: {
          title: "pandas Quiz",
          passScore: 70,
          questions: [
            {
              text: "Which pandas object represents a single column?",
              choices: [["Series", true], ["DataFrame", false], ["Array", false], ["Table", false]],
            },
            {
              text: "Which method reads a CSV file into a DataFrame?",
              choices: [["pd.read_csv", true], ["pd.load_csv", false], ["pd.open_csv", false], ["pd.import_csv", false]],
            },
            {
              text: "Which method groups rows by a column value?",
              choices: [["groupby", true], ["group_rows", false], ["aggregate", false], ["cluster", false]],
            },
          ],
        },
      },
    ],
  });

  const design = await createCourse({
    title: "UI/UX Design Foundations",
    slug: "ui-ux-design-foundations",
    description:
      "Master the principles of user-centered design: wireframing, prototyping, and usability testing.",
    priceInPaise: 199900,
    difficulty: Difficulty.BEGINNER,
    instructorId: instructor2.id,
    category: "Design",
    modules: [
      {
        title: "Design Thinking",
        lessons: [lesson("Empathize and define"), lesson("Ideation techniques"), lesson("Wireframing basics")],
        quiz: {
          title: "Design Thinking Quiz",
          passScore: 70,
          questions: [
            {
              text: "What is the first stage of design thinking?",
              choices: [["Empathize", true], ["Prototype", false], ["Test", false], ["Ship", false]],
            },
            {
              text: "A wireframe is best described as:",
              choices: [["A low-fidelity layout sketch", true], ["A final polished UI", false], ["A marketing document", false], ["A database schema", false]],
            },
            {
              text: "Usability testing primarily helps you:",
              choices: [["Validate designs with real users", true], ["Write backend code", false], ["Set pricing", false], ["File taxes", false]],
            },
          ],
        },
      },
      {
        title: "Prototyping",
        lessons: [lesson("From wireframe to prototype"), lesson("Interaction design basics")],
      },
    ],
  });

  const marketing = await createCourse({
    title: "Digital Marketing Mastery",
    slug: "digital-marketing-mastery",
    description:
      "SEO, content strategy, paid ads, and analytics — everything you need to grow an audience online.",
    priceInPaise: 249900,
    difficulty: Difficulty.INTERMEDIATE,
    instructorId: instructor2.id,
    category: "Business",
    modules: [
      {
        title: "Growth Foundations",
        lessons: [lesson("SEO basics"), lesson("Content strategy"), lesson("Email marketing")],
        quiz: {
          title: "Growth Foundations Quiz",
          passScore: 70,
          questions: [
            {
              text: "SEO stands for:",
              choices: [["Search Engine Optimization", true], ["Site Element Order", false], ["Sales Engagement Outreach", false], ["Search Efficiency Output", false]],
            },
            {
              text: "A good content strategy starts with:",
              choices: [["Knowing your audience", true], ["Buying ads first", false], ["Ignoring analytics", false], ["Posting randomly", false]],
            },
            {
              text: "Email open rate measures:",
              choices: [["% of recipients who opened the email", true], ["% who unsubscribed", false], ["Total emails sent", false], ["Bounce count", false]],
            },
          ],
        },
      },
    ],
  });

  const photography = await createCourse({
    title: "Intro to Photography",
    slug: "intro-to-photography",
    description:
      "A free crash course on composition, lighting, and camera basics for absolute beginners.",
    priceInPaise: 0,
    isFree: true,
    difficulty: Difficulty.BEGINNER,
    instructorId: instructor2.id,
    category: "Photography",
    modules: [
      {
        title: "Camera Basics",
        lessons: [lesson("Understanding exposure"), lesson("Composition rules")],
        quiz: {
          title: "Camera Basics Quiz",
          passScore: 60,
          questions: [
            {
              text: "The 'rule of thirds' is a guideline for:",
              choices: [["Composition", true], ["Shutter speed", false], ["ISO", false], ["White balance", false]],
            },
            {
              text: "A wider aperture (lower f-number) generally means:",
              choices: [["More light, shallower depth of field", true], ["Less light, deeper depth of field", false], ["No effect on light", false], ["Slower shutter only", false]],
            },
          ],
        },
      },
    ],
  });

  const bundle = await createCourse({
    title: "Career Launch Bundle",
    slug: "career-launch-bundle",
    description:
      "A discounted bundle covering web development, data science, and design — everything you need to launch a tech career.",
    priceInPaise: 499900,
    isBundle: true,
    difficulty: Difficulty.BEGINNER,
    featured: true,
    instructorId: instructor1.id,
    category: "Web Development",
    modules: [],
  });

  await prisma.course.update({
    where: { id: bundle.id },
    data: {
      bundleItems: {
        connect: [{ id: webDev.id }, { id: dataScience.id }, { id: design.id }],
      },
    },
  });

  // ---------- Enrollments & progress ----------
  async function enroll(studentId: string, courseId: string, source: EnrollmentSource) {
    await prisma.enrollment.upsert({
      where: { studentId_courseId: { studentId, courseId } },
      update: {},
      create: { studentId, courseId, source },
    });
  }

  // Ananya: mid-course in Web Dev, just enrolled in Data Science
  await enroll(student1.id, webDev.id, EnrollmentSource.PURCHASE);
  await enroll(student1.id, dataScience.id, EnrollmentSource.PURCHASE);
  await enroll(student1.id, photography.id, EnrollmentSource.FREE);

  const webDevModules = await prisma.module.findMany({
    where: { courseId: webDev.id },
    orderBy: { order: "asc" },
    include: { lessons: { orderBy: { order: "asc" } }, quiz: { include: { questions: { include: { choices: true } } } } },
  });

  // Complete first module's lessons + pass its quiz; complete one lesson of module 2.
  for (const l of webDevModules[0].lessons) {
    await prisma.lessonProgress.upsert({
      where: { studentId_lessonId: { studentId: student1.id, lessonId: l.id } },
      update: { completed: true, completedAt: new Date() },
      create: { studentId: student1.id, lessonId: l.id, completed: true, completedAt: new Date() },
    });
  }
  if (webDevModules[0].quiz) {
    const correctAnswers = Object.fromEntries(
      webDevModules[0].quiz.questions.map((q) => [q.id, q.choices.find((c) => c.isCorrect)?.id])
    );
    await prisma.quizAttempt.create({
      data: {
        studentId: student1.id,
        quizId: webDevModules[0].quiz.id,
        score: 100,
        passed: true,
        answersJson: JSON.stringify(correctAnswers),
      },
    });
  }
  if (webDevModules[1]) {
    await prisma.lessonProgress.upsert({
      where: { studentId_lessonId: { studentId: student1.id, lessonId: webDevModules[1].lessons[0].id } },
      update: { completed: true, completedAt: new Date() },
      create: { studentId: student1.id, lessonId: webDevModules[1].lessons[0].id, completed: true, completedAt: new Date() },
    });
    // One failed attempt on module 2's quiz to demonstrate retake flow.
    if (webDevModules[1].quiz) {
      const wrongAnswers = Object.fromEntries(
        webDevModules[1].quiz.questions.map((q) => [q.id, q.choices.find((c) => !c.isCorrect)?.id])
      );
      await prisma.quizAttempt.create({
        data: {
          studentId: student1.id,
          quizId: webDevModules[1].quiz.id,
          score: 0,
          passed: false,
          answersJson: JSON.stringify(wrongAnswers),
        },
      });
    }
  }

  // Vikram: completed UI/UX Design Foundations entirely (certificate), mid-progress on marketing
  await enroll(student2.id, design.id, EnrollmentSource.PURCHASE);
  await enroll(student2.id, marketing.id, EnrollmentSource.PURCHASE);

  const designModules = await prisma.module.findMany({
    where: { courseId: design.id },
    orderBy: { order: "asc" },
    include: { lessons: true, quiz: { include: { questions: { include: { choices: true } } } } },
  });
  for (const mod of designModules) {
    for (const l of mod.lessons) {
      await prisma.lessonProgress.upsert({
        where: { studentId_lessonId: { studentId: student2.id, lessonId: l.id } },
        update: { completed: true, completedAt: new Date() },
        create: { studentId: student2.id, lessonId: l.id, completed: true, completedAt: new Date() },
      });
    }
    if (mod.quiz) {
      const correctAnswers = Object.fromEntries(
        mod.quiz.questions.map((q) => [q.id, q.choices.find((c) => c.isCorrect)?.id])
      );
      await prisma.quizAttempt.create({
        data: {
          studentId: student2.id,
          quizId: mod.quiz.id,
          score: 100,
          passed: true,
          answersJson: JSON.stringify(correctAnswers),
        },
      });
    }
  }
  await prisma.certificate.upsert({
    where: { studentId_courseId: { studentId: student2.id, courseId: design.id } },
    update: {},
    create: {
      studentId: student2.id,
      courseId: design.id,
      certificateCode: `DU-${design.id.slice(-6).toUpperCase()}-${student2.id.slice(-6).toUpperCase()}`,
    },
  });
  await prisma.review.upsert({
    where: { studentId_courseId: { studentId: student2.id, courseId: design.id } },
    update: {},
    create: {
      studentId: student2.id,
      courseId: design.id,
      rating: 5,
      comment: "Clear, practical, and immediately useful. Loved the wireframing exercises!",
    },
  });

  // Priya: browsing, one free-course enrollment only
  await enroll(student3.id, photography.id, EnrollmentSource.FREE);

  // ---------- Orders / transactions ----------
  async function createOrder(opts: {
    userId: string;
    courseId: string;
    status: OrderStatus;
    paymentMethod?: PaymentMethod;
    daysAgo: number;
  }) {
    const course = await prisma.course.findUniqueOrThrow({ where: { id: opts.courseId } });
    const subtotal = course.priceInPaise;
    const gst = Math.round(subtotal * 0.18);
    const total = subtotal + gst;
    const createdAt = new Date(Date.now() - opts.daysAgo * 24 * 60 * 60 * 1000);
    const order = await prisma.order.create({
      data: {
        userId: opts.userId,
        subtotalPaise: subtotal,
        gstPaise: gst,
        totalPaise: total,
        status: opts.status,
        paymentMethod: opts.paymentMethod,
        gatewayOrderId: `order_seed_${Math.random().toString(36).slice(2, 10)}`,
        gatewayPaymentId: opts.status === OrderStatus.PAID ? `pay_seed_${Math.random().toString(36).slice(2, 10)}` : null,
        failureReason: opts.status === OrderStatus.FAILED ? "Payment declined by bank" : null,
        createdAt,
        paidAt: opts.status === OrderStatus.PAID ? createdAt : null,
        items: { create: [{ courseId: opts.courseId, unitPriceInPaise: subtotal }] },
      },
    });
    return order;
  }

  await createOrder({ userId: student1.id, courseId: webDev.id, status: OrderStatus.PAID, paymentMethod: PaymentMethod.UPI, daysAgo: 21 });
  await createOrder({ userId: student1.id, courseId: dataScience.id, status: OrderStatus.PAID, paymentMethod: PaymentMethod.CARD, daysAgo: 5 });
  await createOrder({ userId: student2.id, courseId: design.id, status: OrderStatus.PAID, paymentMethod: PaymentMethod.NETBANKING, daysAgo: 40 });
  await createOrder({ userId: student2.id, courseId: marketing.id, status: OrderStatus.PAID, paymentMethod: PaymentMethod.UPI, daysAgo: 3 });
  await createOrder({ userId: student3.id, courseId: webDev.id, status: OrderStatus.FAILED, paymentMethod: PaymentMethod.CARD, daysAgo: 2 });
  await createOrder({ userId: student3.id, courseId: dataScience.id, status: OrderStatus.FAILED, paymentMethod: PaymentMethod.WALLET, daysAgo: 1 });

  console.log("Seed complete.");
  console.log("Demo accounts (password: password123):");
  console.log(`  Admin:       ${admin.email}`);
  console.log(`  Instructor:  ${instructor1.email}, ${instructor2.email}`);
  console.log(`  Student:     ${student1.email}, ${student2.email}, ${student3.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
