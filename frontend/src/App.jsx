import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout.jsx";
import { LoadingState } from "./components/Ui.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import Landing from "./pages/Landing.jsx";
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const DsaPage = lazy(() => import("./pages/DsaPage.jsx"));
const Login = lazy(() => import("./pages/Login.jsx"));
const Planner = lazy(() => import("./pages/Planner.jsx"));
const Profile = lazy(() => import("./pages/Profile.jsx"));
const ProgressPage = lazy(() => import("./pages/ProgressPage.jsx"));
const Register = lazy(() => import("./pages/Register.jsx"));
const Skills = lazy(() => import("./pages/Skills.jsx"));
const Subjects = lazy(() => import("./pages/Subjects.jsx"));
const TeacherDashboard = lazy(() => import("./pages/TeacherDashboard.jsx"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard.jsx"));

function ProtectedLayout() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState />;
  return user ? <AppLayout /> : <Navigate to="/login" replace />;
}

function AuthPage({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState />;
  return user ? <Navigate to="/app" replace /> : children;
}

function RoleRoute({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState />;
  return user && roles.includes(user.role) ? children : <Navigate to="/app" replace />;
}

function AuthConnectionNotice() {
  const { authError } = useAuth();
  if (!authError) return null;
  return <div className="auth-connection-notice" role="alert"><strong>StudyMate API is unavailable.</strong><span>{authError} Your saved workspace requires a configured backend and MongoDB connection.</span></div>;
}

export default function App() {
  return (
    <>
    <AuthConnectionNotice />
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage><Suspense fallback={<LoadingState />}><Login /></Suspense></AuthPage>} />
      <Route path="/register" element={<AuthPage><Suspense fallback={<LoadingState />}><Register /></Suspense></AuthPage>} />
      <Route path="/app" element={<ProtectedLayout />}>
        <Route index element={<Suspense fallback={<LoadingState />}><Dashboard /></Suspense>} />
        <Route path="subjects" element={<Suspense fallback={<LoadingState />}><Subjects /></Suspense>} />
        <Route path="planner" element={<Suspense fallback={<LoadingState />}><Planner /></Suspense>} />
        <Route path="teacher" element={<RoleRoute roles={["teacher"]}><Suspense fallback={<LoadingState />}><TeacherDashboard /></Suspense></RoleRoute>} />
        <Route path="admin" element={<RoleRoute roles={["admin"]}><Suspense fallback={<LoadingState />}><AdminDashboard /></Suspense></RoleRoute>} />
        <Route path="skills" element={<Suspense fallback={<LoadingState />}><Skills /></Suspense>} />
        <Route path="dsa" element={<Suspense fallback={<LoadingState />}><DsaPage /></Suspense>} />
        <Route path="progress" element={<Suspense fallback={<LoadingState />}><ProgressPage /></Suspense>} />
        <Route path="profile" element={<Suspense fallback={<LoadingState />}><Profile /></Suspense>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}
