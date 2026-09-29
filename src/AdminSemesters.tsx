import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import styles from "./AdminDashboard.module.css";

type Semester = {
  id: number; name: string; start_date: string; end_date: string;
  group_formation_deadline: string; final_submission_deadline: string;
  auto_delete_days: number; is_active: boolean;
};
type Props = { accessToken: string };
type Form = { name: string; start: string; end: string; group: string; final: string; days: string };
const emptyForm = (): Form => ({ name: "", start: "", end: "", group: "", final: "", days: "30" });

function apiUrl(path: string) {
  const base = import.meta.env.VITE_API_BASE_URL;
  if (typeof base !== "string" || !base.trim()) throw new Error("API address is missing. Check VITE_API_BASE_URL.");
  const url = new URL(base);
  url.pathname = `${url.pathname.replace(/\/+$/, "")}${path}`;
  return url.toString();
}

async function request<T>(path: string, token: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: { Accept: "application/json", Authorization: `Bearer ${token}`, ...options.headers },
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data && typeof data === "object" && "detail" in data &&
      typeof data.detail === "string" ? data.detail : `Request failed (${response.status}).`;
    throw new Error(detail);
  }
  return data as T;
}

function dateText(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export default function AdminSemesters({ accessToken }: Props) {
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<Form>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setLoadError("");
      try {
        const data = await request<Semester[]>("/admin/semesters", accessToken, { signal: controller.signal });
        if (!Array.isArray(data)) throw new Error("Unexpected semester list from server.");
        if (!controller.signal.aborted) setSemesters(data);
      } catch (cause) {
        if (!controller.signal.aborted) setLoadError(cause instanceof Error ? cause.message : "Could not load semesters.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [accessToken, refresh]);

  async function createSemester(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    const start = new Date(form.start), group = new Date(form.group);
    const final = new Date(form.final), end = new Date(form.end);
    const days = Number(form.days);
    if (!form.name.trim() || [start, group, final, end].some((date) => Number.isNaN(date.getTime()))) {
      setError("Enter a name and all four dates."); return;
    }
    if (!(start.getTime() < group.getTime() &&
      group.getTime() < final.getTime() &&
      final.getTime() <= end.getTime())) {
      setError("Dates must follow: start → group formation → final submission → end."); return;
    }
    if (!Number.isSafeInteger(days) || days < 1) {
      setError("Auto-delete days must be a positive whole number."); return;
    }
    setBusy(true);
    try {
      await request<Semester>("/admin/semesters", accessToken, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(), start_date: start.toISOString(), end_date: end.toISOString(),
          group_formation_deadline: group.toISOString(),
          final_submission_deadline: final.toISOString(), auto_delete_days: days,
        }),
      });
      setFormOpen(false); setMessage("Semester created. Activate it when ready.");
      setRefresh((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create semester.");
    } finally { setBusy(false); }
  }

  async function activateSemester(semester: Semester) {
    if (!window.confirm(`Activate ${semester.name}? This changes the active semester for everyone.`)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await request<unknown>(`/admin/semesters/${semester.id}/activate`, accessToken, { method: "POST" });
      setMessage(`${semester.name} is now active.`); setRefresh((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not activate semester.");
    } finally { setBusy(false); }
  }

  const dates = [
    ["start", "Semester start"], ["group", "Group formation deadline"],
    ["final", "Final submission deadline"], ["end", "Semester end"],
  ] as const;
  return (
    <>
      <div className={styles.heading}>
        <div><p className={styles.eyebrow}>ADMIN PORTAL</p><h1>Semester Management</h1>
          <p>Create semesters, set deadlines, and select the active semester.</p></div>
        <button type="button" className={styles.primaryButton} disabled={busy}
          onClick={() => { setForm(emptyForm()); setError(""); setMessage(""); setFormOpen(true); }}>
          + Create semester
        </button>
      </div>
      {message && <p className={styles.successMessage} role="status">{message}</p>}
      {error && !formOpen && <p className={styles.errorMessage} role="alert">{error}</p>}
      {formOpen && (
        <section className={styles.panel}>
          <div className={styles.panelHeader}><div><p className={styles.eyebrow}>NEW SEMESTER</p>
            <h2>Configure semester dates</h2></div></div>
          <form className={styles.adminForm} onSubmit={createSemester}>
            <div className={styles.adminFormGrid}>
              <div className={styles.adminField}><label htmlFor="semester-name">Semester name</label>
                <input id="semester-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required disabled={busy} /></div>
              <div className={styles.adminField}><label htmlFor="semester-days">Auto-delete days</label>
                <input id="semester-days" type="number" min="1" step="1" value={form.days}
                  onChange={(e) => setForm({ ...form, days: e.target.value })} required disabled={busy} /></div>
              {dates.map(([key, label]) => (
                <div className={styles.adminField} key={key}><label htmlFor={`semester-${key}`}>{label}</label>
                  <input id={`semester-${key}`} type="datetime-local" value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })} required disabled={busy} /></div>
              ))}
            </div>
            {error && <p className={styles.errorMessage} role="alert">{error}</p>}
            <div className={styles.formActions}><button type="button" className={styles.secondaryButton}
              disabled={busy} onClick={() => setFormOpen(false)}>Cancel</button>
              <button type="submit" className={styles.primaryButton} disabled={busy}>
                {busy ? "Creating…" : "Create semester"}</button></div>
          </form>
        </section>
      )}
      <section className={styles.panel}>
        <div className={styles.panelHeader}><div><p className={styles.eyebrow}>SEMESTER DIRECTORY</p>
          <h2>All semesters ({loading ? "…" : semesters.length})</h2></div></div>
        {loading ? <div className={styles.emptyState}><strong>Loading semesters…</strong></div> :
          loadError ? <div className={styles.emptyState} role="alert"><strong>Could not load semesters</strong>
            <p>{loadError}</p><button type="button" className={styles.secondaryButton}
              onClick={() => setRefresh((v) => v + 1)}>Retry</button></div> :
          semesters.length === 0 ? <div className={styles.emptyState}><strong>No semesters yet</strong></div> :
          <div className={styles.semesterList}>{semesters.map((semester) => (
            <article className={styles.semesterRow} key={semester.id}>
              <div><div className={styles.semesterTitle}><h3>{semester.name}</h3>
                <span className={semester.is_active ? styles.statusActive : styles.statusInactive}>
                  {semester.is_active ? "Active" : "Inactive"}</span></div>
                <div className={styles.semesterDates}>
                  <div><span>Semester start</span><strong>{dateText(semester.start_date)}</strong></div>
                  <div><span>Group formation</span><strong>{dateText(semester.group_formation_deadline)}</strong></div>
                  <div><span>Final submission</span><strong>{dateText(semester.final_submission_deadline)}</strong></div>
                  <div><span>Semester end</span><strong>{dateText(semester.end_date)}</strong></div>
                  <div><span>Auto-delete</span><strong>{semester.auto_delete_days} days</strong></div>
                </div></div>
              <button type="button" className={styles.secondaryButton} disabled={semester.is_active || busy}
                onClick={() => void activateSemester(semester)}>
                {semester.is_active ? "Current semester" : "Activate"}</button>
            </article>
          ))}</div>}
      </section>
    </>
  );
}
