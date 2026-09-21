import styles from "./SupervisorDashboard.module.css";

type SupervisorProposalReviewProps = {
  onBack: () => void;
};

const proposals = [
  {
    group: "ProjectSphere",
    groupId: 9,
    submitted: "Today",
    title: "AI-Powered Capstone & Thesis Management System",
    topics: 3,
  },
  {
    group: "DataVision",
    groupId: 12,
    submitted: "Yesterday",
    title: "Student Performance Analytics Platform",
    topics: 2,
  },
];

export default function SupervisorProposalReview({
  onBack,
}: SupervisorProposalReviewProps) {
  return (
    <div className={styles.supervisorContent}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>SUPERVISOR PORTAL</p>
          <h1>Proposal Review</h1>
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

          <span className={styles.countBadge}>{proposals.length} pending</span>
        </div>

        <div className={styles.proposalList}>
          {proposals.map((proposal) => (
            <article className={styles.proposalCard} key={proposal.groupId}>
              <div>
                <p className={styles.proposalGroup}>
                  {proposal.group} · Group #{proposal.groupId}
                </p>

                <h3>{proposal.title}</h3>

                <p className={styles.proposalMeta}>
                  {proposal.topics} topic ideas · Submitted {proposal.submitted}
                </p>
              </div>

              <button
                type="button"
                className={styles.primaryButton}
                disabled
                title="Proposal review will be connected later"
              >
                Review proposal
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
