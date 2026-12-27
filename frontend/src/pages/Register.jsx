import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Auth from "./Auth.jsx";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Register() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { refreshUser } = useAuth();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const password = form.get("password");
    if (password !== form.get("confirmPassword")) {
      setError("Passwords do not match.");
      setBusy(false);
      return;
    }
    try {
      await api("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          password,
          branch: form.get("branch"),
          college: form.get("college"),
          semester: Number(form.get("semester")),
          section: form.get("section")
        })
      });
      await refreshUser();
      navigate("/app", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }
  return <Auth mode="register" onSubmit={submit} error={error} busy={busy} />;
}
