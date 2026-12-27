import { LoaderCircle, Plus, Search, X } from "lucide-react";

export function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{description && <p className="page-description">{description}</p>}</div>
      {action}
    </div>
  );
}

export function Button({ children, variant = "primary", className = "", ...props }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>;
}

export function IconButton({ label, children, ...props }) {
  return <button className="icon-button" aria-label={label} title={label} {...props}>{children}</button>;
}

export function Card({ children, className = "" }) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function EmptyState({ icon: Icon = Search, title, description, action }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={22} /></span><strong>{title}</strong><p>{description}</p>{action}</div>;
}

export function LoadingState({ label = "Loading your workspace…" }) {
  return <div className="loading-state"><LoaderCircle className="spin" size={20} />{label}</div>;
}

export function ErrorMessage({ children }) {
  return children ? <div className="form-message error" role="alert">{children}</div> : null;
}

export function ProgressBar({ value = 0, tone = "" }) {
  const percentage = Math.max(0, Math.min(100, Number(value) || 0));
  return <div className={`progress-track ${tone}`} role="progressbar" aria-valuenow={percentage} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${percentage}%` }} /></div>;
}

export function FormField({ label, name, className = "", as = "input", children, ...props }) {
  return <label className={`form-field ${className}`} htmlFor={name}><span>{label}</span>{as === "textarea" ? <textarea id={name} name={name} {...props} /> : as === "select" ? <select id={name} name={name} {...props}>{children}</select> : <input id={name} name={name} {...props} />}</label>;
}

export function AddButton({ children = "Add new", ...props }) {
  return <Button {...props}><Plus size={16} />{children}</Button>;
}

export function Modal({ title, onClose, children, error }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><h2 id="modal-title">{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={18} /></button></div><ErrorMessage>{error}</ErrorMessage>{children}</section></div>;
}
