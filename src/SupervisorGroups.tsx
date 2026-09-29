import { useEffect, useState } from "react";
import styles from "./SupervisorDashboard.module.css";
import { supervisorApiUrl } from "./lib/supervisorApi";

type SupervisorGroupsProps = {
  accessToken: string;
  onBack: () => void;
};

type GroupMember = {
  id: number;
  name: string;
  email: string;
};

type AssignedGroup = {
  id: number;
  name: string | null;
  join_code: string;
  leader_id: number;
  is_locked: boolean;
  members: GroupMember[];
};

export default function SupervisorGroups({
  accessToken,
  onBack,
}: SupervisorGroupsProps) {
  const [groups, setGroups] = useState<AssignedGroup[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(accessToken));
  const [error, setError] = useState("");
  const [expandedGroupId, setExpandedGroupId] = useState<number | null>(null);

  useEffect(() => {
    if (!accessToken) {
      setIsLoading(false);
      return;
    }

    let isCurrent = true;

    async function loadGroups() {
      try {
        const response = await fetch(supervisorApiUrl("/supervisors/me/groups"), {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        const data = (await response.json()) as
          | AssignedGroup[]
          | { detail?: string };

        if (!response.ok) {
          throw new Error(
            !Array.isArray(data) && data.detail
              ? data.detail
              : "Unable to load assigned groups.",
          );
        }

        if (isCurrent) {
          setGroups(data as AssignedGroup[]);
        }
      } catch (loadError) {
        if (isCurrent) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load assigned groups.",
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    void loadGroups();

    return () => {
      isCurrent = false;
    };
  }, [accessToken]);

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

          {!isLoading && !error && (
            <span className={styles.countBadge}>
              {groups.length} {groups.length === 1 ? "group" : "groups"}
            </span>
          )}
        </div>

        {!accessToken ? (
          <div className={styles.emptyState}>
            <strong>Supervisor sign-in required</strong>
            <p>
              Assigned groups will load when a real supervisor account signs in.
            </p>
          </div>
        ) : isLoading ? (
          <div className={styles.emptyState}>
            <strong>Loading assigned groups…</strong>
          </div>
        ) : error ? (
          <div className={styles.emptyState}>
            <strong>Could not load groups</strong>
            <p>{error}</p>
          </div>
        ) : groups.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>No groups assigned</strong>
            <p>Groups assigned to you will appear here.</p>
          </div>
        ) : (
          <div className={styles.groupsGrid}>
            {groups.map((group) => (
              <article className={styles.groupCard} key={group.id}>
                <div className={styles.groupCardTop}>
                  <span className={styles.groupInitials}>
                    {(group.name || "Group").slice(0, 2).toUpperCase()}
                  </span>

                  <div>
                    <h3>{group.name || "Untitled group"}</h3>
                    <p>Group #{group.id}</p>
                  </div>
                </div>

                <div className={styles.groupInfo}>
                  <div>
                    <span>Members</span>
                    <strong>{group.members.length}</strong>
                  </div>

                  <div>
                    <span>Status</span>
                    <strong className={styles.activeText}>
                      {group.is_locked ? "Locked" : "Open"}
                    </strong>
                  </div>

                  <div>
                    <span>Join code</span>
                    <strong>{group.join_code}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  className={styles.primaryButton}
                  aria-expanded={expandedGroupId === group.id}
                  onClick={() => setExpandedGroupId((current) =>
                    current === group.id ? null : group.id)}
                >
                  {expandedGroupId === group.id ? "Hide members" : "View members"}
                </button>
                {expandedGroupId === group.id && (
                  <div className={styles.reviewForm}>
                    {group.members.map((member) => (
                      <div key={member.id} className={styles.groupInfo}>
                        <div><span>{member.id === group.leader_id ? "Group leader" : "Member"}</span>
                          <strong>{member.name}</strong><small>{member.email}</small></div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
