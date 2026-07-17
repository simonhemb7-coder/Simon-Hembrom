"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Plus, ExternalLink, CheckCircle2 } from "lucide-react";
import { Card, Button, Badge, LinkButton } from "@/components/ui";
import { useToast } from "@/components/toast";
import { formatPaise } from "@/lib/format";

type Choice = { id: string; text: string; isCorrect: boolean };
type Question = { id: string; text: string; choices: Choice[] };
type Quiz = { id: string; title: string; passScore: number; questions: Question[] };
type Lesson = { id: string; title: string; content: string; videoUrl: string | null; durationMin: number };
type CourseModule = { id: string; title: string; lessons: Lesson[]; quiz: Quiz | null };
type Course = {
  id: string;
  title: string;
  description: string;
  priceInPaise: number;
  isFree: boolean;
  difficulty: string;
  published: boolean;
  categoryId: string | null;
  modules: CourseModule[];
};

export function CourseEditor({
  course,
  categories,
}: {
  course: Course;
  categories: { id: string; name: string }[];
}) {
  const router = useRouter();
  const { showToast } = useToast();

  return (
    <div className="flex flex-col gap-6">
      <CourseInfoForm course={course} categories={categories} onSaved={() => router.refresh()} />

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-espresso-900">Curriculum</h2>
          <LinkButton href={`/courses/${course.id}`} variant="ghost" size="sm">
            <ExternalLink className="h-3.5 w-3.5" /> Preview
          </LinkButton>
        </div>
        {course.modules.map((mod, mi) => (
          <ModuleEditor key={mod.id} module={mod} index={mi} onChanged={() => router.refresh()} />
        ))}
        <AddModuleForm
          courseId={course.id}
          onAdded={() => {
            showToast("Module added.", "success");
            router.refresh();
          }}
        />
      </div>
    </div>
  );
}

