import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./SupervisorDashboard.module.css";

type Action = "approve" | "revise" | "escalate";

type Draft = {
  action: Action;
  feedback: string;
};

const sampleThesis = {
  title: "Sample thesis manuscript",
  group: "Demo group",
};

export default function SupervisorThesisReview() {
  const [reviewOpen, setReviewOpen] = useState(false);
  const [action, setAction] = useState<Action>("approve");
  const [feedback, setFeedback] = useState("");
  const [savedDraft, setSavedDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function openReview() {
    setAction(savedDraft?.action ?? "approve");
    setFeedback(savedDraft?.feedback ?? "");
    setError("");
    setMessage("");
    setReviewOpen(true);
  }

  function saveReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (action !== "approve" && !feedback.trim()) {
      setError("Write feedback explaining your decision.");
      return;
    }

    setSavedDraft({ action, feedback: feedback.trim() });
    setMessage(
      "Preview draft saved. No decision was sent to the student or admin.",
    );
  }

  return (
    <div className={styles.supervisorContent}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>SUPERVISOR PORTAL</p>
          <h1>Thesis Reviews</h1>
          <p>Review manuscripts and guide groups toward final submission.</p>
        </div>

        {reviewOpen && (
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => setReviewOpen(false)}
          >
            ← Back to review queue
          </button>
        )}
      </div>

      <p className={styles.previewNotice}>
        UI preview with one sample manuscript. No actual thesis is loaded.
        Drafts reset when you leave this page or reload.
      </p>

      {!reviewOpen ? (
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <p className={styles.eyebrow}>REVIEW QUEUE</p>
              <h2>Sample manuscript</h2>
            </div>
            <span className={styles.countBadge}>1 sample</span>
          </div>

          <article className={styles.proposalCard}>
            <div>
              <p className={styles.proposalGroup}>{sampleThesis.group}</p>
              <h3>{sampleThesis.title}</h3>
              <p className={styles.proposalMeta}>
                {savedDraft
                  ? "Preview review draft saved"
                  : "Ready to preview the review form"}
              </p>
            </div>

            <button
              type="button"
              className={styles.primaryButton}
              onClick={openReview}
            >
              {savedDraft ? "Continue review" : "Review manuscript"}
            </button>
          </article>
        </section>
      ) : (
        <div className={styles.reviewLayout}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>MANUSCRIPT</p>
                <h2>Submission details</h2>
              </div>
            </div>

            <div className={styles.reviewTopic}>
              <p className={styles.proposalGroup}>{sampleThesis.group}</p>
              <h3>{sampleThesis.title}</h3>
              <p>
                The submitted manuscript and supporting information will appear
                here when connected.
              </p>
            </div>

            <div className={styles.reviewDocument}>
              <div>
                <strong>Thesis document</strong>
                <p>No document is attached to this sample.</p>
              </div>

              <button type="button" className={styles.secondaryButton} disabled>
                Open document
              </button>
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>YOUR REVIEW</p>
                <h2>Review decision</h2>
              </div>
            </div>

            <form className={styles.reviewForm} onSubmit={saveReview}>
              <div className={styles.reviewField}>
                <label htmlFor="thesis-review-action">Decision</label>
                <select
                  id="thesis-review-action"
                  value={action}
                  onChange={(event) => {
                    const value = event.target.value;

                    if (
                      value === "approve" ||
                      value === "revise" ||
                      value === "escalate"
                    ) {
                      setAction(value);
                      setError("");
                      setMessage("");
                    }
                  }}
                >
                  <option value="approve">Approve manuscript</option>
                  <option value="revise">Request revision</option>
                  <option value="escalate">Escalate to admin</option>
                </select>

                <small>
                  {action === "approve"
                    ? "An approved manuscript awaits publication by admin."
                    : action === "revise"
                      ? "The student will need to revise and resubmit."
                      : "Admin will need to review and resolve the issue."}
                </small>
              </div>

              <div className={styles.reviewField}>
                <label htmlFor="thesis-review-feedback">
                  {action === "approve"
                    ? "Feedback · Optional"
                    : "Feedback · Required"}
                </label>

                <textarea
                  id="thesis-review-feedback"
                  rows={6}
                  value={feedback}
                  required={action !== "approve"}
                  placeholder={
                    action === "revise"
                      ? "Describe the changes the group needs to make."
                      : action === "escalate"
                        ? "Explain why admin review is needed."
                        : "Add any comments about the manuscript."
                  }
                  onChange={(event) => {
                    setFeedback(event.target.value);
                    setError("");
                    setMessage("");
                  }}
                />
              </div>

              {error && (
                <p className={styles.reviewError} role="alert">
                  {error}
                </p>
              )}

              {message && (
                <p className={styles.reviewSuccess} role="status">
                  {message}
                </p>
              )}

              <div className={styles.reviewActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setReviewOpen(false)}
                >
                  Cancel
                </button>

                <button type="submit" className={styles.primaryButton}>
                  Save preview draft
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
