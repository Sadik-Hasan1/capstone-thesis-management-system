import { useRef, useState } from "react";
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
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const groupButtons = useRef(new Map<number, HTMLButtonElement>());

  const selectedGroup = groups.find((group) => group.id === selectedGroupId);

  function openGroup(groupId: number) {
    setSelectedGroupId(groupId);

    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "auto" });
    });
  }

  function backToGroups() {
    const previousId = selectedGroupId;
    setSelectedGroupId(null);

    requestAnimationFrame(() => {
      if (previousId !== null) {
        groupButtons.current.get(previousId)?.focus();
      }
    });
  }

  if (selectedGroup) {
    return (
      <div className={styles.supervisorContent}>
        <div className={styles.heading}>
          <div>
            <p className={styles.eyebrow}>MY GROUPS / GROUP DETAILS</p>

            <h1 ref={headingRef} tabIndex={-1}>
              {selectedGroup.name}
            </h1>

            <p>Group #{selectedGroup.id} · Group overview and submissions.</p>
          </div>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={backToGroups}
          >
            ← Back to my groups
          </button>
        </div>

        <p className={styles.previewNotice}>
          Sample group preview — these details are not loaded from your account.
        </p>

        <section className={styles.metricsGrid} aria-label="Group summary">
          <article className={styles.metricCard}>
            <span>Group ID</span>
            <strong>#{selectedGroup.id}</strong>
            <small>Sample group identifier</small>
          </article>

          <article className={styles.metricCard}>
            <span>Members</span>
            <strong>{selectedGroup.members}</strong>
            <small>Sample member count</small>
          </article>

          <article className={styles.metricCard}>
            <span>Group status</span>
            <strong>{selectedGroup.status}</strong>
            <small>Sample group status</small>
          </article>

          <article className={styles.metricCard}>
            <span>Proposal</span>
            <strong>{selectedGroup.proposal}</strong>
            <small>Sample proposal status</small>
          </article>
        </section>

        <div className={styles.groupsGrid}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <h2>Group Members</h2>
              <span className={styles.countBadge}>
                {selectedGroup.members} members
              </span>
            </div>

            <div className={styles.emptyState}>
              <strong>Member details not loaded</strong>
              <p>
                Member names, leader information, and contact details will
                appear when this group is connected.
              </p>
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <h2>Proposal Details</h2>
            </div>

            <div className={styles.emptyState}>
              <strong>{selectedGroup.proposal}</strong>
              <p>
                This is a sample status. Proposal topics, documents, and
                feedback are not loaded yet.
              </p>
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <h2>Tasks & Evidence</h2>
            </div>

            <div className={styles.emptyState}>
              <strong>Task details not loaded</strong>
              <p>
                Assigned tasks, deadlines, and submitted evidence will appear
                here when connected.
              </p>
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <h2>Final Thesis</h2>
            </div>

            <div className={styles.emptyState}>
              <strong>Thesis details not loaded</strong>
              <p>
                The group's thesis document and review status will appear here
                when connected.
              </p>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.supervisorContent}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>SUPERVISOR PORTAL</p>
          <h1>My Groups</h1>
          <p>View and explore your group workspace.</p>
        </div>

        <button
          type="button"
          className={styles.secondaryButton}
          onClick={onBack}
        >
          ← Back to dashboard
        </button>
      </div>

      <p className={styles.previewNotice}>
        UI preview — the two groups below are sample data, not your live
        assignments.
      </p>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>ASSIGNMENTS PREVIEW</p>
            <h2>Assigned Groups</h2>
          </div>

          <span className={styles.countBadge}>
            {groups.length} sample groups
          </span>
        </div>

        <div className={styles.groupsGrid}>
          {groups.map((group) => (
            <article className={styles.groupCard} key={group.id}>
              <div className={styles.groupCardTop}>
                <span className={styles.groupInitials} aria-hidden="true">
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
                ref={(element) => {
                  if (element) {
                    groupButtons.current.set(group.id, element);
                  } else {
                    groupButtons.current.delete(group.id);
                  }
                }}
                type="button"
                className={styles.primaryButton}
                onClick={() => openGroup(group.id)}
                aria-label={`View details for ${group.name}`}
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
