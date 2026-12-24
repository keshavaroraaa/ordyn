import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import { Logo } from "../components/ui";

export default function GoogleCallback() {
  const [error, setError] = useState("");
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    history.replaceState(null, "", "/google/callback");
    async function finish() {
      if (!query.get("code") || !query.get("state"))
        throw new Error("Google authorization was cancelled or expired.");
      if (query.get("state").startsWith("login.")) {
        await api("/identity/complete", "POST", {
          code: query.get("code"),
          state: query.get("state"),
        });
        window.location.replace("/dashboard");
        return;
      }
      const { space, project } = await api("/google/complete", "POST", {
        code: query.get("code"),
        state: query.get("state"),
      });
      localStorage.setItem("space", space);
      const base = "/spaces/" + space;
      try {
        await api(base + "/projects/" + project + "/meeting", "POST");
      } catch (failure) {
        // A response can be lost after the meeting is committed. Never retry creation.
        const rooms = await api(base + "/meetings").catch(() => []);
        if (!rooms.some((room) => room._id === project && room.meeting?.code))
          throw failure;
      }
      location.replace("/projects/" + project + "?meeting=ready");
    }
    finish().catch((e) => setError(e.message));
  }, []);
  return (
    <div className="auth">
      <Logo />
      {error ? (
        <>
          <p role="alert">{error}</p>
          <Link className="button" to="/dashboard">
            Back to dashboard
          </Link>
        </>
      ) : (
        <p role="status">Connecting Google…</p>
      )}
    </div>
  );
}
