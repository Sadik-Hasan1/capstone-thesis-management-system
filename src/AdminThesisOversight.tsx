import { useEffect, useState } from "react";
import styles from "./AdminDashboard.module.css";

type Thesis = {
  id: number;
  group_id: number;
  category: string;
  manuscript_url: string;
  status: string;
  feedback: string | null;
  is_published: boolean;
};
type Action = "publish" | "unpublish" | "reject_hold";
type Props = { accessToken: string };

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
function documentLink(value: string) {
  try {
    const url = new URL(value, apiUrl("/"));
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export default function AdminThesisOversight({ accessToken }: Props) {
  const [theses, setTheses] = useState<Thesis[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [action, setAction] = useState<Action>("publish");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const selected = theses.find((item) => item.id === selectedId);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setLoadError("");
      const [pending, repository] = await Promise.allSettled([
        request<Thesis[]>("/theses/pending-review", accessToken, { signal: controller.signal }),
        request<Thesis[]>("/theses/repository", accessToken, { signal: controller.signal }),
      ]);
      if (controller.signal.aborted) return;
      if (pending.status === "rejected") {
        setLoadError(pending.reason instanceof Error ? pending.reason.message : "Could not load review queue.");
        setTheses([]);
      } else if (!Array.isArray(pending.value)) {
        setLoadError("Unexpected thesis list from server."); setTheses([]);
      } else {
        const combined = new Map<number, Thesis>();
        for (const item of pending.value) combined.set(item.id, item);
        if (repository.status === "fulfilled" && Array.isArray(repository.value)) {
          for (const item of repository.value) combined.set(item.id, item);
        }
        setTheses([...combined.values()]);
        if (repository.status === "rejected") {
          setLoadError("Review queue loaded, but published repository could not be loaded.");
        }
      }
      setLoading(false);
    }
    void load();
    return () => controller.abort();
  }, [accessToken, refresh]);

  async function saveDecision() {
    if (!selected || busy) return;
    const labels: Record<Action, string> = {
      publish: "publish", unpublish: "unpublish", reject_hold: "hold",
    };
    if (!window.confirm(`Confirm ${labels[action]} for thesis #${selected.id}?`)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await request<unknown>(`/admin/theses/${selected.id}/action`, accessToken, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      setMessage(`Decision saved for thesis #${selected.id}.`);
      setSelectedId(null);
      setRefresh((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save decision.");
    } finally { setBusy(false); }
  }

  return (
    <>
      <div className={styles.heading}>
        <div><p className={styles.eyebrow}>ADMIN PORTAL</p>
          <h1>{selected ? `Thesis #${selected.id}` : "Thesis Oversight"}</h1>
          <p>{selected ? `Group #${selected.group_id}` : "Review submitted theses and manage publication."}</p>
        </div>
        {selected && <button type="button" className={styles.secondaryButton}
          onClick={() => { setSelectedId(null); setError(""); }}>← Back to thesis oversight</button>}
      </div>
      {message && <p className={styles.successMessage} role="status">{message}</p>}
      {error && <p className={styles.errorMessage} role="alert">{error}</p>}
      {loadError && <p className={styles.errorMessage} role="alert">{loadError}</p>}
      {selected ? (
        <div className={styles.thesisReviewLayout}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div><p className={styles.eyebrow}>MANUSCRIPT DETAILS</p><h2>Submitted thesis</h2></div>
              <span className={selected.is_published ? styles.statusActive : styles.statusPending}>
                {selected.is_published ? "Published" : selected.status}
              </span>
            </div>
            <div className={styles.thesisInfo}>
              <div><span>Group</span><strong>#{selected.group_id}</strong></div>
              <div><span>Category</span><strong>{selected.category}</strong></div>
              <div><span>Status</span><strong>{selected.status}</strong></div>
              {selected.feedback && <div><span>Feedback</span><strong>{selected.feedback}</strong></div>}
            </div>
            {documentLink(selected.manuscript_url) ? (
              <a className={styles.secondaryButton} href={documentLink(selected.manuscript_url) ?? undefined}
                target="_blank" rel="noopener noreferrer">Open manuscript</a>
            ) : <p className={styles.actionHint}>Manuscript link is unavailable.</p>}
          </section>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div><p className={styles.eyebrow}>ADMIN DECISION</p><h2>Publication action</h2></div>
            </div>
            <div className={styles.thesisForm}>
              <div className={styles.adminField}>
                <label htmlFor="thesis-action">Action</label>
                <select id="thesis-action" value={action} disabled={busy}
                  onChange={(event) => setAction(event.target.value as Action)}>
                  <option value="publish">Publish to repository</option>
                  <option value="unpublish">Unpublish from repository</option>
                  <option value="reject_hold">Reject / hold publication</option>
                </select>
              </div>
              <div className={styles.formActions}>
                <button type="button" className={styles.secondaryButton} disabled={busy}
                  onClick={() => setSelectedId(null)}>Cancel</button>
                <button type="button" className={styles.primaryButton} disabled={busy}
                  onClick={() => void saveDecision()}>{busy ? "Saving…" : "Save decision"}</button>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <section className={styles.panel}>
          <div className={styles.panelHeader}><div><p className={styles.eyebrow}>REVIEW QUEUE & REPOSITORY</p>
            <h2>Manuscripts ({loading ? "…" : theses.length})</h2></div></div>
          {loading ? <div className={styles.emptyState}><strong>Loading manuscripts…</strong></div> :
            theses.length === 0 ? <div className={styles.emptyState}><strong>No manuscripts available</strong>
              <p>Pending reviews and published theses will appear here.</p></div> :
            <div className={styles.thesisList}>{theses.map((thesis) => (
              <article className={styles.thesisRow} key={thesis.id}>
                <div><p className={styles.thesisGroup}>Group #{thesis.group_id}</p>
                  <h3>Thesis #{thesis.id}</h3>
                  <p className={styles.thesisMeta}>{thesis.category} · {thesis.status}</p></div>
                <div className={styles.thesisRowActions}>
                  <span className={thesis.is_published ? styles.statusActive : styles.statusPending}>
                    {thesis.is_published ? "Published" : thesis.status}</span>
                  <button type="button" className={styles.primaryButton}
                    onClick={() => { setSelectedId(thesis.id); setAction(thesis.is_published ? "unpublish" : "publish"); setError(""); }}>
                    Review thesis</button>
                </div>
              </article>
            ))}</div>}
        </section>
      )}
    </>
  );
}
