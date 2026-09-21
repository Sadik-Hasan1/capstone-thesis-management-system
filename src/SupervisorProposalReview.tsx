import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./SupervisorDashboard.module.css";

type SupervisorProposalReviewProps = {
  onBack: () => void;
};

type ReviewDraft = {
  decision: "approve" | "reject";
  topicId: string;
  feedback: string;
  deadline: string;
  suggestedArea: string;
};

const proposals = [
  {
    id: 9,
    group: "ProjectSphere",
    title: "AI-Powered Capstone & Thesis Management System",
    topicId: "sample-topic-9",
  },
  {
    id: 12,
    group: "DataVision",
    title: "Student Performance Analytics Platform",
    topicId: "sample-topic-12",
  },
];

function emptyDraft(): ReviewDraft {
  return {
    decision: "approve",
    topicId: "",
    feedback: "",
    deadline: "",
    suggestedArea: "",
  };
}

export default function SupervisorProposalReview({
  onBack,
}: SupervisorProposalReviewProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<ReviewDraft>(emptyDraft);
  const [savedDrafts, setSavedDrafts] = useState<Record<number, ReviewDraft>>(
    {},
  );
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const selected = proposals.find((proposal) => proposal.id === selectedId);

  function openReview(id: number) {
    setSelectedId(id);
    setDraft(savedDrafts[id] ?? emptyDraft());
    setError("");
    setMessage("");
  }

  function updateDraft(changes: Partial<ReviewDraft>) {
    setDraft((previous) => ({ ...previous, ...changes }));
    setError("");
    setMessage("");
  }

  function savePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!selected) return;

    if (draft.decision === "approve" && !draft.topicId) {
      setError("Select the topic you want to approve.");
      return;
    }

    if (draft.decision === "reject") {
      if (!draft.feedback.trim()) {
        setError("Write feedback explaining the changes needed.");
        return;
      }

      const deadlineTime = new Date(draft.deadline).getTime();

      if (!Number.isFinite(deadlineTime) || deadlineTime <= Date.now()) {
        setError("Choose a resubmission deadline in the future.");
        return;
      }
    }

    setSavedDrafts((previous) => ({
      ...previous,
      [selected.id]: {
        ...draft,
        feedback: draft.feedback.trim(),
        suggestedArea: draft.suggestedArea.trim(),
      },
    }));

    setMessage(
      "Review draft saved in this preview only. Nothing was sent to the group.",
    );
  }

  return (
    <div className={styles.supervisorContent}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>SUPERVISOR PORTAL</p>
          <h1>{selected ? "Review proposal" : "Proposal Reviews"}</h1>
          <p>
            {selected
              ? `${selected.group} · Group #${selected.id}`
              : "Review student topics and provide clear feedback."}
          </p>
        </div>

        <button
          type="button"
          className={styles.secondaryButton}
          onClick={() => {
            if (selected) {
              setSelectedId(null);
              setError("");
              setMessage("");
            } else {
              onBack();
            }
          }}
        >
          {selected ? "← Back to proposals" : "← Back to dashboard"}
        </button>
      </div>

      <p className={styles.previewNotice}>
        Sample proposals for UI preview. Saved drafts reset when this page
        unmounts or reloads. No review is submitted to the server.
      </p>

      {!selected ? (
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <p className={styles.eyebrow}>REVIEW QUEUE</p>
              <h2>Sample proposals</h2>
            </div>

            <span className={styles.countBadge}>
              {proposals.length} proposals
            </span>
          </div>

          <div className={styles.proposalList}>
            {proposals.map((proposal) => (
              <article className={styles.proposalCard} key={proposal.id}>
                <div>
                  <p className={styles.proposalGroup}>
                    {proposal.group} · Group #{proposal.id}
                  </p>

                  <h3>{proposal.title}</h3>

                  <p className={styles.proposalMeta}>
                    Round 1 · 1 sample topic
                    {savedDrafts[proposal.id] ? " · Preview draft saved" : ""}
                  </p>
                </div>

                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => openReview(proposal.id)}
                >
                  {savedDrafts[proposal.id]
                    ? "Continue review"
                    : "Review proposal"}
                </button>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <div className={styles.reviewLayout}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>SUBMITTED TOPIC</p>
                <h2>Proposal details</h2>
              </div>

              <span className={styles.countBadge}>Round 1</span>
            </div>

            <div className={styles.reviewTopic}>
              <span className={styles.eyebrow}>SAMPLE TOPIC 01</span>
              <h3>{selected.title}</h3>
              <p>
                The student’s abstract and supporting document will appear here
                when proposal data is connected.
              </p>
            </div>

            <div className={styles.reviewDocument}>
              <div>
                <strong>Proposal document</strong>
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

            <form className={styles.reviewForm} onSubmit={savePreview}>
              <div className={styles.reviewField}>
                <label htmlFor="review-decision">Decision</label>
                <select
                  id="review-decision"
                  value={draft.decision}
                  onChange={(event) =>
                    updateDraft({
                      decision:
                        event.target.value === "approve" ? "approve" : "reject",
                    })
                  }
                >
                  <option value="approve">Approve a topic</option>
                  <option value="reject">Request revision</option>
                </select>
              </div>

              {draft.decision === "approve" ? (
                <div className={styles.reviewField}>
                  <label htmlFor="review-topic">Topic to approve</label>
                  <select
                    id="review-topic"
                    value={draft.topicId}
                    onChange={(event) =>
                      updateDraft({ topicId: event.target.value })
                    }
                    required
                  >
                    <option value="">Select a topic</option>
                    <option value={selected.topicId}>{selected.title}</option>
                  </select>
                  <small>Choose one submitted topic for approval.</small>
                </div>
              ) : (
                <>
                  <div className={styles.reviewField}>
                    <label htmlFor="review-feedback">Feedback</label>
                    <textarea
                      id="review-feedback"
                      value={draft.feedback}
                      onChange={(event) =>
                        updateDraft({ feedback: event.target.value })
                      }
                      rows={5}
                      placeholder="Explain what the group should improve."
                      required
                    />
                  </div>

                  <div className={styles.reviewField}>
                    <label htmlFor="review-deadline">
                      Resubmission deadline
                    </label>
                    <input
                      id="review-deadline"
                      type="datetime-local"
                      value={draft.deadline}
                      onChange={(event) =>
                        updateDraft({ deadline: event.target.value })
                      }
                      required
                    />
                    <small>Uses your device’s local time.</small>
                  </div>

                  <div className={styles.reviewField}>
                    <label htmlFor="review-area">
                      Suggested research area · Optional
                    </label>
                    <input
                      id="review-area"
                      type="text"
                      value={draft.suggestedArea}
                      onChange={(event) =>
                        updateDraft({ suggestedArea: event.target.value })
                      }
                      placeholder="For example, Data Science"
                    />
                  </div>
                </>
              )}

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
                  onClick={() => setSelectedId(null)}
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
