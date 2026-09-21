import { useEffect, useState } from "react";
import styles from "./SupervisorDashboard.module.css";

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

const API_BASE_URL = "https://projectsphere-39m1.onrender.com";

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

export default function SupervisorThesisReview({
  accessToken,
}: SupervisorThesisReviewProps) {
  const [theses, setTheses] = useState<Thesis[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(accessToken));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken) {
      setIsLoading(false);
      return;
    }

    let isCurrent = true;

    async function loadTheses() {
      try {
        const response = await fetch(`${API_BASE_URL}/theses/pending-review`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        const data = (await response.json()) as Thesis[] | { detail?: string };

        if (!response.ok) {
          throw new Error(
            getErrorMessage(data, "Unable to load pending theses."),
          );
        }

        if (isCurrent) {
          setTheses(data as Thesis[]);
        }
      } catch (loadError) {
        if (isCurrent) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load pending theses.",
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    void loadTheses();

    return () => {
      isCurrent = false;
    };
  }, [accessToken]);

  return (
    <div className={styles.supervisorContent}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>SUPERVISOR PORTAL</p>
          <h1>Thesis Reviews</h1>
          <p>Review final thesis manuscripts submitted by your groups.</p>
        </div>
      </div>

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

                <a
                  href={thesis.manuscript_url}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.primaryButton}
                >
                  View manuscript
                </a>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
