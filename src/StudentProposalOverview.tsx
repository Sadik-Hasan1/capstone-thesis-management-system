import { useEffect, useState } from "react";
import styles from "./StudentProposalOverview.module.css";

type Proposal = {
  id: number;
  round_number: number;
  status: string;
  feedback: string | null;
  resubmission_deadline: string | null;
  topics: { title: string }[];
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
      typeof proposal.resubmission_deadline === "string") &&
    Array.isArray(proposal.topics) &&
    proposal.topics.every(
      (topic: unknown) =>
        typeof topic === "object" &&
        topic !== null &&
        typeof (topic as Record<string, unknown>).title === "string",
    )
  );
}

function readableStatus(status: string) {
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function StudentProposalOverview({ accessToken }: Props) {
  const [latest, setLatest] = useState<Proposal | null>(null);
  const [history, setHistory] = useState<Proposal[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProposals() {
      setStatus("loading");

      try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL;

        if (typeof baseUrl !== "string" || !baseUrl.trim()) {
          throw new Error("API address is missing");
        }

        const base = baseUrl.replace(/\/+$/, "");
        const headers = {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken}`,
        };

        const [latestResponse, historyResponse] = await Promise.all([
          fetch(`${base}/proposals/mine`, {
            headers,
            cache: "no-store",
            signal: controller.signal,
          }),
          fetch(`${base}/proposals/history`, {
            headers,
            cache: "no-store",
            signal: controller.signal,
          }),
        ]);

        if (!latestResponse.ok && latestResponse.status !== 404) {
          throw new Error("Could not load latest proposal");
        }

        if (!historyResponse.ok) {
          throw new Error("Could not load proposal history");
        }

        const latestResult: unknown =
          latestResponse.status === 404 ? null : await latestResponse.json();

        const historyResult: unknown = await historyResponse.json();

        if (
          (latestResult !== null && !isProposal(latestResult)) ||
          !Array.isArray(historyResult) ||
          !historyResult.every(isProposal)
        ) {
          throw new Error("Unexpected proposal response");
        }

        if (!controller.signal.aborted) {
          setLatest(latestResult);
          setHistory(
            [...historyResult].sort((a, b) => b.round_number - a.round_number),
          );
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    void loadProposals();

    return () => controller.abort();
  }, [accessToken, refresh]);

  const deadline =
    latest?.resubmission_deadline &&
    !Number.isNaN(new Date(latest.resubmission_deadline).getTime())
      ? new Intl.DateTimeFormat(undefined, {
          day: "numeric",
          month: "short",
          year: "numeric",
        }).format(new Date(latest.resubmission_deadline))
      : null;

  return (
    <section
      className={styles.panel}
      data-dashboard-search="Proposal History"
      tabIndex={-1}
    >
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>PROPOSAL JOURNEY</p>
          <h2>Review & history</h2>
          <p>Follow the latest review and previous proposal rounds.</p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={() => setRefresh((value) => value + 1)}
          disabled={status === "loading"}
        >
          Refresh
        </button>
      </div>

      {status === "loading" && (
        <p className={styles.message} role="status">
          Loading proposals…
        </p>
      )}

      {status === "error" && (
        <p className={styles.message} role="alert">
          Proposal information couldn’t be loaded. Try Refresh.
        </p>
      )}

      {status === "ready" && (
        <>
          {latest ? (
            <div className={styles.latest}>
              <div className={styles.latestHeader}>
                <span className={styles.round}>
                  Latest · Round {latest.round_number}
                </span>
                <span className={styles.badge}>
                  {readableStatus(latest.status)}
                </span>
              </div>

              {latest.topics.length > 0 && (
                <div className={styles.topics}>
                  {latest.topics.map((topic, index) => (
                    <span key={`${latest.id}-${index}`}>{topic.title}</span>
                  ))}
                </div>
              )}

              {latest.feedback && (
                <p className={styles.feedback}>
                  <strong>Supervisor feedback:</strong> {latest.feedback}
                </p>
              )}

              {deadline && (
                <p className={styles.deadline}>
                  Resubmission deadline: {deadline}
                </p>
              )}
            </div>
          ) : (
            <div className={styles.empty}>
              <strong>No latest proposal available</strong>
              <p>Submit a proposal to see its review status here.</p>
            </div>
          )}

          {history.length > 0 && (
            <div className={styles.history}>
              <h3>Previous rounds</h3>
              <div className={styles.rounds}>
                {history.map((proposal) => (
                  <div className={styles.historyRow} key={proposal.id}>
                    <span className={styles.marker} aria-hidden="true" />
                    <strong>Round {proposal.round_number}</strong>
                    <span>{readableStatus(proposal.status)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
