import { useEffect, useState } from "react";
import { KeyRound, Save, ShieldCheck, UserRound } from "lucide-react";
import { Button, Card, ErrorMessage, FormField, LoadingState, PageHeading } from "../components/Ui.jsx";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [teacherBusy, setTeacherBusy] = useState(false);
  const [teacherError, setTeacherError] = useState("");

  useEffect(() => {
    if (user) setForm({ name: user.name || "", email: user.email || "", branch: user.branch || "", college: user.college || "", semester: user.semester || 1, section: user.section || "" });
  }, [user]);
  if (!form) return <LoadingState />;

  async function saveProfile(event) {
    event.preventDefault(); setMessage(""); setError(""); setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      await api("/users/me", { method: "PATCH", body: JSON.stringify({ name: data.get("name"), branch: data.get("branch"), college: data.get("college"), semester: Number(data.get("semester")), section: data.get("section") }) });
      await refreshUser(); setMessage("Your profile has been updated.");
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }

  async function changePassword(event) {
    event.preventDefault(); setPasswordMessage(""); setPasswordError("");
    const data = new FormData(event.currentTarget);
    if (data.get("newPassword") !== data.get("confirmPassword")) { setPasswordError("New passwords do not match."); return; }
    setBusy(true);
    try {
      await api("/users/me/password", { method: "PATCH", body: JSON.stringify({ currentPassword: data.get("currentPassword"), newPassword: data.get("newPassword") }) });
      event.currentTarget.reset(); setPasswordMessage("Your password has been changed.");
    } catch (requestError) { setPasswordError(requestError.message); }
    finally { setBusy(false); }
  }

  async function requestTeacherMode() {
    setTeacherBusy(true);
    setTeacherError("");
    try {
      await api("/auth/teacher-request", { method: "POST", body: JSON.stringify({}) });
      await refreshUser();
    } catch (requestError) {
      setTeacherError(requestError.message);
    } finally {
      setTeacherBusy(false);
    }
  }

  return <>
    <PageHeading eyebrow="YOUR ACCOUNT" title="Profile settings" description="Keep your study space details up to date and secure." />
    <div className="profile-layout"><div className="profile-main"><Card className="profile-card"><div className="profile-section-heading"><span className="profile-heading-icon"><UserRound size={18} /></span><div><h2>Personal details</h2><p>These details help personalize your workspace.</p></div></div>
      <form className="stack-form" onSubmit={saveProfile}><div className="profile-avatar-row"><span className="profile-large-avatar">{form.name.slice(0, 1).toUpperCase()}</span><div><strong>{form.name}</strong><small>{form.email}</small></div></div>
        <FormField name="name" label="Full name" defaultValue={form.name} minLength="2" maxLength="80" required /><FormField name="email" label="Email address" type="email" value={form.email} disabled /><div className="form-two-col"><FormField name="branch" label="Branch" defaultValue={form.branch} maxLength="80" /><FormField name="semester" label="Current semester" as="select" defaultValue={form.semester}>{Array.from({ length: 8 }, (_, index) => <option key={index} value={index + 1}>Semester {index + 1}</option>)}</FormField></div><div className="form-two-col"><FormField name="college" label="College" placeholder="Your college or university" defaultValue={form.college} maxLength="120" /><FormField name="section" label="Section (optional)" placeholder="e.g. A" defaultValue={form.section} maxLength="40" /></div>
        {message && <div className="form-message success" role="status">{message}</div>}<ErrorMessage>{error}</ErrorMessage><div className="form-actions"><Button type="submit" disabled={busy}><Save size={15} />{busy ? "Saving…" : "Save profile"}</Button></div>
      </form></Card>
      <Card className="profile-card"><div className="profile-section-heading"><span className="profile-heading-icon warm"><KeyRound size={18} /></span><div><h2>Change password</h2><p>Use a unique password with at least 8 characters.</p></div></div><form className="stack-form" onSubmit={changePassword}><FormField name="currentPassword" label="Current password" type="password" autoComplete="current-password" minLength="8" required /><FormField name="newPassword" label="New password" type="password" autoComplete="new-password" minLength="8" required /><FormField name="confirmPassword" label="Confirm new password" type="password" autoComplete="new-password" minLength="8" required />{passwordMessage && <div className="form-message success" role="status">{passwordMessage}</div>}<ErrorMessage>{passwordError}</ErrorMessage><div className="form-actions"><Button type="submit" variant="secondary" disabled={busy}>{busy ? "Updating…" : "Update password"}</Button></div></form></Card></div>
      <Card className="privacy-card"><span className="privacy-icon"><KeyRound size={19} /></span><h3>Your data, kept private</h3><p>Your StudyMate records are associated with your account and are only available when you’re signed in.</p><span className="privacy-status">ACCOUNT ACTIVE</span></Card>
    </div>
    <Card className="teacher-access-card"><span className="profile-heading-icon"><ShieldCheck size={18} /></span><div><h2>Teacher Mode</h2><p>{user.role === "admin" ? "You have administrator access." : user.role === "teacher" ? "Your Teacher Mode account is approved." : user.teacherStatus === "pending" ? "Your request is waiting for administrator approval." : "Teacher accounts require administrator approval before they can manage shared classes."}</p>{user.teacherStatus === "rejected" && <small>Your previous request was declined; you may submit a new request.</small>}</div>{user.role === "student" && user.teacherStatus !== "pending" && <Button variant="secondary" onClick={requestTeacherMode} disabled={teacherBusy}>{teacherBusy ? "Submitting…" : "Request Teacher Mode"}</Button>}{user.teacherStatus === "pending" && <span className="soft-chip">Approval pending</span>}{teacherError && <ErrorMessage>{teacherError}</ErrorMessage>}</Card>
  </>;
}
