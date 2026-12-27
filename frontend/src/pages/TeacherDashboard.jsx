import { useEffect, useState } from "react";
import { BellRing, CalendarDays, Clock3, MapPin } from "lucide-react";
import { Button, Card, EmptyState, ErrorMessage, FormField, LoadingState, PageHeading } from "../components/Ui.jsx";
import { api } from "../lib/api.js";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function TeacherDashboard() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    try {
      const { classes: assigned } = await api("/teacher/classes");
      setClasses(assigned);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);
  if (loading) return <LoadingState />;

  return <>
    <PageHeading eyebrow="TEACHER MODE" title="Your scheduled classes" description="Publish cancellation, delay, reschedule, or room updates to the relevant student cohort." />
    {error && <ErrorMessage>{error}</ErrorMessage>}
    {message && <div className="form-message success" role="status">{message}</div>}
    {classes.length ? <div className="teacher-class-list">{[...classes].sort((a, b) => days.indexOf(effectiveDay(a)) - days.indexOf(effectiveDay(b)) || effectiveStart(a).localeCompare(effectiveStart(b))).map((entry) => <Card className="teacher-class-card" key={entry._id}>
      <div className="teacher-class-heading"><span className="teacher-class-icon"><CalendarDays size={18} /></span><div><p className="eyebrow">{entry.college} · {entry.branch} · Semester {entry.semester}{entry.section ? ` · Section ${entry.section}` : ""}</p><h2>{entry.subject}</h2></div><span className={`class-status status-${entry.status}`}>{classStatus(entry.status)}</span></div>
      <div className="teacher-class-meta"><span><Clock3 size={14} />{effectiveDay(entry)} · {effectiveStart(entry)}–{effectiveEnd(entry)}</span><span><MapPin size={14} />{entry.room || "Room not set"}</span><span>{entry.facultyName}</span></div>
      {entry.status === "cancelled" && <p className="muted small">This class is currently cancelled.</p>}
      {entry.status === "delayed" && <p className="muted small">Current revised start time: {entry.revisedStartTime}.</p>}
      {entry.status === "rescheduled" && <p className="muted small">Rescheduled to {effectiveDay(entry)} · {effectiveStart(entry)}–{effectiveEnd(entry)}.</p>}
      <UpdateForm entry={entry} onUpdated={async (status) => { setMessage(`${entry.subject} update sent to the relevant students.`); await load(); }} onError={setError} />
    </Card>)}</div> : <EmptyState icon={CalendarDays} title="No classes assigned yet" description="An administrator must add a shared class and assign it to your account before you can publish updates." />}
  </>;
}

function UpdateForm({ entry, onUpdated, onError }) {
  const [status, setStatus] = useState("cancelled");
  const [busy, setBusy] = useState(false);
  const fieldPrefix = `update-${entry._id}`;

  async function submit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = {
      status,
      revisedStartTime: form.get(`${fieldPrefix}-revisedStartTime`) || undefined,
      revisedDay: form.get(`${fieldPrefix}-revisedDay`) || undefined,
      revisedEndTime: form.get(`${fieldPrefix}-revisedEndTime`) || undefined,
      delayMinutes: form.get(`${fieldPrefix}-delayMinutes`) ? Number(form.get(`${fieldPrefix}-delayMinutes`)) : undefined,
      room: form.get(`${fieldPrefix}-room`) || undefined,
      reason: form.get(`${fieldPrefix}-reason`)
    };
    setBusy(true);
    onError("");
    try {
      await api(`/teacher/classes/${entry._id}/update`, { method: "PATCH", body: JSON.stringify(payload) });
      formElement.reset();
      setStatus("cancelled");
      await onUpdated(status);
    } catch (requestError) {
      onError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return <form className="teacher-update-form" onSubmit={submit}>
    <FormField name={`${fieldPrefix}-status`} label="Class update" as="select" value={status} onChange={(event) => setStatus(event.target.value)}>
      <option value="cancelled">Class cancelled</option><option value="delayed">Class delayed</option><option value="room_changed">Room changed</option><option value="scheduled">Restore as scheduled</option>
      <option value="rescheduled">Reschedule class</option>
    </FormField>
    {status === "delayed" && <><FormField name={`${fieldPrefix}-revisedStartTime`} label="Revised start time (or)" type="time" /><FormField name={`${fieldPrefix}-delayMinutes`} label="Delay duration in minutes" type="number" min="1" max="480" /></>}
    {status === "rescheduled" && <><FormField name={`${fieldPrefix}-revisedDay`} label="New day" as="select" defaultValue={entry.revisedDay || entry.day}>{days.map((day) => <option key={day}>{day}</option>)}</FormField><FormField name={`${fieldPrefix}-revisedStartTime`} label="New start time" type="time" defaultValue={entry.revisedStartTime || entry.startTime} required /><FormField name={`${fieldPrefix}-revisedEndTime`} label="New end time" type="time" defaultValue={entry.revisedEndTime || entry.endTime} required /></>}
    {status === "room_changed" && <FormField name={`${fieldPrefix}-room`} label="New classroom" placeholder="e.g. Block B · Room 204" maxLength="100" required />}
    <FormField name={`${fieldPrefix}-reason`} label="Message or reason (optional)" placeholder="Add a short note for students" maxLength="300" />
    <Button type="submit" disabled={busy}><BellRing size={15} />{busy ? "Publishing…" : "Publish update"}</Button>
  </form>;
}

function classStatus(status) {
  return ({ scheduled: "Scheduled", cancelled: "Cancelled", delayed: "Delayed", rescheduled: "Rescheduled", room_changed: "Room changed" })[status] || "Scheduled";
}

function effectiveDay(entry) { return entry.revisedDay || entry.day; }
function effectiveStart(entry) { return entry.revisedStartTime || entry.startTime; }
function effectiveEnd(entry) { return entry.revisedEndTime || entry.endTime; }
