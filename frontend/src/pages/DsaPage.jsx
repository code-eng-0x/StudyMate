import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Code2, ExternalLink, Plus, Search, Trash2 } from "lucide-react";
import { Button, Card, EmptyState, ErrorMessage, FormField, LoadingState, Modal, PageHeading } from "../components/Ui.jsx";
import { api } from "../lib/api.js";

export default function DsaPage() {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState(false);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  async function load() {
    try { const { problems: items } = await api("/dsa"); setProblems(items); setError(""); }
    catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = { name: form.get("name"), platform: form.get("platform"), topic: form.get("topic"), difficulty: form.get("difficulty"), dateSolved: form.get("dateSolved"), notes: form.get("notes"), referenceUrl: form.get("referenceUrl") };
    setBusy(true);
    try { await api("/dsa", { method: "POST", body: JSON.stringify(payload) }); setEditor(false); await load(); }
    catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }

  async function remove(problem) {
    if (!window.confirm(`Remove “${problem.name}” from your practice log?`)) return;
    try { await api(`/dsa/${problem._id}`, { method: "DELETE" }); await load(); }
    catch (requestError) { setError(requestError.message); }
  }

  const counts = useMemo(() => ({ easy: problems.filter((item) => item.difficulty === "Easy").length, medium: problems.filter((item) => item.difficulty === "Medium").length, hard: problems.filter((item) => item.difficulty === "Hard").length }), [problems]);
  const visible = problems.filter((item) => (filter === "all" || item.difficulty.toLowerCase() === filter) && `${item.name} ${item.topic} ${item.platform}`.toLowerCase().includes(query.toLowerCase()));
  if (loading) return <LoadingState />;
  return <>
    <PageHeading eyebrow="PRACTICE, REFLECT, REPEAT" title="DSA practice" description="Keep your solved problems together and notice the topics you’re exploring." action={<Button onClick={() => setEditor(true)}><Plus size={16} /> Log a problem</Button>} />
    {error && <ErrorMessage>{error}</ErrorMessage>}
    <div className="dsa-summary"><div className="dsa-total"><span className="dsa-icon"><Code2 size={20} /></span><div><strong>{problems.length}</strong><small>Problems solved</small></div></div>{["Easy", "Medium", "Hard"].map((difficulty) => <div className="difficulty-total" key={difficulty}><span className={`difficulty-dot ${difficulty.toLowerCase()}`} /><div><strong>{counts[difficulty.toLowerCase()]}</strong><small>{difficulty}</small></div></div>)}</div>
    <Card className="dsa-log-card"><div className="dsa-log-header"><div><p className="eyebrow">YOUR PRACTICE LOG</p><h2>Problems solved</h2></div><label className="search-field"><Search size={16} /><input placeholder="Search problems or topics" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search problems" /></label></div>
      <div className="dsa-filters">{["all", "easy", "medium", "hard"].map((value) => <button className={filter === value ? "selected" : ""} key={value} onClick={() => setFilter(value)}>{value === "all" ? "All problems" : `${value[0].toUpperCase()}${value.slice(1)}`}</button>)}</div>
      {!visible.length ? <EmptyState icon={Code2} title={problems.length ? "No problems match" : "Your practice log is ready"} description={problems.length ? "Try another search or difficulty filter." : "Log the problems you’ve solved to build a view of your practice."} action={!problems.length && <Button onClick={() => setEditor(true)}><Plus size={16} /> Log your first problem</Button>} /> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Problem</th><th>Topic</th><th>Platform</th><th>Difficulty</th><th>Date solved</th><th aria-label="Actions" /></tr></thead><tbody>{visible.map((problem) => <tr key={problem._id}><td><strong>{problem.name}</strong>{problem.referenceUrl && <a className="problem-link" href={problem.referenceUrl} target="_blank" rel="noreferrer" aria-label={`Open reference for ${problem.name}`}><ExternalLink size={13} /></a>}{problem.notes && <small className="problem-note">{problem.notes}</small>}</td><td>{problem.topic}</td><td>{problem.platform}</td><td><span className={`difficulty-pill ${problem.difficulty.toLowerCase()}`}>{problem.difficulty}</span></td><td>{new Date(problem.dateSolved).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</td><td><button className="icon-button danger-icon" aria-label={`Remove ${problem.name}`} onClick={() => remove(problem)}><Trash2 size={15} /></button></td></tr>)}</tbody></table></div>}
    </Card>
    <div className="dsa-disclaimer"><ArrowUpRight size={15} /> Your practice log is added manually. StudyMate does not sync with coding platforms.</div>
    {editor && <Modal title="Log a solved problem" onClose={() => setEditor(false)} error={error}><form className="stack-form" onSubmit={save}><FormField name="name" label="Problem name" placeholder="e.g. Two Sum" maxLength="140" required /><div className="form-two-col"><FormField name="platform" label="Platform" placeholder="LeetCode, HackerRank…" maxLength="80" required /><FormField name="topic" label="Topic / data structure" placeholder="Arrays, graph…" maxLength="80" required /></div><div className="form-two-col"><FormField name="difficulty" label="Difficulty" as="select" defaultValue="Easy"><option>Easy</option><option>Medium</option><option>Hard</option></FormField><FormField name="dateSolved" label="Date solved" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /></div><FormField name="referenceUrl" label="Reference link (optional)" type="url" placeholder="https://…" maxLength="500" /><FormField name="notes" label="Solution notes (optional)" as="textarea" rows="3" placeholder="What approach did you use?" maxLength="1000" /><div className="form-actions"><Button type="button" variant="secondary" onClick={() => setEditor(false)}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Add to practice log"}</Button></div></form></Modal>}
  </>;
}
