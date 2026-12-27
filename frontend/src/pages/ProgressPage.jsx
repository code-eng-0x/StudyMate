import { useEffect, useState } from "react";
import { BookOpen, CheckCircle2, Code2, Sparkles } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, EmptyState, ErrorMessage, LoadingState, PageHeading, ProgressBar } from "../components/Ui.jsx";
import { api } from "../lib/api.js";

const colors = ["#7186e8", "#8d7ce2", "#62b5a2", "#e7ae65", "#e57d7d", "#61a7ce"];

export default function ProgressPage() {
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => { api("/progress/analytics").then(setAnalytics).catch((requestError) => setError(requestError.message)).finally(() => setLoading(false)); }, []);

  if (loading) return <LoadingState />;
  const syllabus = analytics?.syllabus || [];
  const weekly = analytics?.weeklyActivity || [];
  const skills = analytics?.skills || [];
  const dsa = analytics?.dsa || [];
  const overall = analytics?.overall || {};
  return <>
    <PageHeading eyebrow="NOTICE YOUR MOMENTUM" title="Your progress" description="A clear snapshot of the time and effort you’re putting into your goals." />
    {error && <ErrorMessage>{error}</ErrorMessage>}
    <div className="analytics-summary">
      <Summary icon={BookOpen} label="Syllabus covered" value={`${overall.syllabusProgress || 0}%`} detail={`${overall.completedUnits || 0} / ${overall.totalUnits || 0} units`} />
      <Summary icon={CheckCircle2} label="Tasks completed" value={overall.completedTasks || 0} detail={`${overall.totalTasks || 0} tasks in your planner`} />
      <Summary icon={Code2} label="Problems solved" value={overall.dsaSolved || 0} detail={`${overall.topicsPracticed || 0} topics explored`} />
      <Summary icon={Sparkles} label="Skills tracked" value={overall.skillsCount || 0} detail={`${overall.skillsAverage || 0}% average progress`} />
    </div>
    <div className="analytics-grid">
      <Card className="analytics-wide"><div className="card-heading"><div><p className="eyebrow">ONE DAY AT A TIME</p><h2>Weekly study activity</h2></div><span className="soft-chip">Completed tasks</span></div>{weekly.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height={250}><BarChart data={weekly} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}><CartesianGrid vertical={false} stroke="#eef0f5" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#9299a8", fontSize: 11 }} dy={10} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#9299a8", fontSize: 11 }} allowDecimals={false} /><Tooltip cursor={{ fill: "#f6f7fb" }} contentStyle={{ border: "1px solid #eceef3", borderRadius: 10 }} /><Bar dataKey="count" name="Tasks completed" fill="#7186e8" radius={[5, 5, 0, 0]} maxBarSize={34} /></BarChart></ResponsiveContainer></div> : <EmptyState title="Your activity will appear here" description="Complete tasks to start building your weekly view." />}</Card>
      <Card><div className="card-heading"><div><p className="eyebrow">COURSEWORK</p><h2>Subject progress</h2></div></div>{syllabus.length ? <div className="analytics-subject-list">{syllabus.map((subject, index) => <div key={subject._id}><div className="analytics-subject-label"><span style={{ background: colors[index % colors.length] }} /><strong>{subject.name}</strong><b>{subject.progress}%</b></div><ProgressBar value={subject.progress} /><small>{subject.completedUnits} of {subject.totalUnits} units</small></div>)}</div> : <EmptyState icon={BookOpen} title="No subjects yet" description="Add a subject and units to see syllabus progress." />}</Card>
      <Card><div className="card-heading"><div><p className="eyebrow">LEARNING PATHS</p><h2>Skill progress</h2></div></div>{skills.length ? <div className="skill-chart"><ResponsiveContainer width="100%" height={220}><PieChart><Pie data={skills} dataKey="progress" nameKey="name" innerRadius={56} outerRadius={82} paddingAngle={3}>{skills.map((item, index) => <Cell key={item._id} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={(value, name) => [`${value}%`, name]} /></PieChart></ResponsiveContainer><div className="skill-chart-legend">{skills.slice(0, 5).map((skill, index) => <div key={skill._id}><span style={{ background: colors[index % colors.length] }} />{skill.name}<strong>{skill.progress}%</strong></div>)}</div></div> : <EmptyState icon={Sparkles} title="No skills to chart yet" description="Add a skill to follow your progress." />}</Card>
      <Card><div className="card-heading"><div><p className="eyebrow">PROBLEM SOLVING</p><h2>DSA by topic</h2></div></div>{dsa.length ? <div className="dsa-topic-list">{dsa.map((topic, index) => <div key={topic.topic}><span className="topic-color" style={{ background: colors[index % colors.length] }} /><span>{topic.topic}</span><strong>{topic.count}</strong></div>)}</div> : <EmptyState icon={Code2} title="No practice logged yet" description="Log a solved problem to see your topics here." />}</Card>
      <Card className="analytics-syllabus"><div className="card-heading"><div><p className="eyebrow">SYLLABUS SNAPSHOT</p><h2>Units completed</h2></div></div><div className="big-progress"><strong>{overall.syllabusProgress || 0}<small>%</small></strong><div><span>{overall.completedUnits || 0} units complete</span><ProgressBar value={overall.syllabusProgress} tone="violet" /><small>Across {overall.subjectsCount || 0} subjects</small></div></div></Card>
    </div>
  </>;
}

function Summary({ icon: Icon, label, value, detail }) {
  return <Card className="analytics-stat"><span className="analytics-icon"><Icon size={18} /></span><small>{label}</small><strong>{value}</strong><span>{detail}</span></Card>;
}
