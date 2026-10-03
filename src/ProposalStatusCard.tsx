import { useEffect, useState } from "react";
import dashboardStyles from "./StudentDashboard.module.css";
import styles from "./ProposalStatusCard.module.css";

type Proposal = {
  id: number;
  round_number: number;
  status: string;
  feedback: string | null;
  resubmission_deadline: string | null;
};

type Props = {
  accessToken: string;
};

function isProposal(value: unknown): value is Proposal {
  if (typeof value !== "object" || value === null) return false;
  const proposal = value as Record<string, unknown>;

  return (
    typeof proposal.id === "number" &&
    typeof proposal.round_number === "number" &&
    typeof proposal.status === "string" &&
    (proposal.feedback === null || typeof proposal.feedback === "string") &&
    (proposal.resubmission_deadline === null ||
      typeof proposal.resubmission_deadline === "string")
  );
}

export default function ProposalStatusCard({ accessToken }: Props) {
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "empty" | "error">(
    "loading",
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProposal() {
      setStatus("loading");
      setProposal(null);

      try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL;

        if (typeof baseUrl !== "string" || !baseUrl.trim()) {
          throw new Error("API address is missing");
        }

        const response = await fetch(
          `${baseUrl.replace(/\/+$/, "")}/proposals/mine`,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (response.status === 404) {
          if (!controller.signal.aborted) setStatus("empty");
          return;
        }

        if (!response.ok) throw new Error("Could not load proposal");

        const result: unknown = await response.json();

        if (!isProposal(result)) {
          throw new Error("Unexpected proposal response");
        }

        if (!controller.signal.aborted) {
          setProposal(result);
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    void loadProposal();

    return () => controller.abort();
  }, [accessToken, attempt]);

  const displayStatus = proposal?.status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const tone =
    proposal?.status.toLowerCase() === "approved"
      ? styles.approved
      : proposal?.status.toLowerCase() === "rejected"
        ? styles.rejected
        : styles.pending;

  const deadline =
    proposal?.resubmission_deadline &&
    !Number.isNaN(new Date(proposal.resubmission_deadline).getTime())
      ? new Intl.DateTimeFormat(undefined, {
          day: "numeric",
          month: "short",
          year: "numeric",
        }).format(new Date(proposal.resubmission_deadline))
      : null;

  return (
    <section
      className={`${dashboardStyles.statCard} ${styles.card}`}
      data-dashboard-search="Proposal Status"
      tabIndex={-1}
    >
      <div className={dashboardStyles.statHeader}>
        <h2 className={dashboardStyles.statLabel}>Proposal Status</h2>

        <svg
          className={styles.icon}
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h6" />
        </svg>
      </div>

      {status === "loading" && (
        <div className={styles.content}>
          <strong className={styles.value}>…</strong>
          <p className={styles.description}>Loading proposal…</p>
        </div>
      )}

      {status === "empty" && (
        <div className={styles.content}>
          <strong className={styles.value}>—</strong>
          <p className={styles.description}>No proposal available yet.</p>
        </div>
      )}

      {status === "error" && (
        <div className={styles.content} role="alert">
          <strong className={styles.value}>—</strong>
          <p className={styles.description}>Proposal status unavailable.</p>
          <button type="button" className={styles.retry} onClick={() => setAttempt(value => value + 1)}>
            Try again
          </button>
        </div>
      )}

      {status === "ready" && proposal && (
        <div className={styles.content}>
          <span className={`${styles.badge} ${tone}`}>{displayStatus}</span>

          <p className={styles.description}>
            Proposal round {proposal.round_number}
          </p>

          {proposal.feedback && (
            <p className={styles.feedback} title={proposal.feedback}>
              {proposal.feedback}
            </p>
          )}

          {deadline && (
            <p className={styles.deadline}>Resubmit by {deadline}</p>
          )}
        </div>
      )}
    </section>
  );
}
