import { useEffect, useState } from "react";
import { BookOpen, Check, ChevronDown, ChevronRight, Circle, Edit3, Layers3, Plus, Trash2 } from "lucide-react";
import { Button, Card, EmptyState, ErrorMessage, FormField, LoadingState, Modal, PageHeading, ProgressBar } from "../components/Ui.jsx";
import { api } from "../lib/api.js";

export default function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const { subjects: items } = await api("/subjects");
      setSubjects(items);
      setError("");
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function submitSubject(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const payload = { name: form.get("name"), code: form.get("code"), semester: Number(form.get("semester")), branch: form.get("branch"), color: form.get("color") };
      if (editor?.kind === "subject" && editor.item?._id) await api(`/subjects/${editor.item._id}`, { method: "PATCH", body: JSON.stringify(payload) });
      else await api("/subjects", { method: "POST", body: JSON.stringify(payload) });
      setEditor(null); await load();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }

  async function submitUnit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const payload = { title: form.get("title"), description: form.get("description"), order: Number(form.get("order") || 0) };
      if (editor.kind === "unit") await api(`/subjects/units/${editor.item._id}`, { method: "PATCH", body: JSON.stringify(payload) });
      else await api(`/subjects/${editor.subjectId}/units`, { method: "POST", body: JSON.stringify(payload) });
      setEditor(null); await load();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }

  async function submitTopic(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const payload = { title: form.get("title") };
      if (editor.kind === "topic") await api(`/subjects/topics/${editor.item._id}`, { method: "PATCH", body: JSON.stringify(payload) });
      else await api(`/subjects/units/${editor.unitId}/topics`, { method: "POST", body: JSON.stringify(payload) });
      setEditor(null); await load();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }

  async function remove(path, label) {
    if (!window.confirm(`Delete ${label}? This action cannot be undone.`)) return;
    try { await api(path, { method: "DELETE" }); await load(); }
    catch (requestError) { setError(requestError.message); }
  }

  async function toggleTopic(topic) {
    try { await api(`/subjects/topics/${topic._id}`, { method: "PATCH", body: JSON.stringify({ completed: !topic.completed }) }); await load(); }
    catch (requestError) { setError(requestError.message); }
  }

  async function toggleUnit(unit) {
    try { await api(`/subjects/units/${unit._id}`, { method: "PATCH", body: JSON.stringify({ completed: !unit.completed }) }); await load(); }
    catch (requestError) { setError(requestError.message); }
  }

  if (loading) return <LoadingState />;
  const totalUnits = subjects.reduce((total, subject) => total + (subject.units?.length || 0), 0);
  const completedUnits = subjects.reduce((total, subject) => total + (subject.units || []).filter((unit) => unit.completed).length, 0);

  return <>
    <PageHeading eyebrow="YOUR COURSEWORK" title="Subjects & syllabus" description="Break the semester into manageable pieces, then track what you’ve covered." action={<Button onClick={() => setEditor({ kind: "subject" })}><Plus size={16} /> Add subject</Button>} />
    {error && <ErrorMessage>{error}</ErrorMessage>}
    <div className="subject-summary"><div><span className="summary-icon"><BookOpen size={19} /></span><span><strong>{subjects.length}</strong><small>Subjects</small></span></div><div><span className="summary-icon violet-summary"><Layers3 size={19} /></span><span><strong>{completedUnits} / {totalUnits}</strong><small>Units completed</small></span></div><div className="subject-overall"><span><strong>{totalUnits ? Math.round(completedUnits / totalUnits * 100) : 0}%</strong><small>Overall syllabus progress</small></span><ProgressBar value={totalUnits ? completedUnits / totalUnits * 100 : 0} /></div></div>
    {!subjects.length ? <Card><EmptyState icon={BookOpen} title="Your semester starts here" description="Create your first subject and start adding units and topics." action={<Button onClick={() => setEditor({ kind: "subject" })}><Plus size={16} /> Add your first subject</Button>} /></Card> :
      <div className="subject-cards">{subjects.map((subject) => <SubjectCard key={subject._id} subject={subject} onEdit={() => setEditor({ kind: "subject", item: subject })} onDelete={() => remove(`/subjects/${subject._id}`, subject.name)} onAddUnit={() => setEditor({ kind: "new-unit", subjectId: subject._id })} onEditUnit={(unit) => setEditor({ kind: "unit", item: unit })} onDeleteUnit={(unit) => remove(`/subjects/units/${unit._id}`, unit.title)} onAddTopic={(unit) => setEditor({ kind: "new-topic", unitId: unit._id })} onEditTopic={(topic) => setEditor({ kind: "topic", item: topic })} onDeleteTopic={(topic) => remove(`/subjects/topics/${topic._id}`, topic.title)} onToggleTopic={toggleTopic} onToggleUnit={toggleUnit} />)}</div>}
    {editor && <Modal title={modalTitle(editor.kind)} onClose={() => setEditor(null)} error={error}>
      {editor.kind === "subject" && <form className="stack-form" onSubmit={submitSubject}>
        <FormField name="name" label="Subject name" placeholder="e.g. Data Structures" defaultValue={editor.item?.name || ""} maxLength="100" required />
        <div className="form-two-col"><FormField name="code" label="Subject code" placeholder="e.g. CS201" defaultValue={editor.item?.code || ""} maxLength="20" /><FormField name="semester" label="Semester" as="select" defaultValue={editor.item?.semester || 1}>{Array.from({ length: 8 }, (_, i) => <option value={i + 1} key={i}>Semester {i + 1}</option>)}</FormField></div>
        <div className="form-two-col"><FormField name="branch" label="Branch" placeholder="e.g. CSE" defaultValue={editor.item?.branch || ""} maxLength="80" /><FormField name="color" label="Accent color" as="select" defaultValue={editor.item?.color || "blue"}><option value="blue">Ocean blue</option><option value="violet">Soft violet</option><option value="green">Sage green</option><option value="amber">Warm amber</option></FormField></div>
        <ModalActions busy={busy} onCancel={() => setEditor(null)} />
      </form>}
      {(editor.kind === "new-unit" || editor.kind === "unit") && <form className="stack-form" onSubmit={submitUnit}><FormField name="title" label="Unit name" placeholder="e.g. Arrays and strings" defaultValue={editor.item?.title || ""} maxLength="100" required /><FormField name="description" label="Short note (optional)" as="textarea" rows="3" placeholder="What does this unit cover?" defaultValue={editor.item?.description || ""} maxLength="500" /><FormField name="order" label="Order" type="number" min="0" defaultValue={editor.item?.order || 0} /><ModalActions busy={busy} onCancel={() => setEditor(null)} /></form>}
      {(editor.kind === "new-topic" || editor.kind === "topic") && <form className="stack-form" onSubmit={submitTopic}><FormField name="title" label="Topic name" placeholder="e.g. Binary search" defaultValue={editor.item?.title || ""} maxLength="120" required /><ModalActions busy={busy} onCancel={() => setEditor(null)} /></form>}
    </Modal>}
  </>;
}

