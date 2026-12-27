import { ArrowDown, ArrowRight, BookOpen, CalendarDays, CheckCircle2, GraduationCap, LineChart, Sparkles, Target } from "lucide-react";
import { Link } from "react-router-dom";

const features = [
  { icon: BookOpen, title: "Keep your syllabus moving", text: "Break subjects into units and topics, then see what’s done at a glance." },
  { icon: CheckCircle2, title: "Make time for what matters", text: "Plan focused study sessions and keep deadlines in view." },
  { icon: Target, title: "Grow career-ready skills", text: "Track learning goals and build a steady DSA practice habit." },
  { icon: LineChart, title: "See your progress clearly", text: "Turn everyday effort into helpful, personal progress insights." }
];

export default function Landing() {
  return (
    <div className="marketing">
      <header className="marketing-nav">
        <Link to="/" className="brand-lockup marketing-brand"><span className="brand-mark"><GraduationCap size={21} /></span><span><strong>StudyMate</strong><small>YOUR LEARNING SPACE</small></span></Link>
        <nav><a href="#features">Features</a><a href="#how-it-works">How it works</a><Link to="/login" className="nav-login">Log in</Link><Link to="/register" className="button button-primary">Get started <ArrowRight size={16} /></Link></nav>
      </header>
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <span className="hero-pill"><Sparkles size={14} /> A calmer way to study</span>
            <h1>Make room for<br /><em>your next big idea.</em></h1>
            <p className="hero-description">One thoughtful space for your classes, study plans, syllabus, and the skills you’re building for what comes next.</p>
            <div className="hero-actions"><Link to="/register" className="button button-primary button-large">Start organizing your studies <ArrowRight size={17} /></Link><a href="#features" className="text-link">Explore StudyMate <ArrowDown size={15} /></a></div>
            <div className="hero-social-proof"><div className="avatar-stack"><span>R</span><span>A</span><span>M</span></div><p><strong>A workspace that grows with you</strong><br />Made for the rhythm of student life.</p></div>
          </div>
          <div className="hero-art" aria-label="Study planner preview">
            <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
            <div className="preview-card preview-main">
              <div className="preview-top"><span className="preview-label">YOUR WEEK, IN FOCUS</span><span className="preview-dots">•••</span></div>
              <div className="preview-greeting">A little progress,<br /><strong>every day.</strong></div>
              <div className="preview-chart"><span style={{ height: "36%" }} /><span style={{ height: "58%" }} /><span style={{ height: "42%" }} /><span style={{ height: "76%" }} /><span style={{ height: "54%" }} /><span style={{ height: "88%" }} /><span style={{ height: "62%" }} /></div>
              <div className="preview-days"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div>
              <div className="preview-syllabus"><div><span>Data Structures</span><strong>68%</strong></div><div className="mini-progress"><i /></div><small>4 of 6 units completed</small></div>
            </div>
            <div className="preview-float float-task"><span><CheckCircle2 size={18} /></span><div><strong>Study session</strong><small>One task checked off</small></div><b>✓</b></div>
            <div className="preview-float float-class"><span><CalendarDays size={18} /></span><div><strong>Next up</strong><small>Database Systems · 10:30</small></div></div>
            <div className="hero-caption">Your learning, all in one place <span>✦</span></div>
          </div>
          <div className="hero-bottom-note"><span>01 — YOUR LEARNING SPACE</span><span>Scroll to discover <ArrowDown size={14} /></span></div>
        </section>
        <section className="feature-section" id="features">
          <div className="section-intro"><span className="eyebrow">A LITTLE MORE CLARITY</span><h2>All the moving pieces,<br /><em>working together.</em></h2><p>Less time juggling tabs. More time learning at your own pace.</p></div>
          <div className="feature-grid">{features.map(({ icon: Icon, title, text }, index) => <article className="feature-card" key={title}><span className={`feature-icon feature-icon-${index}`}><Icon size={21} /></span><span className="feature-number">0{index + 1}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
        </section>
        <section className="how-section" id="how-it-works"><span className="eyebrow">A SIMPLE START</span><h2>Find your own <em>study rhythm.</em></h2><div className="steps"><article><span>01</span><h3>Set up your space</h3><p>Add your semester, subjects, and the goals you want to focus on.</p></article><article><span>02</span><h3>Make a plan that fits</h3><p>Break big goals into focused study sessions and doable tasks.</p></article><article><span>03</span><h3>Notice how far you’ve come</h3><p>Check in on your syllabus, skills, and practice as you go.</p></article></div></section>
        <section className="closing-cta"><div><span className="eyebrow">YOUR NEXT STEP STARTS HERE</span><h2>Make today a little<br /><em>more intentional.</em></h2></div><Link to="/register" className="button button-light button-large">Create your free space <ArrowRight size={17} /></Link></section>
      </main>
      <footer className="marketing-footer"><Link to="/" className="brand-lockup marketing-brand"><span className="brand-mark"><GraduationCap size={20} /></span><span><strong>StudyMate</strong><small>YOUR LEARNING SPACE</small></span></Link><p>Made for curious minds and busy semesters.</p><div><a href="#features">Features</a><a href="#how-it-works">How it works</a><Link to="/login">Log in</Link><Link to="/register">Get started</Link></div><small>© {new Date().getFullYear()} StudyMate</small></footer>
    </div>
  );
}