function CourseInfoForm({
  course,
  categories,
  onSaved,
}: {
  course: Course;
  categories: { id: string; name: string }[];
  onSaved: () => void;
}) {
  const { showToast } = useToast();
  const [title, setTitle] = useState(course.title);
  const [description, setDescription] = useState(course.description);
  const [categoryId, setCategoryId] = useState(course.categoryId ?? "");
  const [difficulty, setDifficulty] = useState(course.difficulty);
  const [isFree, setIsFree] = useState(course.isFree);
  const [price, setPrice] = useState(String(course.priceInPaise / 100));
  const [published, setPublished] = useState(course.published);
  const [loading, setLoading] = useState(false);

  const lessonCount = course.modules.reduce((s, m) => s + m.lessons.length, 0);

  async function save(extra?: Partial<{ published: boolean }>) {
    setLoading(true);
    try {
      const res = await fetch(`/api/instructor/courses/${course.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          categoryId: categoryId || null,
          difficulty,
          isFree,
          priceInPaise: isFree ? 0 : Math.round(parseFloat(price || "0") * 100),
          ...extra,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Could not save.", "error");
        return;
      }
      if (extra?.published !== undefined) setPublished(extra.published);
      showToast("Course saved.", "success");
      onSaved();
    } catch {
      showToast("Network error.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-semibold text-espresso-900">{course.title}</h1>
        <Badge tone={published ? "success" : "neutral"}>{published ? "Published" : "Draft"}</Badge>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="mt-4 flex flex-col gap-4"
      >
        <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso-700">
          Title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso-700">
          Description
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso-700">
            Category
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
            >
              <option value="">Uncategorized</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso-700">
            Difficulty
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
            >
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </label>
        </div>
        <div className="flex items-end gap-3">
          <label className="flex items-center gap-2 text-sm font-medium text-espresso-700">
            <input
              type="checkbox"
              checked={isFree}
              onChange={(e) => setIsFree(e.target.checked)}
              className="accent-gold-600"
            />
            Free course
          </label>
          {!isFree && (
            <label className="flex flex-1 flex-col gap-1.5 text-sm font-medium text-espresso-700">
              Price (INR)
              <input
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
              />
            </label>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-espresso-100 pt-4">
          <Button type="submit" disabled={loading}>
            {loading ? "Saving…" : "Save changes"}
          </Button>
          {!published ? (
            <Button
              type="button"
              variant="secondary"
              disabled={loading || lessonCount === 0}
              onClick={() => save({ published: true })}
              title={lessonCount === 0 ? "Add at least one lesson before publishing" : undefined}
            >
              <CheckCircle2 className="h-4 w-4" /> Publish course
            </Button>
          ) : (
            <Button type="button" variant="secondary" disabled={loading} onClick={() => save({ published: false })}>
              Unpublish
            </Button>
          )}
          <span className="text-xs text-espresso-400">
            {isFree ? "Free" : formatPaise(Math.round(parseFloat(price || "0") * 100))}
          </span>
        </div>
      </form>
    </Card>
  );
}

function AddModuleForm({ courseId, onAdded }: { courseId: string; onAdded: () => void }) {
  const { showToast } = useToast();
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/instructor/courses/${courseId}/modules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Could not add module.", "error");
        return;
      }
      setTitle("");
      onAdded();
    } catch {
      showToast("Network error.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="New module title…"
        className="flex-1 rounded-lg border border-espresso-200 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
      />
      <Button type="submit" disabled={loading}>
        <Plus className="h-4 w-4" /> Add module
      </Button>
    </form>
  );
}

function ModuleEditor({
  module: mod,
  index,
  onChanged,
}: {
  module: CourseModule;
  index: number;
  onChanged: () => void;
}) {
  const { showToast } = useToast();
  const [deleting, setDeleting] = useState(false);

  async function deleteModule() {
    if (!confirm(`Delete module "${mod.title}" and all its lessons? This can't be undone.`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/instructor/modules/${mod.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error ?? "Could not delete module.", "error");
        return;
      }
      showToast("Module deleted.", "success");
      onChanged();
    } finally {
      setDeleting(false);
    }
  }

  async function deleteLesson(lessonId: string) {
    if (!confirm("Delete this lesson?")) return;
    const res = await fetch(`/api/instructor/lessons/${lessonId}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      showToast(data.error ?? "Could not delete lesson.", "error");
      return;
    }
    onChanged();
  }

  async function deleteQuiz(quizId: string) {
    if (!confirm("Delete this quiz?")) return;
    const res = await fetch(`/api/instructor/quizzes/${quizId}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      showToast(data.error ?? "Could not delete quiz.", "error");
      return;
    }
    onChanged();
  }

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-espresso-900">
          Module {index + 1}: {mod.title}
        </h3>
        <button
          onClick={deleteModule}
          disabled={deleting}
          className="text-espresso-300 hover:text-danger"
          aria-label="Delete module"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <ul className="mt-3 flex flex-col gap-1.5">
        {mod.lessons.map((l) => (
          <li
            key={l.id}
            className="flex items-center justify-between rounded-lg border border-espresso-100 px-3 py-2 text-sm"
          >
            <span className="text-espresso-700">
              {l.title} <span className="text-espresso-400">· {l.durationMin} min</span>
            </span>
            <button onClick={() => deleteLesson(l.id)} aria-label="Delete lesson">
              <Trash2 className="h-3.5 w-3.5 text-espresso-300 hover:text-danger" />
            </button>
          </li>
        ))}
      </ul>

      <AddLessonForm moduleId={mod.id} onAdded={onChanged} />

      <div className="mt-4 border-t border-espresso-100 pt-4">
        {mod.quiz ? (
          <div className="flex items-center justify-between rounded-lg bg-ivory-100 px-3 py-2 text-sm">
            <span className="text-espresso-700">
              Quiz: {mod.quiz.title} ({mod.quiz.questions.length} questions, pass {mod.quiz.passScore}%)
            </span>
            <button onClick={() => deleteQuiz(mod.quiz!.id)} aria-label="Delete quiz">
              <Trash2 className="h-3.5 w-3.5 text-espresso-300 hover:text-danger" />
            </button>
          </div>
        ) : (
          <AddQuizForm moduleId={mod.id} onAdded={onChanged} />
        )}
      </div>
    </Card>
  );
}