function SubjectCard({ subject, onEdit, onDelete, onAddUnit, onEditUnit, onDeleteUnit, onAddTopic, onEditTopic, onDeleteTopic, onToggleTopic, onToggleUnit }) {
  const [expanded, setExpanded] = useState(true);
  const units = subject.units || [];
  const complete = units.filter((unit) => unit.completed).length;
  const progress = units.length ? Math.round(complete / units.length * 100) : 0;
  return <Card className="subject-card">
    <div className="subject-card-heading"><span className={`subject-symbol ${subject.color || "blue"}`}><BookOpen size={19} /></span><div className="subject-title"><h2>{subject.name}</h2><p>{subject.code || "No course code"}{subject.semester ? ` · Semester ${subject.semester}` : ""}{subject.branch ? ` · ${subject.branch}` : ""}</p></div><div className="subject-card-actions"><button className="icon-button" aria-label={`Edit ${subject.name}`} onClick={onEdit}><Edit3 size={16} /></button><button className="icon-button danger-icon" aria-label={`Delete ${subject.name}`} onClick={onDelete}><Trash2 size={16} /></button><button className="icon-button" aria-label={expanded ? "Collapse subject" : "Expand subject"} onClick={() => setExpanded((open) => !open)}>{expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}</button></div></div>
    <div className="subject-progress-heading"><span>{complete} of {units.length} units complete</span><strong>{progress}%</strong></div><ProgressBar value={progress} tone={subject.color || "blue"} />
    {expanded && <div className="unit-list">{units.map((unit) => <UnitRow key={unit._id} unit={unit} onEdit={() => onEditUnit(unit)} onDelete={() => onDeleteUnit(unit)} onAddTopic={() => onAddTopic(unit)} onEditTopic={onEditTopic} onDeleteTopic={onDeleteTopic} onToggleTopic={onToggleTopic} onToggleUnit={onToggleUnit} />)}
      <button className="add-unit-row" onClick={onAddUnit}><Plus size={15} /> Add a unit</button>
    </div>}
  </Card>;
}

function UnitRow({ unit, onEdit, onDelete, onAddTopic, onEditTopic, onDeleteTopic, onToggleTopic, onToggleUnit }) {
  const [expanded, setExpanded] = useState(false);
  const topics = unit.topics || [];
  const done = topics.filter((topic) => topic.completed).length;
  return <div className="unit-row"><div className="unit-row-top">
    <button className={`unit-check ${unit.completed ? "checked" : ""}`} aria-label={unit.completed ? `Mark ${unit.title} incomplete` : `Mark ${unit.title} complete`} onClick={() => onToggleUnit(unit)}><span>{unit.completed ? <Check size={13} /> : <Circle size={13} />}</span></button>
    <button className="unit-expand" onClick={() => setExpanded((open) => !open)}><span className="unit-name">{unit.title}</span><small>{topics.length ? `${done}/${topics.length} topics` : "No topics yet"}</small></button>
    <div className="unit-actions"><button className="icon-button" aria-label={`Edit ${unit.title}`} onClick={onEdit}><Edit3 size={14} /></button><button className="icon-button danger-icon" aria-label={`Delete ${unit.title}`} onClick={onDelete}><Trash2 size={14} /></button>{topics.length > 0 && <button className="icon-button" aria-label={expanded ? "Hide topics" : "Show topics"} onClick={() => setExpanded((open) => !open)}>{expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</button>}</div>
  </div>
  {expanded && <div className="topic-list">{topics.map((topic) => <div className="topic-row" key={topic._id}><label className={topic.completed ? "topic-done" : ""}><input type="checkbox" checked={Boolean(topic.completed)} onChange={() => onToggleTopic(topic)} />{topic.title}</label><span><button className="icon-button" aria-label={`Edit ${topic.title}`} onClick={() => onEditTopic(topic)}><Edit3 size={13} /></button><button className="icon-button danger-icon" aria-label={`Delete ${topic.title}`} onClick={() => onDeleteTopic(topic)}><Trash2 size={13} /></button></span></div>)}<button className="add-topic-button" onClick={onAddTopic}><Plus size={13} /> Add topic</button></div>}
  </div>;
}

function modalTitle(kind) {
  return ({ subject: "Subject details", "new-unit": "Add a unit", unit: "Edit unit", "new-topic": "Add a topic", topic: "Edit topic" })[kind];
}

function ModalActions({ busy, onCancel }) {
  return <div className="form-actions"><Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button></div>;
}
