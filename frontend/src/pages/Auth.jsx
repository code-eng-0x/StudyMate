import { ArrowLeft, ArrowRight, BookOpenCheck, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";
import { ErrorMessage } from "../components/Ui.jsx";

export default function Auth({ mode, onSubmit, error, busy }) {
  const isRegister = mode === "register";
  return (
    <main className="auth-layout">
      <section className="auth-story">
        <Link to="/" className="brand-lockup marketing-brand"><span className="brand-mark"><GraduationCap size={21} /></span><span><strong>StudyMate</strong><small>YOUR LEARNING SPACE</small></span></Link>
        <div className="auth-story-copy"><span className="hero-pill"><BookOpenCheck size={14} /> A space for your next chapter</span><h1>{isRegister ? "Start with a little" : "Welcome back to"}<br /><em>{isRegister ? "more clarity." : "your space."}</em></h1><p>Keep your goals close, your plans flexible, and your progress in view.</p></div>
        <div className="auth-story-note"><span>✦</span> Every small step counts.</div>
      </section>
      <section className="auth-panel">
        <Link to="/" className="auth-back"><ArrowLeft size={15} /> Back to home</Link>
        <div className="auth-card">
          <div className="auth-switch"><Link to="/login" className={!isRegister ? "selected" : ""}>Log in</Link><Link to="/register" className={isRegister ? "selected" : ""}>Create account</Link></div>
          <p className="eyebrow">{isRegister ? "A GOOD PLACE TO BEGIN" : "PICK UP WHERE YOU LEFT OFF"}</p>
          <h2>{isRegister ? "Create your account" : "Welcome back"}</h2>
          <p className="auth-subtitle">{isRegister ? "Set up your personal study workspace." : "Log in to continue your study journey."}</p>
          <form onSubmit={onSubmit} className="auth-form">
            {isRegister && <>
              <label className="form-field"><span>Full name</span><input name="name" autoComplete="name" placeholder="e.g. Aanya Sharma" minLength="2" maxLength="80" required /></label>
              <div className="form-two-col">
                <label className="form-field"><span>Branch</span><select name="branch" defaultValue=""><option value="" disabled>Select branch</option><option>Computer Science & Engineering</option><option>Information Technology</option><option>Electronics & Communication</option><option>Mechanical Engineering</option><option>Electrical Engineering</option><option>Other</option></select></label>
                <label className="form-field"><span>Semester</span><select name="semester" defaultValue="1">{Array.from({ length: 8 }, (_, index) => <option value={index + 1} key={index}>Semester {index + 1}</option>)}</select></label>
              </div>
              <label className="form-field"><span>Section <small>Optional</small></span><input name="section" placeholder="e.g. A" maxLength="40" /></label>
              <label className="form-field"><span>College <small>Optional</small></span><input name="college" autoComplete="organization" placeholder="Your college or university" maxLength="120" /></label>
            </>}
            <label className="form-field"><span>Email address</span><input name="email" type="email" autoComplete="email" placeholder="you@college.edu" maxLength="254" required /></label>
            <label className="form-field"><span>Password</span><input name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} placeholder={isRegister ? "At least 8 characters" : "Enter your password"} minLength={isRegister ? 8 : undefined} required /></label>
            {isRegister && <label className="form-field"><span>Confirm password</span><input name="confirmPassword" type="password" autoComplete="new-password" placeholder="Enter your password again" minLength="8" required /></label>}
            <ErrorMessage>{error}</ErrorMessage>
            <button type="submit" className="button button-primary auth-submit" disabled={busy}>{busy ? "Please wait…" : isRegister ? "Create my account" : "Log in"}<ArrowRight size={16} /></button>
          </form>
          <p className="auth-legal">{isRegister ? "By creating an account, you agree to use StudyMate responsibly." : "Your study space is private and just for you."}</p>
        </div>
        <div className="auth-footnote">StudyMate <span>·</span> Built for your learning journey</div>
      </section>
    </main>
  );
}
