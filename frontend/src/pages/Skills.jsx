import { useEffect, useState } from "react";
import { BookOpen, Edit3, Lightbulb, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button, Card, EmptyState, ErrorMessage, FormField, LoadingState, Modal, PageHeading, ProgressBar } from "../components/Ui.jsx";
import { api } from "../lib/api.js";

const defaultSkills = ["Data Structures and Algorithms", "Web Development", "Java", "C++", "Python", "AI/ML", "Database Management"];

export default function Skills() {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try { const { skills: items } = await api("/skills"); setSkills(items); setError(""); }
    catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = { name: form.get("name"), progress: Number(form.get("progress")), status: form.get("status"), goal: form.get("goal") };
    setBusy(true);
    try {
      if (editor.skill) await api(`/skills/${editor.skill._id}`, { method: "PATCH", body: JSON.stringify(payload) });
      else await api("/skills", { method: "POST", body: JSON.stringify(payload) });
      setEditor(null); await load();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }

  async function remove(skill) {
    if (!window.confirm(`Remove ${skill.name} from your skills?`)) return;
    try { await api(`/skills/${skill._id}`, { method: "DELETE" }); await load(); }
    catch (requestError) { setError(requestError.message); }
  }

  if (loading) return <LoadingState />;
  const average = skills.length ? Math.round(skills.reduce((sum, skill) => sum + skill.progress, 0) / skills.length) : 0;
  return <>
    <PageHeading eyebrow="YOUR NEXT CHAPTER" title="Skills in progress" description="Keep an eye on the things you’re learning and where you want to go next." action={<Button onClick={() => setEditor({ skill: null })}><Plus size={16} /> Add a skill</Button>} />
    {error && <ErrorMessage>{error}</ErrorMessage>}
    <div className="skills-intro"><span className="skills-intro-icon"><Sparkles size={20} /></span><div><strong>A practice of your own</strong><p>Your progress is personal. Add a goal, come back to it, and adjust as you learn.</p></div><div className="skills-average"><strong>{average}%</strong><small>Average progress</small></div></div>
    {!skills.length ? <Card><EmptyState icon={Lightbulb} title="Start your skill stack" description="Add a technology or learning goal you want to work on." action={<Button onClick={() => setEditor({ skill: null })}><Plus size={16} /> Add a skill</Button>} /></Card> : <div className="skills-grid">{skills.map((skill, index) => <Card className="skill-card" key={skill._id}><div className="skill-card-top"><span className={`skill-icon skill-tone-${index % 4}`}><BookOpen size={18} /></span><span className={`status-chip ${skill.status}`}>{labelForStatus(skill.status)}</span><div className="skill-actions"><button className="icon-button" aria-label={`Edit ${skill.name}`} onClick={() => setEditor({ skill })}><Edit3 size={15} /></button><button className="icon-button danger-icon" aria-label={`Delete ${skill.name}`} onClick={() => remove(skill)}><Trash2 size={15} /></button></div></div><h2>{skill.name}</h2><div className="skill-progress-heading"><span>Progress</span><strong>{skill.progress}%</strong></div><ProgressBar value={skill.progress} tone="violet" /><p className="skill-goal">{skill.goal || "Add a learning goal to keep your next step in view."}</p><button className="text-button skill-edit" onClick={() => setEditor({ skill })}>Update progress <Edit3 size={13} /></button></Card>)}</div>}
    <Card className="skill-suggestions"><div><span className="suggestion-icon"><Lightbulb size={18} /></span><span><strong>Need an idea to get started?</strong><small>These are popular learning tracks among students.</small></span></div><div className="suggestion-tags">{defaultSkills.filter((name) => !skills.some((skill) => skill.name.toLowerCase() === name.toLowerCase())).map((name) => <button key={name} onClick={() => setEditor({ skill: null, suggestedName: name })}><Plus size={13} />{name}</button>)}</div></Card>
    {editor && <Modal title={editor.skill ? "Update skill" : "Add a skill"} onClose={() => setEditor(null)} error={error}><form className="stack-form" onSubmit={save}><FormField name="name" label="Skill or learning track" placeholder="e.g. Web development" defaultValue={editor.skill?.name || editor.suggestedName || ""} maxLength="100" required /><FormField name="goal" label="Learning goal or note" as="textarea" rows="3" placeholder="What are you working toward?" defaultValue={editor.skill?.goal || ""} maxLength="500" /><div className="form-two-col"><FormField name="progress" label="Progress (%)" type="number" min="0" max="100" defaultValue={editor.skill?.progress ?? 0} required /><FormField name="status" label="Status" as="select" defaultValue={editor.skill?.status || "learning"}><option value="not-started">Not started</option><option value="learning">Learning</option><option value="practicing">Practicing</option><option value="comfortable">Comfortable</option></FormField></div><div className="form-actions"><Button type="button" variant="secondary" onClick={() => setEditor(null)}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save skill"}</Button></div></form></Modal>}
  </>;
}

function labelForStatus(status) { return ({ "not-started": "Not started", learning: "Learning", practicing: "Practicing", comfortable: "Comfortable" })[status] || status; }
