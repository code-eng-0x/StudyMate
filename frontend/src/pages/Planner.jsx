import { useEffect, useMemo, useState } from "react";
import { Check, CheckCircle2, Circle, Clock3, Edit3, ListFilter, Plus, Trash2 } from "lucide-react";
import { Button, Card, EmptyState, ErrorMessage, FormField, LoadingState, Modal, PageHeading } from "../components/Ui.jsx";
import { api } from "../lib/api.js";

const priorities = ["low", "medium", "high"];

export default function Planner() {
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [filters, setFilters] = useState({ status: "all", priority: "all", subjectId: "all", range: "all" });

  async function load() {
    try {
      const [taskData, subjectData] = await Promise.all([api("/tasks"), api("/subjects")]);
      setTasks(taskData.tasks);
      setSubjects(subjectData.subjects);
      setError("");
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function saveTask(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const dueValue = form.get("dueDate");
    const body = {
      title: form.get("title"),
      description: form.get("description"),
      subjectId: form.get("subjectId") || null,
      priority: form.get("priority"),
      dueDate: dueValue ? new Date(dueValue).toISOString() : null,
      status: form.get("status")
    };
    try {
      if (editor?.task) await api(`/tasks/${editor.task._id}`, { method: "PATCH", body: JSON.stringify(body) });
      else await api("/tasks", { method: "POST", body: JSON.stringify(body) });
      setEditor(null); await load();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }

  async function toggle(task) {
    try { await api(`/tasks/${task._id}`, { method: "PATCH", body: JSON.stringify({ status: task.status === "completed" ? "pending" : "completed" }) }); await load(); }
    catch (requestError) { setError(requestError.message); }
  }

  async function remove(task) {
    if (!window.confirm(`Delete “${task.title}”?`)) return;
    try { await api(`/tasks/${task._id}`, { method: "DELETE" }); await load(); }
    catch (requestError) { setError(requestError.message); }
  }

  const shown = useMemo(() => tasks.filter((task) => {
    if (filters.status !== "all" && task.status !== filters.status) return false;
    if (filters.priority !== "all" && task.priority !== filters.priority) return false;
    if (filters.subjectId !== "all" && task.subject?._id !== filters.subjectId) return false;
    if (filters.range !== "all") {
      if (!task.dueDate) return false;
      const due = new Date(task.dueDate);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const end = new Date(today); end.setDate(end.getDate() + (filters.range === "today" ? 1 : 7));
      if (due < today || due >= end) return false;
    }
    return true;
  }).sort((a, b) => {
    if (a.status !== b.status) return a.status === "completed" ? 1 : -1;
    return (a.dueDate || "9999").localeCompare(b.dueDate || "9999");
  }), [tasks, filters]);

  if (loading) return <LoadingState />;
  const pending = shown.filter((task) => task.status !== "completed");
  const completed = shown.filter((task) => task.status === "completed");
  return <>
    <PageHeading eyebrow="PLAN WITH PURPOSE" title="Study planner" description="Turn your study goals into small, clear next steps." action={<Button onClick={() => setEditor({ task: null })}><Plus size={16} /> Add a task</Button>} />
    {error && <ErrorMessage>{error}</ErrorMessage>}
    <div className="planner-summary"><div className="planner-summary-icon"><CheckCircle2 size={20} /></div><div><strong>{tasks.filter((task) => task.status === "completed").length} tasks completed</strong><small>out of {tasks.length} total</small></div><div className="planner-summary-count"><strong>{tasks.filter((task) => task.status !== "completed" && task.dueDate && new Date(task.dueDate) < new Date()).length}</strong><small>Overdue</small></div></div>
    <Card className="filter-card"><span className="filter-title"><ListFilter size={16} /> Filter tasks</span><div className="filter-controls">
      <select aria-label="Filter by status" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}><option value="all">All status</option><option value="pending">Pending</option><option value="completed">Completed</option></select>
      <select aria-label="Filter by priority" value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}><option value="all">All priorities</option>{priorities.map((priority) => <option key={priority} value={priority}>{capitalize(priority)} priority</option>)}</select>
      <select aria-label="Filter by subject" value={filters.subjectId} onChange={(e) => setFilters({ ...filters, subjectId: e.target.value })}><option value="all">All subjects</option>{subjects.map((subject) => <option value={subject._id} key={subject._id}>{subject.name}</option>)}</select>
      <select aria-label="Filter by due date" value={filters.range} onChange={(e) => setFilters({ ...filters, range: e.target.value })}><option value="all">Any date</option><option value="today">Due today</option><option value="week">Next 7 days</option></select>
    </div></Card>
    <div className="planner-columns">
      <TaskGroup title="To do" count={pending.length} icon={Circle} tasks={pending} onToggle={toggle} onEdit={(task) => setEditor({ task })} onDelete={remove} subjects={subjects} onAdd={() => setEditor({ task: null })} />
      <TaskGroup title="Completed" count={completed.length} icon={CheckCircle2} tasks={completed} onToggle={toggle} onEdit={(task) => setEditor({ task })} onDelete={remove} subjects={subjects} />
    </div>
    {editor && <Modal title={editor.task ? "Edit study task" : "Add a study task"} onClose={() => setEditor(null)} error={error}><form className="stack-form" onSubmit={saveTask}>
      <FormField name="title" label="Task title" placeholder="e.g. Review linked lists" defaultValue={editor.task?.title || ""} minLength="2" maxLength="120" required />
      <FormField name="description" label="Description (optional)" as="textarea" rows="3" placeholder="Add a note or break this down…" defaultValue={editor.task?.description || ""} maxLength="1000" />
      <div className="form-two-col"><FormField name="subjectId" label="Subject" as="select" defaultValue={editor.task?.subject?._id || ""}><option value="">Personal study</option>{subjects.map((subject) => <option key={subject._id} value={subject._id}>{subject.name}</option>)}</FormField><FormField name="priority" label="Priority" as="select" defaultValue={editor.task?.priority || "medium"}>{priorities.map((value) => <option key={value} value={value}>{capitalize(value)}</option>)}</FormField></div>
      <div className="form-two-col"><FormField name="dueDate" label="Due date & time" type="datetime-local" defaultValue={editor.task?.dueDate ? toLocalDateTime(editor.task.dueDate) : ""} /><FormField name="status" label="Status" as="select" defaultValue={editor.task?.status || "pending"}><option value="pending">Pending</option><option value="completed">Completed</option></FormField></div>
      <div className="form-actions"><Button type="button" variant="secondary" onClick={() => setEditor(null)}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save task"}</Button></div>
    </form></Modal>}
  </>;
}

function TaskGroup({ title, count, icon: Icon, tasks, onToggle, onEdit, onDelete, onAdd }) {
  return <Card className="task-group"><div className="card-heading"><div className="task-group-title"><Icon size={18} /><h2>{title}</h2><span className="count-pill">{count}</span></div>{title === "To do" && <button className="icon-button" aria-label="Add task" onClick={onAdd}><Plus size={18} /></button>}</div>
    {!tasks.length ? <EmptyState icon={title === "To do" ? Clock3 : CheckCircle2} title={title === "To do" ? "Clear space to focus" : "Your wins will show up here"} description={title === "To do" ? "Add a task when you’re ready to plan your next study session." : "Completed tasks are a nice reminder of what you’ve learned."} /> :
      <div className="planner-task-list">{tasks.map((task) => <article className={`planner-task ${task.status === "completed" ? "completed-task" : ""}`} key={task._id}><button className={`task-toggle ${task.status === "completed" ? "checked" : ""}`} aria-label={task.status === "completed" ? "Mark as pending" : "Mark as complete"} onClick={() => onToggle(task)}>{task.status === "completed" ? <Check size={14} /> : <Circle size={16} />}</button><div className="planner-task-body"><strong>{task.title}</strong><p>{task.description || task.subject?.name || "Personal study"}</p><div className="task-meta"><span className={`priority-chip ${task.priority}`}>{capitalize(task.priority)} priority</span>{task.dueDate && <span className={`due-date ${task.status !== "completed" && new Date(task.dueDate) < new Date() ? "overdue" : ""}`}><Clock3 size={12} />{new Date(task.dueDate).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>}</div></div><div className="task-actions"><button className="icon-button" aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}><Edit3 size={15} /></button><button className="icon-button danger-icon" aria-label={`Delete ${task.title}`} onClick={() => onDelete(task)}><Trash2 size={15} /></button></div></article>)}</div>}
  </Card>;
}

function capitalize(value = "") { return value.charAt(0).toUpperCase() + value.slice(1); }
function toLocalDateTime(value) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
