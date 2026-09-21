import styles from "./SupervisorDashboard.module.css";

type SupervisorGroupsProps = {
  onBack: () => void;
};

const groups = [
  {
    id: 9,
    name: "ProjectSphere",
    members: 3,
    proposal: "Pending review",
    status: "Active",
  },
  {
    id: 12,
    name: "DataVision",
    members: 2,
    proposal: "Approved",
    status: "Active",
  },
];

export default function SupervisorGroups({ onBack }: SupervisorGroupsProps) {
  return (
    <div className={styles.supervisorContent}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>SUPERVISOR PORTAL</p>
          <h1>My Groups</h1>
          <p>View the student groups currently assigned to you.</p>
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
            <p className={styles.eyebrow}>ASSIGNMENTS</p>
            <h2>Assigned Groups</h2>
          </div>

          <span className={styles.countBadge}>{groups.length} groups</span>
        </div>

        <div className={styles.groupsGrid}>
          {groups.map((group) => (
            <article className={styles.groupCard} key={group.id}>
              <div className={styles.groupCardTop}>
                <span className={styles.groupInitials}>
                  {group.name.slice(0, 2).toUpperCase()}
                </span>

                <div>
                  <h3>{group.name}</h3>
                  <p>Group #{group.id}</p>
                </div>
              </div>

              <div className={styles.groupInfo}>
                <div>
                  <span>Members</span>
                  <strong>{group.members}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong className={styles.activeText}>{group.status}</strong>
                </div>

                <div>
                  <span>Proposal</span>
                  <strong>{group.proposal}</strong>
                </div>
              </div>

              <button
                type="button"
                className={styles.primaryButton}
                disabled
                title="Group details will be connected later"
              >
                View group details
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
