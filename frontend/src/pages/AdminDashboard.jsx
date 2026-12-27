import { useEffect, useState } from "react";
import { CalendarPlus, Check, ShieldCheck, Trash2, UserRoundCheck, X } from "lucide-react";
import { Button, Card, EmptyState, ErrorMessage, FormField, LoadingState, PageHeading } from "../components/Ui.jsx";
import { api } from "../lib/api.js";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function AdminDashboard() {
  const [pending, setPending] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    try {
      const [teacherData, classData] = await Promise.all([api("/admin/teachers"), api("/admin/classes")]);
      setPending(teacherData.pending);
      setTeachers(teacherData.approved);
      setClasses(classData.classes);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);
  if (loading) return <LoadingState />;

  async function decide(id, approved) {
    setBusy(true);
    setError("");
    try {
      await api(`/admin/teachers/${id}/approval`, { method: "PATCH", body: JSON.stringify({ approved }) });
      setMessage(approved ? "Teacher Mode approved." : "Teacher Mode request declined.");
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function addClass(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(true);
    setError("");
    const form = new FormData(formElement);
    const payload = {
      college: form.get("college"),
      branch: form.get("branch"),
      semester: Number(form.get("semester")),
      section: form.get("section"),
      subject: form.get("subject"),
      facultyName: form.get("facultyName"),
      room: form.get("room"),
      day: form.get("day"),
      startTime: form.get("startTime"),
      endTime: form.get("endTime"),
      teacherId: form.get("teacherId")
    };
    try {
      await api("/admin/classes", { method: "POST", body: JSON.stringify(payload) });
      formElement.reset();
      setMessage("Shared class added and assigned to the selected teacher.");
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeClass(entry) {
    if (!window.confirm(`Remove ${entry.subject} from the official shared schedule?`)) return;
    setBusy(true);
    try {
      await api(`/admin/classes/${entry._id}`, { method: "DELETE" });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <PageHeading eyebrow="ADMINISTRATION" title="Manage teacher access & schedules" description="Approve teacher accounts and publish official shared class schedules." />
    {error && <ErrorMessage>{error}</ErrorMessage>}
    {message && <div className="form-message success" role="status">{message}</div>}
    <Card className="admin-section"><div className="card-heading"><div><p className="eyebrow">ACCESS CONTROL</p><h2>Teacher Mode requests</h2></div><ShieldCheck size={19} className="muted" /></div>
      {pending.length ? <div className="admin-request-list">{pending.map((teacher) => <div className="admin-request" key={teacher._id}><span className="admin-request-icon"><UserRoundCheck size={17} /></span><div><strong>{teacher.name}</strong><small>{teacher.email} · {teacher.college || "College not set"} · {teacher.branch || "Branch not set"} · Semester {teacher.semester}</small></div><div className="admin-request-actions"><Button disabled={busy} onClick={() => decide(teacher._id, true)}><Check size={15} /> Approve</Button><Button variant="secondary" disabled={busy} onClick={() => decide(teacher._id, false)}><X size={15} /> Decline</Button></div></div>)}</div> : <EmptyState icon={ShieldCheck} title="No requests waiting" description="New Teacher Mode applications will appear here for review." />}
    </Card>
    <div className="admin-layout">
      <Card className="admin-section"><div className="card-heading"><div><p className="eyebrow">OFFICIAL SCHEDULE</p><h2>Add a shared class</h2></div><CalendarPlus size={19} className="muted" /></div>
        {teachers.length ? <form className="stack-form" onSubmit={addClass}>
          <FormField name="college" label="College / university" maxLength="120" required />
          <div className="form-two-col"><FormField name="branch" label="Branch" maxLength="80" required /><FormField name="semester" label="Semester" as="select" defaultValue="1">{Array.from({ length: 8 }, (_, index) => <option key={index} value={index + 1}>Semester {index + 1}</option>)}</FormField></div>
          <FormField name="section" label="Section (optional)" placeholder="e.g. A" maxLength="40" />
          <FormField name="subject" label="Subject" maxLength="100" required />
          <div className="form-two-col"><FormField name="facultyName" label="Faculty name" maxLength="100" required /><FormField name="teacherId" label="Assign teacher" as="select" defaultValue="" required><option value="" disabled>Select approved teacher</option>{teachers.map((teacher) => <option key={teacher._id} value={teacher._id}>{teacher.name} · {teacher.email}</option>)}</FormField></div>
          <FormField name="room" label="Classroom" maxLength="100" />
          <FormField name="day" label="Day" as="select" defaultValue="Monday">{days.map((day) => <option key={day}>{day}</option>)}</FormField>
          <div className="form-two-col"><FormField name="startTime" label="Starts" type="time" defaultValue="09:00" required /><FormField name="endTime" label="Ends" type="time" defaultValue="10:00" required /></div>
          <Button type="submit" disabled={busy}><CalendarPlus size={15} />{busy ? "Saving…" : "Publish shared class"}</Button>
        </form> : <EmptyState icon={UserRoundCheck} title="Approve a teacher first" description="Only approved teachers can be assigned to shared classes." />}
      </Card>
      <Card className="admin-section"><div className="card-heading"><div><p className="eyebrow">PUBLISHED CLASSES</p><h2>Shared schedule entries</h2></div><span className="soft-chip">{classes.length} classes</span></div>
        {classes.length ? <div className="admin-class-list">{classes.map((entry) => <div className="admin-class-row" key={entry._id}><div><strong>{entry.subject}</strong><small>{entry.college} · {entry.branch} · Sem {entry.semester}{entry.section ? ` · ${entry.section}` : ""}</small><small>{entry.revisedDay || entry.day} · {entry.revisedStartTime || entry.startTime}–{entry.revisedEndTime || entry.endTime} · {entry.teacherId?.name || "Teacher unassigned"} · {entry.status.replace("_", " ")}</small></div><button className="icon-button danger-icon" aria-label={`Remove ${entry.subject}`} onClick={() => removeClass(entry)} disabled={busy}><Trash2 size={15} /></button></div>)}</div> : <EmptyState icon={CalendarPlus} title="No shared classes yet" description="Create the first official class for a student cohort." />}
      </Card>
    </div>
  </>;
}
