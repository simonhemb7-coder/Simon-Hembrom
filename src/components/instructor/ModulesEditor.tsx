"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  Pencil,
  Loader2,
  ChevronDown,
  ChevronUp,
  FileQuestion,
  X,
} from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";

interface LessonData {
  id: string;
  title: string;
  content: string;
  durationMinutes: number;
  videoUrl: string | null;
  order: number;
}
interface QuestionData {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
}
interface QuizData {
  id: string;
  title: string;
  passPercentage: number;
  questions: QuestionData[];
}
interface ModuleData {
  id: string;
  title: string;
  order: number;
  lessons: LessonData[];
  quiz: QuizData | null;
}

async function apiCall(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
  return data;
}

export function ModulesEditor({ courseId, initialModules }: { courseId: string; initialModules: ModuleData[] }) {
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [addingModule, setAddingModule] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function addModule() {
    if (!newModuleTitle.trim()) return;
    setAddingModule(true);
    try {
      await apiCall(`/api/instructor/courses/${courseId}/modules`, "POST", { title: newModuleTitle.trim() });
      setNewModuleTitle("");
      toast("Module added.", "success");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not add module.", "error");
    } finally {
      setAddingModule(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-display text-lg font-semibold text-espresso">Modules</h3>
      {initialModules.length === 0 && (
        <p className="rounded-xl border border-dashed border-espresso/20 bg-ivory-dim/60 p-4 text-sm text-espresso-soft">
          No modules yet. Add your first module below to start building the syllabus.
        </p>
      )}
      {initialModules.map((mod, idx) => (
        <ModuleCard key={mod.id} module={mod} index={idx} />
      ))}

      <div className="flex gap-2 rounded-xl border border-dashed border-espresso/20 p-3">
        <input
          value={newModuleTitle}
          onChange={(e) => setNewModuleTitle(e.target.value)}
          placeholder="New module title"
          className="flex-1 rounded-lg border border-espresso/20 px-3 py-2 text-sm outline-none focus:border-gold"
          onKeyDown={(e) => e.key === "Enter" && addModule()}
        />
        <button
          onClick={addModule}
          disabled={addingModule}
          className="flex items-center gap-1.5 rounded-lg bg-espresso px-4 py-2 text-sm font-medium text-ivory hover:bg-espresso-soft disabled:opacity-60"
        >
          {addingModule ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
          Add module
        </button>
      </div>
    </div>
  );
}

function ModuleCard({ module: mod, index }: { module: ModuleData; index: number }) {
  const [collapsed, setCollapsed] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(mod.title);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function saveTitle() {
    setBusy(true);
    try {
      await apiCall(`/api/instructor/modules/${mod.id}`, "PATCH", { title });
      setEditingTitle(false);
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function deleteModule() {
    if (!confirm(`Delete module "${mod.title}" and all its lessons/quiz?`)) return;
    setBusy(true);
    try {
      await apiCall(`/api/instructor/modules/${mod.id}`, "DELETE");
      toast("Module deleted.", "success");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not delete.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-espresso/10 bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-espresso/10 bg-ivory-dim/50 px-4 py-3">
        {editingTitle ? (
          <div className="flex flex-1 items-center gap-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="flex-1 rounded-lg border border-espresso/20 px-2.5 py-1.5 text-sm outline-none focus:border-gold"
            />
            <button onClick={saveTitle} disabled={busy} className="text-xs font-medium text-gold hover:underline">
              Save
            </button>
            <button onClick={() => setEditingTitle(false)} className="text-espresso-soft">
              <X size={14} />
            </button>
          </div>
        ) : (
          <button onClick={() => setCollapsed((c) => !c)} className="flex flex-1 items-center gap-2 text-left">
            {collapsed ? <ChevronDown size={16} className="text-espresso-soft" /> : <ChevronUp size={16} className="text-espresso-soft" />}
            <span className="text-sm font-semibold text-espresso">
              Module {index + 1}: {mod.title}
            </span>
          </button>
        )}
        {!editingTitle && (
          <div className="flex shrink-0 items-center gap-1">
            <button onClick={() => setEditingTitle(true)} className="p-1.5 text-espresso-soft hover:text-gold">
              <Pencil size={14} />
            </button>
            <button onClick={deleteModule} disabled={busy} className="p-1.5 text-espresso-soft hover:text-red-600">
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="flex flex-col gap-3 p-4">
          <LessonList moduleId={mod.id} lessons={mod.lessons} />
          <QuizSection moduleId={mod.id} quiz={mod.quiz} />
        </div>
      )}
    </div>
  );
}

function LessonList({ moduleId, lessons }: { moduleId: string; lessons: LessonData[] }) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const toast = useToast();
  const router = useRouter();

  async function deleteLesson(id: string, title: string) {
    if (!confirm(`Delete lesson "${title}"?`)) return;
    try {
      await apiCall(`/api/instructor/lessons/${id}`, "DELETE");
      toast("Lesson deleted.", "success");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not delete.", "error");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-espresso-soft">Lessons</p>
      {lessons.length === 0 && <p className="text-sm text-espresso-soft">No lessons yet.</p>}
      {lessons.map((lesson) =>
        editingId === lesson.id ? (
          <LessonForm
            key={lesson.id}
            moduleId={moduleId}
            lesson={lesson}
            onDone={() => setEditingId(null)}
          />
        ) : (
          <div key={lesson.id} className="flex items-center justify-between gap-2 rounded-lg border border-espresso/10 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm text-espresso">{lesson.title}</p>
              <p className="text-xs text-espresso-soft">{lesson.durationMinutes} min</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button onClick={() => setEditingId(lesson.id)} className="p-1.5 text-espresso-soft hover:text-gold">
                <Pencil size={13} />
              </button>
              <button onClick={() => deleteLesson(lesson.id, lesson.title)} className="p-1.5 text-espresso-soft hover:text-red-600">
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        )
      )}

      {adding ? (
        <LessonForm moduleId={moduleId} onDone={() => setAdding(false)} />
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="flex items-center gap-1.5 self-start rounded-lg border border-dashed border-espresso/20 px-3 py-1.5 text-xs font-medium text-espresso-soft hover:border-gold hover:text-gold"
        >
          <Plus size={13} /> Add lesson
        </button>
      )}
    </div>
  );
}

function LessonForm({
  moduleId,
  lesson,
  onDone,
}: {
  moduleId: string;
  lesson?: LessonData;
  onDone: () => void;
}) {
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [content, setContent] = useState(lesson?.content ?? "");
  const [durationMinutes, setDurationMinutes] = useState(lesson?.durationMinutes ?? 10);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function save() {
    if (!title.trim() || !content.trim()) {
      toast("Title and content are required.", "error");
      return;
    }
    setBusy(true);
    try {
      if (lesson) {
        await apiCall(`/api/instructor/lessons/${lesson.id}`, "PATCH", { title, content, durationMinutes });
      } else {
        await apiCall(`/api/instructor/modules/${moduleId}/lessons`, "POST", { title, content, durationMinutes });
      }
      toast(lesson ? "Lesson updated." : "Lesson added.", "success");
      onDone();
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save lesson.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-gold/40 bg-ivory-dim/50 p-3">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Lesson title"
        className="rounded-lg border border-espresso/20 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-gold"
      />
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Lesson content"
        rows={3}
        className="rounded-lg border border-espresso/20 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-gold"
      />
      <div className="flex items-center gap-2">
        <label className="text-xs text-espresso-soft">Duration (min)</label>
        <input
          type="number"
          min={1}
          value={durationMinutes}
          onChange={(e) => setDurationMinutes(Number(e.target.value))}
          className="w-20 rounded-lg border border-espresso/20 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-gold"
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={save}
          disabled={busy}
          className="flex items-center gap-1.5 rounded-full bg-espresso px-4 py-1.5 text-xs font-medium text-ivory hover:bg-espresso-soft disabled:opacity-60"
        >
          {busy && <Loader2 size={12} className="animate-spin" />}
          Save
        </button>
        <button onClick={onDone} className="rounded-full border border-espresso/20 px-4 py-1.5 text-xs font-medium text-espresso-soft">
          Cancel
        </button>
      </div>
    </div>
  );
}

function QuizSection({ moduleId, quiz }: { moduleId: string; quiz: QuizData | null }) {
  const [editing, setEditing] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function deleteQuiz() {
    if (!confirm("Delete this module's quiz and all attempts?")) return;
    try {
      await apiCall(`/api/instructor/modules/${moduleId}/quiz`, "DELETE");
      toast("Quiz deleted.", "success");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not delete quiz.", "error");
    }
  }

  if (editing) {
    return <QuizForm moduleId={moduleId} quiz={quiz} onDone={() => setEditing(false)} />;
  }

  return (
    <div className="border-t border-espresso/10 pt-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-espresso-soft">Quiz</p>
      {quiz ? (
        <div className="flex items-center justify-between rounded-lg border border-espresso/10 px-3 py-2">
          <div>
            <p className="flex items-center gap-1.5 text-sm text-espresso">
              <FileQuestion size={14} className="text-gold" /> {quiz.title}
            </p>
            <p className="text-xs text-espresso-soft">
              {quiz.questions.length} questions · pass mark {quiz.passPercentage}%
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setEditing(true)} className="p-1.5 text-espresso-soft hover:text-gold">
              <Pencil size={13} />
            </button>
            <button onClick={deleteQuiz} className="p-1.5 text-espresso-soft hover:text-red-600">
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setEditing(true)}
          className="flex items-center gap-1.5 rounded-lg border border-dashed border-espresso/20 px-3 py-1.5 text-xs font-medium text-espresso-soft hover:border-gold hover:text-gold"
        >
          <Plus size={13} /> Add quiz
        </button>
      )}
    </div>
  );
}

function QuizForm({ moduleId, quiz, onDone }: { moduleId: string; quiz: QuizData | null; onDone: () => void }) {
  const [title, setTitle] = useState(quiz?.title ?? "Module Quiz");
  const [passPercentage, setPassPercentage] = useState(quiz?.passPercentage ?? 70);
  const [questions, setQuestions] = useState<QuestionData[]>(
    quiz?.questions.length
      ? quiz.questions
      : [{ id: "new-0", text: "", options: ["", ""], correctIndex: 0 }]
  );
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();

  function updateQuestion(i: number, patch: Partial<QuestionData>) {
    setQuestions((qs) => qs.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  }
  function updateOption(qi: number, oi: number, value: string) {
    setQuestions((qs) =>
      qs.map((q, idx) => (idx === qi ? { ...q, options: q.options.map((o, j) => (j === oi ? value : o)) } : q))
    );
  }
  function addOption(qi: number) {
    setQuestions((qs) => qs.map((q, idx) => (idx === qi && q.options.length < 6 ? { ...q, options: [...q.options, ""] } : q)));
  }
  function removeOption(qi: number, oi: number) {
    setQuestions((qs) =>
      qs.map((q, idx) =>
        idx === qi && q.options.length > 2
          ? { ...q, options: q.options.filter((_, j) => j !== oi), correctIndex: q.correctIndex === oi ? 0 : q.correctIndex }
          : q
      )
    );
  }
  function addQuestion() {
    setQuestions((qs) => [...qs, { id: `new-${qs.length}`, text: "", options: ["", ""], correctIndex: 0 }]);
  }
  function removeQuestion(i: number) {
    setQuestions((qs) => qs.filter((_, idx) => idx !== i));
  }

  async function save() {
    if (!title.trim()) return toast("Quiz title is required.", "error");
    if (questions.length === 0) return toast("Add at least one question.", "error");
    for (const q of questions) {
      if (!q.text.trim() || q.options.some((o) => !o.trim())) {
        toast("Every question needs text and all options filled in.", "error");
        return;
      }
    }
    setBusy(true);
    try {
      await apiCall(`/api/instructor/modules/${moduleId}/quiz`, "PUT", {
        title,
        passPercentage,
        questions: questions.map((q) => ({ text: q.text, options: q.options, correctIndex: q.correctIndex })),
      });
      toast("Quiz saved.", "success");
      onDone();
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save quiz.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-gold/40 bg-ivory-dim/50 p-3">
      <div className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Quiz title"
          className="flex-1 rounded-lg border border-espresso/20 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-gold"
        />
        <div className="flex items-center gap-1.5">
          <label className="text-xs text-espresso-soft">Pass %</label>
          <input
            type="number"
            min={1}
            max={100}
            value={passPercentage}
            onChange={(e) => setPassPercentage(Number(e.target.value))}
            className="w-16 rounded-lg border border-espresso/20 bg-white px-2 py-1.5 text-sm outline-none focus:border-gold"
          />
        </div>
      </div>

      {questions.map((q, qi) => (
        <div key={q.id} className="rounded-lg border border-espresso/10 bg-white p-3">
          <div className="mb-2 flex items-center gap-2">
            <input
              value={q.text}
              onChange={(e) => updateQuestion(qi, { text: e.target.value })}
              placeholder={`Question ${qi + 1}`}
              className="flex-1 rounded-lg border border-espresso/20 px-2.5 py-1.5 text-sm outline-none focus:border-gold"
            />
            {questions.length > 1 && (
              <button onClick={() => removeQuestion(qi)} className="text-espresso-soft hover:text-red-600">
                <Trash2 size={14} />
              </button>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            {q.options.map((opt, oi) => (
              <div key={oi} className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={q.correctIndex === oi}
                  onChange={() => updateQuestion(qi, { correctIndex: oi })}
                  className="accent-gold"
                  title="Mark as correct answer"
                />
                <input
                  value={opt}
                  onChange={(e) => updateOption(qi, oi, e.target.value)}
                  placeholder={`Option ${oi + 1}`}
                  className="flex-1 rounded-lg border border-espresso/20 px-2.5 py-1 text-sm outline-none focus:border-gold"
                />
                {q.options.length > 2 && (
                  <button onClick={() => removeOption(qi, oi)} className="text-espresso-soft hover:text-red-600">
                    <X size={13} />
                  </button>
                )}
              </div>
            ))}
            {q.options.length < 6 && (
              <button onClick={() => addOption(qi)} className="self-start text-xs font-medium text-gold hover:underline">
                + Add option
              </button>
            )}
          </div>
        </div>
      ))}

      <button
        onClick={addQuestion}
        className="flex items-center gap-1.5 self-start rounded-lg border border-dashed border-espresso/20 px-3 py-1.5 text-xs font-medium text-espresso-soft hover:border-gold hover:text-gold"
      >
        <Plus size={13} /> Add question
      </button>

      <div className="flex gap-2">
        <button
          onClick={save}
          disabled={busy}
          className="flex items-center gap-1.5 rounded-full bg-espresso px-4 py-1.5 text-xs font-medium text-ivory hover:bg-espresso-soft disabled:opacity-60"
        >
          {busy && <Loader2 size={12} className="animate-spin" />}
          Save quiz
        </button>
        <button onClick={onDone} className="rounded-full border border-espresso/20 px-4 py-1.5 text-xs font-medium text-espresso-soft">
          Cancel
        </button>
      </div>
    </div>
  );
}
