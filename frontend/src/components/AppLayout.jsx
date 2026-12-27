import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell, BookOpen, ChartNoAxesCombined, CheckSquare, ChevronDown,
  Command, GraduationCap, LayoutDashboard, LogOut, Menu, Settings2, Sparkles,
  X, Code2, ShieldCheck
} from "lucide-react";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { connectRealtime } from "../lib/realtime.js";

const navigation = [
  { to: "/app", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/app/subjects", label: "Subjects", icon: BookOpen },
  { to: "/app/planner", label: "Study planner", icon: CheckSquare },
  { to: "/app/skills", label: "Skills", icon: Sparkles },
  { to: "/app/dsa", label: "DSA practice", icon: Code2 },
  { to: "/app/progress", label: "Progress", icon: ChartNoAxesCombined }
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
    setNoticeOpen(false);
  }, [location.pathname]);

  async function loadNotifications() {
    try {
      const { notifications: list } = await api("/notifications");
      setNotifications(list);
    } catch {
      setNotifications([]);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, [location.pathname, user?.semester, user?.section]);

  useEffect(() => {
    const socket = connectRealtime();
    socket.on("class:update", loadNotifications);
    return () => { socket.off("class:update", loadNotifications); socket.disconnect(); };
  }, [user?._id, user?.semester, user?.section, user?.college, user?.branch]);

  const visibleNavigation = [
    ...navigation,
    ...(user?.role === "teacher" ? [{ to: "/app/teacher", label: "Teacher Mode", icon: GraduationCap }] : []),
    ...(user?.role === "admin" ? [{ to: "/app/admin", label: "Administration", icon: ShieldCheck }] : [])
  ];

  async function handleLogout() {
    try {
      await logout();
      navigate("/");
    } catch (error) {
      setLogoutError(error.message);
    }
  }

  async function markRead(id) {
    try {
      await api(`/notifications/${id}`, { method: "PATCH", body: JSON.stringify({ read: true }) });
      setNotifications((items) => items.map((item) => item._id === id ? { ...item, read: true } : item));
    } catch (error) {
      setLogoutError(error.message);
    }
  }

  const unreadCount = notifications.filter((item) => !item.read).length;
  return (
    <div className="app-shell">
      {mobileOpen && <button className="sidebar-backdrop" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <NavLink to="/app" className="brand-lockup">
          <span className="brand-mark"><GraduationCap size={21} /></span>
          <span><strong>StudyMate</strong><small>YOUR LEARNING SPACE</small></span>
        </NavLink>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {visibleNavigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon"><Command size={17} /></span>
            <strong>Small steps add up</strong>
            <p>A little progress each day leads to big results.</p>
          </div>
          <NavLink className="nav-link" to="/app/profile"><Settings2 size={18} /><span>Profile settings</span></NavLink>
          <button className="nav-link logout-link" onClick={handleLogout}><LogOut size={18} /><span>Sign out</span></button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label={mobileOpen ? "Close menu" : "Open menu"} onClick={() => setMobileOpen((open) => !open)}>
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{pageTitle(location.pathname)}</strong></div>
          <div className="topbar-actions">
            <div className="notification-wrap">
              <button className="icon-button notification-button" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`} onClick={() => setNoticeOpen((open) => !open)}>
                <Bell size={19} />{unreadCount > 0 && <span className="notification-dot" />}
              </button>
              {noticeOpen && (
                <div className="notification-panel">
                  <div className="notification-heading"><strong>Notifications</strong><span>{unreadCount} new</span></div>
                  {notifications.length === 0 ? <p className="muted small">You’re all caught up.</p> : notifications.slice(0, 7).map((item) => (
                    <button className={`notification-item ${item.read ? "" : "unread"}`} key={item._id} onClick={() => markRead(item._id)}>
                      <span className="notification-bullet" /><span><strong>{item.title}</strong><small>{item.message}</small></span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <NavLink to="/app/profile" className="user-chip">
              <span className="avatar">{user?.name?.slice(0, 1).toUpperCase() || "S"}</span>
              <span className="user-chip-name">{user?.name || "Student"}<small>{user?.branch || "Student"}</small></span>
              <ChevronDown size={15} className="user-chevron" />
            </NavLink>
          </div>
        </header>
        {logoutError && <div className="toast-error" role="alert">{logoutError}<button onClick={() => setLogoutError("")} aria-label="Dismiss error"><X size={15} /></button></div>}
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  );
}

function pageTitle(path) {
  const entry = navigation.find(({ to, end }) => end ? path === to : path.startsWith(to));
  if (entry) return entry.label;
  if (path.endsWith("teacher")) return "Teacher Mode";
  if (path.endsWith("admin")) return "Administration";
  if (path.endsWith("profile")) return "Profile settings";
  return "Workspace";
}
