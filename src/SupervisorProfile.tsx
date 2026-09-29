import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./SupervisorDashboard.module.css";
import { supervisorRequest } from "./lib/supervisorApi";

type Supervisor = {
  id: number; name: string; email: string; department: string;
  research_areas: string; capacity: number; current_load: number;
};

export default function SupervisorProfile({
  accessToken, onBack,
}: { accessToken: string; onBack: () => void }) {
  const [department, setDepartment] = useState("");
  const [researchAreas, setResearchAreas] = useState("");
  const [profile, setProfile] = useState<Supervisor | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!department.trim() && !researchAreas.trim()) {
      setError("Enter a department or research area to update."); return;
    }
    setBusy(true); setError(""); setMessage("");
    try {
      const updated = await supervisorRequest<Supervisor>("/supervisors/me", accessToken, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(department.trim() ? { department: department.trim() } : {}),
          ...(researchAreas.trim() ? { research_areas: researchAreas.trim() } : {}),
        }),
      });
      setProfile(updated);
      setDepartment(""); setResearchAreas("");
      setMessage("Profile updated.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update profile.");
    } finally { setBusy(false); }
  }

  return (
    <>
      <div className={styles.heading}>
        <div><p className={styles.eyebrow}>SUPERVISOR PORTAL</p><h1>Profile & settings</h1>
          <p>Update your department or research areas.</p></div>
        <button type="button" className={styles.secondaryButton} onClick={onBack}>
          ← Back to dashboard</button>
      </div>
      <section className={styles.panel}>
        <div className={styles.panelHeader}><h2>Academic profile</h2></div>
        <p>Enter only the fields you want to change.</p>
        {profile && <div className={styles.groupInfo}>
          <div><span>Department</span><strong>{profile.department}</strong></div>
          <div><span>Research areas</span><strong>{profile.research_areas}</strong></div>
        </div>}
        {error && <p className={styles.reviewError} role="alert">{error}</p>}
        {message && <p className={styles.reviewSuccess} role="status">{message}</p>}
        <form className={styles.reviewForm} onSubmit={(event) => void save(event)}>
          <div className={styles.reviewField}>
            <label htmlFor="supervisor-department">New department</label>
            <input id="supervisor-department" value={department} disabled={busy}
              onChange={(event) => setDepartment(event.target.value)} placeholder="e.g. CSE" />
          </div>
          <div className={styles.reviewField}>
            <label htmlFor="supervisor-areas">New research areas</label>
            <input id="supervisor-areas" value={researchAreas} disabled={busy}
              onChange={(event) => setResearchAreas(event.target.value)}
              placeholder="e.g. Data Science, Computer Vision" />
          </div>
          <button type="submit" className={styles.primaryButton} disabled={busy}>
            {busy ? "Saving…" : "Save profile"}</button>
        </form>
      </section>
    </>
  );
}