function AddLessonForm({ moduleId, onAdded }: { moduleId: string; onAdded: () => void }) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [durationMin, setDurationMin] = useState("10");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/instructor/modules/${moduleId}/lessons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, durationMin: parseInt(durationMin, 10) || 10 }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Could not add lesson.", "error");
        return;
      }
      setTitle("");
      setContent("");
      setOpen(false);
      onAdded();
    } catch {
      showToast("Network error.", "error");
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-2 flex items-center gap-1 text-sm font-medium text-gold-600 hover:text-gold-700"
      >
        <Plus className="h-3.5 w-3.5" /> Add lesson
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-2 rounded-lg border border-espresso-100 p-3">
      <input
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Lesson title"
        className="rounded-lg border border-espresso-200 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none"
      />
      <textarea
        required
        rows={3}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Lesson content"
        className="rounded-lg border border-espresso-200 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none"
      />
      <input
        type="number"
        min={1}
        value={durationMin}
        onChange={(e) => setDurationMin(e.target.value)}
        placeholder="Duration (min)"
        className="w-32 rounded-lg border border-espresso-200 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none"
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={loading}>
          {loading ? "Adding…" : "Add lesson"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

type DraftChoice = { text: string; isCorrect: boolean };
type DraftQuestion = { text: string; choices: DraftChoice[] };

function AddQuizForm({ moduleId, onAdded }: { moduleId: string; onAdded: () => void }) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("Module quiz");
  const [passScore, setPassScore] = useState("70");
  const [questions, setQuestions] = useState<DraftQuestion[]>([
    { text: "", choices: [{ text: "", isCorrect: true }, { text: "", isCorrect: false }] },
  ]);
  const [loading, setLoading] = useState(false);

  function updateQuestion(qi: number, text: string) {
    setQuestions((prev) => prev.map((q, i) => (i === qi ? { ...q, text } : q)));
  }
  function updateChoice(qi: number, ci: number, text: string) {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qi ? { ...q, choices: q.choices.map((c, j) => (j === ci ? { ...c, text } : c)) } : q
      )
    );
  }
  function setCorrect(qi: number, ci: number) {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qi ? { ...q, choices: q.choices.map((c, j) => ({ ...c, isCorrect: j === ci })) } : q
      )
    );
  }
  function addQuestion() {
    setQuestions((prev) => [
      ...prev,
      { text: "", choices: [{ text: "", isCorrect: true }, { text: "", isCorrect: false }] },
    ]);
  }
  function removeQuestion(qi: number) {
    setQuestions((prev) => prev.filter((_, i) => i !== qi));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/instructor/modules/${moduleId}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, passScore: parseInt(passScore, 10) || 70, questions }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Could not create quiz.", "error");
        return;
      }
      setOpen(false);
      onAdded();
    } catch {
      showToast("Network error.", "error");
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1 text-sm font-medium text-gold-600 hover:text-gold-700"
      >
        <Plus className="h-3.5 w-3.5" /> Add quiz
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-lg border border-espresso-100 p-3">
      <div className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Quiz title"
          className="flex-1 rounded-lg border border-espresso-200 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none"
        />
        <input
          type="number"
          min={1}
          max={100}
          value={passScore}
          onChange={(e) => setPassScore(e.target.value)}
          placeholder="Pass %"
          className="w-24 rounded-lg border border-espresso-200 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none"
        />
      </div>
      {questions.map((q, qi) => (
        <div key={qi} className="rounded-lg bg-ivory-100 p-3">
          <div className="flex items-center gap-2">
            <input
              required
              value={q.text}
              onChange={(e) => updateQuestion(qi, e.target.value)}
              placeholder={`Question ${qi + 1}`}
              className="flex-1 rounded-lg border border-espresso-200 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none"
            />
            {questions.length > 1 && (
              <button type="button" onClick={() => removeQuestion(qi)} aria-label="Remove question">
                <Trash2 className="h-4 w-4 text-espresso-300 hover:text-danger" />
              </button>
            )}
          </div>
          <div className="mt-2 flex flex-col gap-1.5">
            {q.choices.map((c, ci) => (
              <div key={ci} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`correct-${qi}`}
                  checked={c.isCorrect}
                  onChange={() => setCorrect(qi, ci)}
                  className="accent-gold-600"
                />
                <input
                  required
                  value={c.text}
                  onChange={(e) => updateChoice(qi, ci, e.target.value)}
                  placeholder={`Choice ${ci + 1}`}
                  className="flex-1 rounded-lg border border-espresso-200 px-3 py-1.5 text-sm focus:border-gold-500 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="secondary" onClick={addQuestion}>
          <Plus className="h-3.5 w-3.5" /> Add question
        </Button>
        <Button type="submit" size="sm" disabled={loading}>
          {loading ? "Saving…" : "Save quiz"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
