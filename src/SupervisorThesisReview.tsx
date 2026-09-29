import { useEffect, useState } from "react";
import styles from "./SupervisorDashboard.module.css";
import { safeSupervisorFileUrl, supervisorRequest } from "./lib/supervisorApi";

type SupervisorThesisReviewProps = {
  accessToken: string;
};

type Thesis = {
  id: number;
  group_id: number;
  category: string;
  manuscript_url: string;
  status: string;
  feedback: string | null;
  is_published: boolean;
};

type Action = "approve" | "revise" | "escalate";

export default function SupervisorThesisReview({
  accessToken,
}: SupervisorThesisReviewProps) {
  const [theses, setTheses] = useState<Thesis[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(accessToken));
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [action, setAction] = useState<Action>("approve");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!accessToken) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadTheses() {
      setIsLoading(true);
      setError("");
      try {
        const data = await supervisorRequest<Thesis[]>("/theses/pending-review", accessToken, {
          signal: controller.signal,
        });
        if (!Array.isArray(data)) throw new Error("Unexpected thesis list.");
        if (!controller.signal.aborted) {
          setTheses(data);
        }
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load pending theses.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadTheses();

    return () => {
      controller.abort();
    };
  }, [accessToken, refresh]);

  async function submitReview() {
    if (!selectedId || busy) return;
    if (action !== "approve" && !feedback.trim()) {
      setError("Add feedback for revision or escalation.");
      return;
    }
    if (!window.confirm(`Confirm ${action} for thesis #${selectedId}?`)) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await supervisorRequest<unknown>(`/theses/${selectedId}/review`, accessToken, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          feedback: feedback.trim() || null,
        }),
      });
      setMessage(`Review decision submitted for thesis #${selectedId}.`);
      setSelectedId(null);
      setFeedback("");
      setRefresh((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not submit review.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.supervisorContent}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>SUPERVISOR PORTAL</p>
          <h1>Thesis Reviews</h1>
          <p>Review final thesis manuscripts submitted by your groups.</p>
        </div>
      </div>

      {message && <p className={styles.reviewSuccess} role="status">{message}</p>}
      {error && selectedId && <p className={styles.reviewError} role="alert">{error}</p>}

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>REVIEW QUEUE</p>
            <h2>Pending theses</h2>
          </div>

          {!isLoading && !error && (
            <span className={styles.countBadge}>{theses.length} pending</span>
          )}
        </div>

        {!accessToken ? (
          <div className={styles.emptyState}>
            <strong>Supervisor sign-in required</strong>
            <p>Pending theses load for a signed-in supervisor account.</p>
          </div>
        ) : isLoading ? (
          <div className={styles.emptyState}>
            <strong>Loading pending theses…</strong>
          </div>
        ) : error ? (
          <div className={styles.emptyState}>
            <strong>Could not load theses</strong>
            <p>{error}</p>
          </div>
        ) : theses.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>No theses to review</strong>
            <p>Submitted final theses will appear here.</p>
          </div>
        ) : (
          <div className={styles.proposalList}>
            {theses.map((thesis) => (
              <article className={styles.proposalCard} key={thesis.id}>
                <div>
                  <p className={styles.proposalGroup}>
                    Group #{thesis.group_id} · {thesis.category}
                  </p>

                  <h3>Thesis submission #{thesis.id}</h3>

                  <p className={styles.proposalMeta}>
                    Status: {thesis.status}
                    {thesis.feedback ? ` · Feedback: ${thesis.feedback}` : ""}
                  </p>
                </div>

                <div className={styles.reviewActions}>
                  {safeSupervisorFileUrl(thesis.manuscript_url) && (
                    <a href={safeSupervisorFileUrl(thesis.manuscript_url) ?? undefined}
                      target="_blank" rel="noopener noreferrer"
                      className={styles.secondaryButton}>View manuscript</a>
                  )}
                  <button type="button" className={styles.primaryButton}
                    onClick={() => { setSelectedId(thesis.id); setAction("approve"); setFeedback(""); setError(""); }}>
                    Review</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      {selectedId !== null && (
        <section className={styles.panel}>
          <div className={styles.panelHeader}><h2>Decision for thesis #{selectedId}</h2></div>
          <div className={styles.reviewForm}>
            <div className={styles.reviewField}>
              <label htmlFor="supervisor-thesis-action">Decision</label>
              <select id="supervisor-thesis-action" value={action} disabled={busy}
                onChange={(event) => setAction(event.target.value as Action)}>
                <option value="approve">Approve</option>
                <option value="revise">Request revision</option>
                <option value="escalate">Escalate to admin</option>
              </select>
            </div>
            <div className={styles.reviewField}>
              <label htmlFor="supervisor-thesis-feedback">
                Feedback {action === "approve" ? "(optional)" : "(required)"}
              </label>
              <textarea id="supervisor-thesis-feedback" rows={4} value={feedback}
                disabled={busy} onChange={(event) => setFeedback(event.target.value)} />
            </div>
            <div className={styles.reviewActions}>
              <button type="button" className={styles.secondaryButton} disabled={busy}
                onClick={() => { setSelectedId(null); setError(""); }}>Cancel</button>
              <button type="button" className={styles.primaryButton} disabled={busy}
                onClick={() => void submitReview()}>{busy ? "Submitting…" : "Submit decision"}</button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
