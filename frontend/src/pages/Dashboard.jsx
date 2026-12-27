import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Check, CheckCircle2, Clock3, Code2, Flame, Plus, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, EmptyState, LoadingState, PageHeading, ProgressBar } from "../components/Ui.jsx";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const now = new Date();
      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString();
      const result = await api(`/progress/dashboard?dayStart=${encodeURIComponent(dayStart)}&dayEnd=${encodeURIComponent(dayEnd)}`);
      setData(result);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function completeTask(task) {
    try {
      await api(`/tasks/${task._id}`, { method: "PATCH", body: JSON.stringify({ status: task.status === "completed" ? "pending" : "completed" }) });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (!data && !error) return <LoadingState />;
  const metrics = data?.metrics || {};
  const tasks = data?.todayTasks || [];
  return (
    <>
      <PageHeading eyebrow={new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })} title={`Good ${greeting()}, ${user?.name?.split(" ")[0] || "there"}`} description="A fresh day to make a little progress." action={<Link className="button button-secondary" to="/app/planner"><Plus size={16} /> Plan a task</Link>} />
      {error && <div className="form-message error" role="alert">{error}<button className="text-button" onClick={load}>Try again</button></div>}
      <div className="welcome-strip"><span className="welcome-icon"><Sparkles size={20} /></span><div><strong>{user?.branch || "Your learning space"}{user?.semester ? ` · Semester ${user.semester}` : ""}</strong><p>{user?.college || "Keep your plans close and your progress visible."}</p></div><Link to="/app/profile">Your profile <ArrowRight size={14} /></Link></div>
      <div className="stats-grid">
        <Stat icon={BookOpen} label="Syllabus progress" value={`${metrics.syllabusProgress || 0}%`} note={`${metrics.completedUnits || 0} of ${metrics.totalUnits || 0} units complete`} tone="blue" progress={metrics.syllabusProgress} />
        <Stat icon={CheckCircle2} label="Tasks completed" value={`${metrics.completedTasks || 0}/${metrics.totalTasks || 0}`} note="All your study tasks" tone="green" progress={metrics.taskProgress} />
        <Stat icon={Code2} label="DSA problems" value={metrics.dsaSolved || 0} note="Problems you’ve logged" tone="violet" />
        <Stat icon={Sparkles} label="Skills in progress" value={metrics.skillsInProgress || 0} note="Skills you’re working on" tone="amber" />
      </div>
      <div className="dashboard-grid">
        <Card className="activity-card">
          <div className="card-heading"><div><p className="eyebrow">YOUR CONSISTENCY</p><h2>Study activity</h2></div><span className="soft-chip"><Flame size={14} /> This week</span></div>
          {data?.activity?.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height={215}><AreaChart data={data.activity} margin={{ top: 10, right: 4, left: -20, bottom: 0 }}><defs><linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6381e8" stopOpacity={0.24} /><stop offset="95%" stopColor="#6381e8" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#eef0f5" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#9299a8", fontSize: 11 }} dy={10} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#9299a8", fontSize: 11 }} allowDecimals={false} /><Tooltip contentStyle={{ border: "1px solid #eceef3", borderRadius: 10, boxShadow: "0 6px 20px #1e273514" }} /><Area type="monotone" dataKey="count" name="Tasks completed" stroke="#7186e8" strokeWidth={2.5} fill="url(#activityFill)" /></AreaChart></ResponsiveContainer></div> : <EmptyState icon={Clock3} title="Your week starts here" description="Complete a task and your study activity will show up here." /> }
        </Card>
        <Card className="today-card">
          <div className="card-heading"><div><p className="eyebrow">MAKE IT COUNT</p><h2>Today’s tasks</h2></div><Link className="subtle-link" to="/app/planner">See all <ArrowRight size={14} /></Link></div>
          {tasks.length ? <div className="today-task-list">{tasks.slice(0, 5).map((task) => <button key={task._id} className={`today-task ${task.status === "completed" ? "task-done" : ""}`} onClick={() => completeTask(task)}><span className="task-check">{task.status === "completed" && <Check size={14} />}</span><span className="today-task-title">{task.title}<small>{task.subject?.name || "Personal study"}{task.dueDate ? ` · ${new Date(task.dueDate).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : ""}</small></span><span className={`priority-mark priority-${task.priority || "medium"}`} /></button>)}</div> : <EmptyState icon={CheckCircle2} title="Nothing planned yet" description="Add one small study goal for today." action={<Link className="text-link" to="/app/planner">Create a task <ArrowRight size={14} /></Link>} />}
          {tasks.length > 0 && <div className="task-today-footer"><span>{tasks.filter((task) => task.status === "completed").length} of {tasks.length} done</span><ProgressBar value={tasks.length ? tasks.filter((task) => task.status === "completed").length / tasks.length * 100 : 0} tone="green" /></div>}
        </Card>
        <Card className="subjects-card">
          <div className="card-heading"><div><p className="eyebrow">KEEP YOUR MOMENTUM</p><h2>Subject progress</h2></div><Link className="subtle-link" to="/app/subjects">All subjects <ArrowRight size={14} /></Link></div>
          {data?.subjects?.length ? <div className="subject-progress-list">{data.subjects.slice(0, 4).map((subject) => <div className="subject-progress-item" key={subject._id}><div className="subject-progress-label"><span className="subject-dot" /><strong>{subject.name}</strong><span>{subject.progress}%</span></div><ProgressBar value={subject.progress} /><small>{subject.completedUnits} of {subject.totalUnits} units</small></div>)}</div> : <EmptyState icon={BookOpen} title="Add your first subject" description="Organize a syllabus and see your progress take shape." action={<Link className="text-link" to="/app/subjects">Add a subject <ArrowRight size={14} /></Link>} />}
        </Card>
        <Card className="weekly-focus-card"><div><p className="eyebrow">WEEKLY FOCUS</p><h2>Keep your momentum</h2></div><strong>{metrics.weeklyTasksCompleted || 0} tasks checked off</strong><span className="focus-check"><Check size={15} /></span></Card>
      </div>
    </>
  );
}

function Stat({ icon: Icon, label, value, note, tone, progress }) {
  return <Card className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={18} /></div><div className="stat-label">{label}</div><strong className="stat-value">{value}</strong><p>{note}</p>{progress !== undefined && <ProgressBar value={progress} tone={tone} />}</Card>;
}

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
}

