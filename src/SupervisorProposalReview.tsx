import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import styles from "./SupervisorDashboard.module.css";
import { supervisorApiUrl } from "./lib/supervisorApi";

type SupervisorProposalReviewProps = {
  accessToken: string;
  onBack: () => void;
};

type ProposalTopic = {
  id: number;
  title: string;
  file_url: string | null;
  assigned_by_supervisor: boolean;
};

type Proposal = {
  id: number;
  group_id: number;
  round_number: number;
  status: string;
  feedback: string | null;
  resubmission_deadline: string | null;
  suggested_area: string | null;
  topics: ProposalTopic[];
  duplicate_warning?: string | null;
};

function getErrorMessage(data: unknown, fallback: string) {
  if (
    data &&
    typeof data === "object" &&
    "detail" in data &&
    typeof data.detail === "string"
  ) {
    return data.detail;
  }

  return fallback;
}

export default function SupervisorProposalReview({
  accessToken,
  onBack,
}: SupervisorProposalReviewProps) {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(accessToken));
  const [error, setError] = useState("");
  const [selectedProposalId, setSelectedProposalId] = useState<number | null>(
    null,
  );
  const [approvedTopicId, setApprovedTopicId] = useState("");
  const [feedback, setFeedback] = useState("");
  const [deadline, setDeadline] = useState("");
  const [suggestedArea, setSuggestedArea] = useState("");
  const [assignedTitle, setAssignedTitle] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    if (!accessToken) {
      setIsLoading(false);
      return;
    }

    let isCurrent = true;

    async function loadProposals() {
      try {
        const response = await fetch(
          supervisorApiUrl("/proposals/pending-review"),
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        );

        const data = (await response.json()) as
          | Proposal[]
          | { detail?: string };

        if (!response.ok) {
          throw new Error(getErrorMessage(data, "Unable to load proposals."));
        }

        if (isCurrent) {
          setProposals(data as Proposal[]);
        }
      } catch (loadError) {
        if (isCurrent) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load proposals.",
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    void loadProposals();

    return () => {
      isCurrent = false;
    };
  }, [accessToken]);

  function openReview(proposal: Proposal) {
    setSelectedProposalId(proposal.id);
    setApprovedTopicId(String(proposal.topics[0]?.id ?? ""));
    setFeedback("");
    setDeadline("");
    setSuggestedArea("");
    setAssignedTitle("");
    setActionMessage("");
    setError("");
  }

  function closeReview() {
    setSelectedProposalId(null);
    setActionMessage("");
  }

  async function approveProposal() {
    if (!selectedProposalId || !approvedTopicId || isSubmitting) return;

    setIsSubmitting(true);
    setError("");
    setActionMessage("");

    try {
      const response = await fetch(
        supervisorApiUrl(`/proposals/${selectedProposalId}/approve`),
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            approved_topic_id: Number(approvedTopicId),
          }),
        },
      );

      const data = (await response.json()) as {
        message?: string;
        detail?: string;
      };

      if (!response.ok) {
        throw new Error(getErrorMessage(data, "Unable to approve proposal."));
      }

      setProposals((previous) =>
        previous.filter((proposal) => proposal.id !== selectedProposalId),
      );
      setActionMessage(data.message || "Proposal approved.");
      setSelectedProposalId(null);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to approve proposal.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function requestRevision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedProposalId || !deadline || isSubmitting) return;

    setIsSubmitting(true);
    setError("");
    setActionMessage("");

    try {
      const response = await fetch(
        supervisorApiUrl(`/proposals/${selectedProposalId}/reject`),
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            feedback,
            resubmission_deadline: new Date(deadline).toISOString(),
            suggested_area: suggestedArea.trim() || null,
          }),
        },
      );

      const data = (await response.json()) as {
        message?: string;
        detail?: string;
      };

      if (!response.ok) {
        throw new Error(getErrorMessage(data, "Unable to request revision."));
      }

      setProposals((previous) =>
        previous.filter((proposal) => proposal.id !== selectedProposalId),
      );
      setActionMessage(data.message || "Revision requested.");
      setSelectedProposalId(null);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to request revision.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function assignTopic(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProposalId || !assignedTitle.trim() || isSubmitting) return;
    if (!window.confirm("Assign this topic to the group?")) return;
    setIsSubmitting(true);
    setError("");
    setActionMessage("");
    try {
      const response = await fetch(
        supervisorApiUrl(`/proposals/${selectedProposalId}/assign-topic`),
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ title: assignedTitle.trim() }),
        },
      );
      const data = (await response.json()) as { message?: string; detail?: string };
      if (!response.ok) throw new Error(getErrorMessage(data, "Could not assign topic."));
      setProposals((previous) => previous.filter((item) => item.id !== selectedProposalId));
      setSelectedProposalId(null);
      setActionMessage(data.message || "Topic assigned.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not assign topic.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className={styles.supervisorContent}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>SUPERVISOR PORTAL</p>
          <h1>Proposal Reviews</h1>
          <p>Review submitted student proposal topics and provide feedback.</p>
        </div>

        <button
          type="button"
          className={styles.secondaryButton}
          onClick={onBack}
        >
          ← Back to dashboard
        </button>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>REVIEW QUEUE</p>
            <h2>Pending Proposals</h2>
          </div>

          {!isLoading && !error && (
            <span className={styles.countBadge}>
              {proposals.length} pending
            </span>
          )}
        </div>

        {actionMessage && (
          <p className={styles.actionMessage} role="status">
            {actionMessage}
          </p>
        )}

        {!accessToken ? (
          <div className={styles.emptyState}>
            <strong>Supervisor sign-in required</strong>
            <p>Pending proposals load for a signed-in supervisor account.</p>
          </div>
        ) : isLoading ? (
          <div className={styles.emptyState}>
            <strong>Loading pending proposals…</strong>
          </div>
        ) : error && selectedProposalId === null ? (
          <div className={styles.emptyState}>
            <strong>Could not load proposals</strong>
            <p>{error}</p>
          </div>
        ) : proposals.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>No proposals to review</strong>
            <p>Pending student proposals will appear here.</p>
          </div>
        ) : (
          <div className={styles.proposalList}>
            {proposals.map((proposal) => {
              const isReviewing = selectedProposalId === proposal.id;

              return (
                <article className={styles.proposalCard} key={proposal.id}>
                  <div>
                    <p className={styles.proposalGroup}>
                      Group #{proposal.group_id} · Round {proposal.round_number}
                    </p>

                    <h3>
                      {proposal.topics[0]?.title || "Untitled proposal topic"}
                    </h3>

                    <p className={styles.proposalMeta}>
                      {proposal.topics.length} topic
                      {proposal.topics.length === 1 ? "" : "s"} · Status:{" "}
                      {proposal.status}
                    </p>
                  </div>

                  <button
                    type="button"
                    className={styles.primaryButton}
                    onClick={() => openReview(proposal)}
                    disabled={isSubmitting}
                  >
                    {isReviewing ? "Reviewing" : "Review proposal"}
                  </button>

                  {isReviewing && (
                    <div className={styles.proposalReviewPanel}>
                      <div className={styles.reviewPanelHeader}>
                        <h4>Review Group #{proposal.group_id}</h4>

                        <button
                          type="button"
                          className={styles.reviewCloseButton}
                          onClick={closeReview}
                          disabled={isSubmitting}
                        >
                          Cancel
                        </button>
                      </div>

                      {error && (
                        <p className={styles.reviewError} role="alert">
                          {error}
                        </p>
                      )}

                      <label
                        className={styles.reviewLabel}
                        htmlFor="approved-topic"
                      >
                        Approve a topic
                      </label>

                      <select
                        id="approved-topic"
                        className={styles.reviewInput}
                        value={approvedTopicId}
                        onChange={(event) =>
                          setApprovedTopicId(event.target.value)
                        }
                        disabled={isSubmitting || proposal.topics.length === 0}
                      >
                        {proposal.topics.length === 0 ? (
                          <option value="">No topics submitted</option>
                        ) : (
                          proposal.topics.map((topic) => (
                            <option key={topic.id} value={topic.id}>
                              {topic.title}
                            </option>
                          ))
                        )}
                      </select>

                      <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={() => void approveProposal()}
                        disabled={
                          isSubmitting ||
                          !approvedTopicId ||
                          proposal.topics.length === 0
                        }
                      >
                        {isSubmitting ? "Saving…" : "Approve selected topic"}
                      </button>

                      {proposal.round_number === 1 && <form
                        className={styles.revisionForm}
                        onSubmit={requestRevision}
                      >
                        <h4>Request revision</h4>

                        <label
                          className={styles.reviewLabel}
                          htmlFor="feedback"
                        >
                          Feedback
                        </label>

                        <textarea
                          id="feedback"
                          className={styles.reviewInput}
                          value={feedback}
                          onChange={(event) => setFeedback(event.target.value)}
                          placeholder="Explain what the group should revise"
                          rows={4}
                          required
                          disabled={isSubmitting}
                        />

                        <label
                          className={styles.reviewLabel}
                          htmlFor="deadline"
                        >
                          Resubmission deadline
                        </label>

                        <input
                          id="deadline"
                          type="datetime-local"
                          className={styles.reviewInput}
                          value={deadline}
                          onChange={(event) => setDeadline(event.target.value)}
                          required
                          disabled={isSubmitting}
                        />

                        <label
                          className={styles.reviewLabel}
                          htmlFor="suggested-area"
                        >
                          Suggested area <span>(optional)</span>
                        </label>

                        <input
                          id="suggested-area"
                          type="text"
                          className={styles.reviewInput}
                          value={suggestedArea}
                          onChange={(event) =>
                            setSuggestedArea(event.target.value)
                          }
                          placeholder="For example: Data Science"
                          disabled={isSubmitting}
                        />

                        <button
                          type="submit"
                          className={styles.revisionButton}
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? "Saving…" : "Send revision request"}
                        </button>
                      </form>}
                      {(proposal.round_number >= 2 ||
                        (proposal.resubmission_deadline &&
                          new Date(proposal.resubmission_deadline).getTime() < Date.now())) && (
                        <form className={styles.revisionForm} onSubmit={assignTopic}>
                          <h4>Assign topic directly</h4>
                          <label className={styles.reviewLabel} htmlFor="assigned-topic-title">
                            Topic title</label>
                          <input id="assigned-topic-title" className={styles.reviewInput}
                            value={assignedTitle} required disabled={isSubmitting}
                            onChange={(event) => setAssignedTitle(event.target.value)} />
                          <button type="submit" className={styles.primaryButton}
                            disabled={isSubmitting || !assignedTitle.trim()}>
                            {isSubmitting ? "Assigning…" : "Assign topic"}</button>
                        </form>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
