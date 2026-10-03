import { useEffect, useState } from "react";
import styles from "./SupervisorDashboard.module.css";
import { supervisorRequest } from "./lib/supervisorApi";
import OverviewSpotlight from "./OverviewSpotlight";

type Props = {
  accessToken: string;
  firstName: string;
  onNavigate: (page: "groups" | "proposals" | "tasks" | "thesis") => void;
};
type Group = { id: number };
type Proposal = { id: number; group_id: number; round_number: number; status: string };
type Thesis = { id: number };
type Summary = { groups: number | null; proposals: number | null; theses: number | null };

export default function SupervisorOverview({ accessToken, firstName, onNavigate }: Props) {
  const [summary, setSummary] = useState<Summary>({ groups: null, proposals: null, theses: null });
  const [recent, setRecent] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [overviewRetry, setOverviewRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setError("");
      const results = await Promise.allSettled([
        supervisorRequest<Group[]>("/supervisors/me/groups", accessToken, { signal: controller.signal }),
        supervisorRequest<Proposal[]>("/proposals/pending-review", accessToken, { signal: controller.signal }),
        supervisorRequest<Thesis[]>("/theses/pending-review", accessToken, { signal: controller.signal }),
      ]);
      if (controller.signal.aborted) return;
      const [groups, proposals, theses] = results;
      setSummary({
        groups: groups.status === "fulfilled" && Array.isArray(groups.value) ? groups.value.length : null,
        proposals: proposals.status === "fulfilled" && Array.isArray(proposals.value) ? proposals.value.length : null,
        theses: theses.status === "fulfilled" && Array.isArray(theses.value) ? theses.value.length : null,
      });
      setRecent(proposals.status === "fulfilled" && Array.isArray(proposals.value)
        ? proposals.value.slice(0, 3) : []);
      if (results.some((result) => result.status === "rejected" || !Array.isArray(result.value))) {
        setError("Some workspace data could not be loaded. Open a section to see its error.");
      }
      setLoading(false);
    }
    void load();
    return () => controller.abort();
  }, [accessToken, overviewRetry]);

  const focus = loading
    ? { title: "Loading review queues", description: "Checking proposals and final documents.",
        label: "Review proposals", page: "proposals" as const }
    : summary.proposals !== null && summary.proposals > 0
      ? { title: `${summary.proposals} ${summary.proposals === 1 ? "proposal" : "proposals"} awaiting review`,
          description: "Open the review queue and respond to your groups.",
          label: "Review proposals", page: "proposals" as const }
      : summary.theses !== null && summary.theses > 0
        ? { title: `${summary.theses} final ${summary.theses === 1 ? "document" : "documents"} awaiting review`,
            description: "Open thesis review to check the submitted documents.",
            label: "Review documents", page: "thesis" as const }
        : summary.proposals === null || summary.theses === null
          ? { title: "Review status unavailable", description: "Open a review section to check its latest status.",
              label: "Open proposal reviews", page: "proposals" as const }
          : { title: summary.groups === 0 ? "No groups assigned yet" : "Review your assigned groups",
              description: "The proposal and final document queues are clear.",
              label: "View my groups", page: "groups" as const };

  return (
    <>
      <div className={styles.heading}>
        <div><h1>Welcome back, {firstName}!</h1>
          <p>Review proposals, manage assigned groups, and track student work.</p></div>
      </div>
      <OverviewSpotlight
        portal="supervisor"
        eyebrow="Review workspace"
        title={focus.title}
        description={focus.description}
        primaryLabel={focus.label}
        onPrimary={() => onNavigate(focus.page)}
        secondaryLabel={focus.page === "groups" ? "Review proposals" : "View my groups"}
        onSecondary={() => onNavigate(focus.page === "groups" ? "proposals" : "groups")}
      />
      {error && (
        <div className={`${styles.reviewError} ${styles.overviewError}`} role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <span>{error}</span>
          <button type="button" className={styles.secondaryButton} onClick={() => setOverviewRetry(value => value + 1)}>
            Retry overview
          </button>
        </div>
      )}
      <section className={styles.metricsGrid} aria-label="Workspace summary">
        {([
          ["Assigned Groups", "groups", "Your assigned student groups"],
          ["Pending Proposals", "proposals", "Proposals waiting for review"],
          ["Thesis Reviews", "theses", "Final documents to review"],
        ] as const).map(([label, key, description]) => (
          <article className={styles.metricCard} key={key}>
            <span>{label}</span><strong>{loading ? "…" : (summary[key] ?? "—")}</strong>
            <small>{description}</small>
          </article>
        ))}
      </section>
      <section className={styles.panel}>
        <div className={styles.panelHeader}><h2>Pending Proposal Reviews</h2>
          <button type="button" className={styles.secondaryButton} onClick={() => onNavigate("proposals")}>
            View all</button></div>
        {loading ? <div className={styles.emptyState}><strong>Loading proposals…</strong></div> :
          summary.proposals === null ? <div className={styles.emptyState} role="alert">
            <strong>Could not load proposals</strong>
            <p>Use Retry overview above to load the queue again.</p></div> :
          recent.length === 0 ? <div className={styles.emptyState}>
            <strong>No proposals awaiting review</strong>
            <p>New proposals from assigned groups will appear here.</p></div> :
          <div className={styles.taskList}>
            {recent.map((proposal) => (
              <article className={styles.taskCard} key={proposal.id}>
                <div><h3>Group #{proposal.group_id}</h3>
                  <p>Round {proposal.round_number} · {proposal.status}</p></div>
                <button type="button" className={styles.secondaryButton}
                  onClick={() => onNavigate("proposals")}>Review</button>
              </article>
            ))}
          </div>}
      </section>
    </>
  );
}
