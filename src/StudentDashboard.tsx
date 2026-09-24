import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { MyGroup } from "./lib/groups";
import {
  getSupervisors,
  setInterestedArea,
  SupervisorApiError,
  type Supervisor,
} from "./lib/supervisors";
import styles from "./StudentDashboard.module.css";
import StudentSettings from "./StudentSettings";
import { ProposalApiError, submitProposal } from "./lib/proposals";
import {
  createGroup,
  getMyGroup,
  GroupApiError,
  submitSupervisorPreferences,
  joinGroup,
  leaveGroup,
  lockGroup,
  regenerateJoinCode,
  updateGroupName,
} from "./lib/groups";

type StudentDashboardProps = {
  name: string;
  accessToken: string;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onSignOut: () => void;
};

type IconName =
  | "dashboard"
  | "group"
  | "supervisor"
  | "research"
  | "more"
  | "proposal"
  | "progress"
  | "tasks"
  | "calendar"
  | "search"
  | "bell"
  | "chat"
  | "sun"
  | "moon";
function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    group: (
      <>
        <circle cx="9" cy="7" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3" />
        <path d="M16 4a3 3 0 0 1 0 6M21 21v-3a6 6 0 0 0-4-5.65" />
      </>
    ),
    supervisor: (
      <>
        <path d="m2 9 10-5 10 5-10 5-10-5Z" />
        <path d="M6 11v6c4 3 8 3 12 0v-6M22 9v7" />
      </>
    ),
    research: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
        <path d="M8 11h6M11 8v6" />
      </>
    ),
    more: (
      <>
        <circle cx="5" cy="12" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
      </>
    ),
    proposal: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h6" />
      </>
    ),
    progress: (
      <>
        <path d="M4 20v-5M9 20v-8M14 20v-5M19 20V8" />
        <path d="m3 10 6-6 5 5 7-7" />
      </>
    ),
    tasks: (
      <>
        <path d="M4 5h15M4 12h10M4 19h8" />
        <path d="m16 18 3 3 4-5" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 11h18M8 15h.01M12 15h.01M16 15h.01M8 18h.01M12 18h.01" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    chat: (
      <>
        <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" />
        <path d="M8 10h.01M12 10h.01M16 10h.01" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" />
      </>
    ),
    moon: <path d="M21 12.8A9 9 0 0 1 11.2 3 9 9 0 1 0 21 12.8Z" />,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

type GroupLoadResult =
  | { status: "success"; accessToken: string; group: MyGroup }
  | { status: "error"; accessToken: string; error: GroupApiError };

function MyGroupCard({
  accessToken,
  onSignOut,
}: Pick<StudentDashboardProps, "accessToken" | "onSignOut">) {
  const [outcome, setOutcome] = useState<GroupLoadResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [isLeaveGroupModalOpen, setIsLeaveGroupModalOpen] = useState(false);
  const [isLeavingGroup, setIsLeavingGroup] = useState(false);
  const [leaveGroupError, setLeaveGroupError] = useState("");

  // A changed session must not display the previous session's group.
  const result = outcome?.accessToken === accessToken ? outcome : null;
  const isLoading = result === null;

  useEffect(() => {
    const controller = new AbortController();

    getMyGroup(accessToken, controller.signal).then(
      (group) => {
        if (!controller.signal.aborted) {
          setOutcome({ status: "success", accessToken, group });
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setOutcome({
            status: "error",
            accessToken,
            error:
              error instanceof GroupApiError
                ? error
                : new GroupApiError(
                    "Unable to load your group. Please try again.",
                  ),
          });
        }
      },
    );

    return () => controller.abort();
  }, [accessToken, attempt]);

  function retry() {
    if (isLoading) return;
    setOutcome(null);
    setAttempt((previous) => previous + 1);
  }

  async function confirmLeaveGroup() {
    if (isLeavingGroup) return;

    setIsLeavingGroup(true);
    setLeaveGroupError("");

    try {
      await leaveGroup(accessToken);

      setIsLeaveGroupModalOpen(false);
      setOutcome(null);
      setAttempt((previous) => previous + 1);
    } catch (error) {
      setLeaveGroupError(
        error instanceof GroupApiError
          ? error.message
          : "Unable to leave the group. Please try again.",
      );
    } finally {
      setIsLeavingGroup(false);
    }
  }
  return (
    <section
      className={styles.statCard}
      data-dashboard-search="My Group"
      tabIndex={-1}
      aria-labelledby="my-group-heading"
      aria-busy={isLoading}
    >
      <div className={styles.statHeader}>
        <h2 id="my-group-heading" className={styles.statLabel}>
          My Group
        </h2>
        <span className={styles.statIcon}>
          <Icon name="group" />
        </span>
      </div>

      {isLoading && (
        <p className={styles.groupLoading} role="status">
          <span className={styles.groupSpinner} aria-hidden="true" />
          Loading your group…
        </p>
      )}

      {result?.status === "success" && (
        <>
          <div role="status">
            <p className={styles.statValue}>
              {result.group.name?.trim() || "Unnamed group"}
            </p>

            <p className={styles.statDescription}>
              {result.group.members.length}{" "}
              {result.group.members.length === 1 ? "member" : "members"}
            </p>

            <div className={styles.groupMeta}>
              <span>Group #{result.group.id}</span>
              <span className={styles.groupLockStatus}>
                {result.group.is_locked ? "Locked" : "Not locked"}
              </span>
            </div>

            {!result.group.is_locked && (
              <button
                type="button"
                className={styles.leaveGroupButton}
                onClick={() => setIsLeaveGroupModalOpen(true)}
              >
                Leave Group
              </button>
            )}
          </div>

          {isLeaveGroupModalOpen && (
            <div
              className={styles.modalBackdrop}
              role="presentation"
              onMouseDown={() => {
                if (!isLeavingGroup) {
                  setIsLeaveGroupModalOpen(false);
                  setLeaveGroupError("");
                }
              }}
            >
              <section
                className={styles.confirmModal}
                role="dialog"
                aria-modal="true"
                aria-labelledby="leave-group-title"
                onMouseDown={(event) => event.stopPropagation()}
              >
                <div className={styles.modalIcon} aria-hidden="true">
                  !
                </div>

                <h2 id="leave-group-title">Leave this group?</h2>

                <p>
                  You will no longer be a member of this group. This action
                  cannot be undone from this screen.
                </p>

                {leaveGroupError && (
                  <p className={styles.modalError} role="alert">
                    {leaveGroupError}
                  </p>
                )}

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.modalCancelButton}
                    onClick={() => {
                      setIsLeaveGroupModalOpen(false);
                      setLeaveGroupError("");
                    }}
                    disabled={isLeavingGroup}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className={styles.modalConfirmButton}
                    onClick={confirmLeaveGroup}
                    disabled={isLeavingGroup}
                  >
                    {isLeavingGroup ? "Leaving..." : "Confirm Leave Group"}
                  </button>
                </div>
              </section>
            </div>
          )}
        </>
      )}

      {result?.status === "error" && (
        <>
          <p className={styles.statValue}>
            {result.error.status === 404 ? "No group yet" : "Unable to load"}
          </p>
          <p
            className={styles.groupError}
            role={result.error.status === 404 ? "status" : "alert"}
          >
            {result.error.status === 404
              ? "You are not in a group yet. Open My Group to create or join one."
              : result.error.message}
          </p>
          {result.error.status !== null && result.error.status !== 404 && (
            <p className={styles.groupResponseCode}>
              HTTP {result.error.status}
            </p>
          )}
          <button
            type="button"
            className={styles.groupRetryButton}
            onClick={result.error.status === 401 ? onSignOut : retry}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {result.error.status === 401 ? (
                <path d="m12 5-7 7 7 7M5 12h14" />
              ) : (
                <>
                  <path d="M20 4v6h-6" />
                  <path d="M20 10a8 8 0 1 0 .1 4" />
                </>
              )}
            </svg>
            {result.error.status === 401 ? "Back to sign in" : "Retry"}
          </button>
        </>
      )}
    </section>
  );
}
function MyGroupPage({
  accessToken,
  onSignOut,
  children,
}: Pick<StudentDashboardProps, "accessToken" | "onSignOut"> & {
  children: ReactNode;
}) {
  const [outcome, setOutcome] = useState<GroupLoadResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [isEditingGroupName, setIsEditingGroupName] = useState(false);
  const [editedGroupName, setEditedGroupName] = useState("");
  const [isSavingGroupName, setIsSavingGroupName] = useState(false);
  const [groupNameError, setGroupNameError] = useState("");
  const [isRegenerateCodeModalOpen, setIsRegenerateCodeModalOpen] =
    useState(false);
  const [isRegeneratingCode, setIsRegeneratingCode] = useState(false);
  const [regenerateCodeError, setRegenerateCodeError] = useState("");
  const [isLockGroupModalOpen, setIsLockGroupModalOpen] = useState(false);
  const [isLockingGroup, setIsLockingGroup] = useState(false);
  const [lockGroupError, setLockGroupError] = useState("");
  const result = outcome?.accessToken === accessToken ? outcome : null;
  const isLoading = result === null;

  useEffect(() => {
    const controller = new AbortController();

    getMyGroup(accessToken, controller.signal).then(
      (group) => {
        if (!controller.signal.aborted) {
          setOutcome({ status: "success", accessToken, group });
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setOutcome({
            status: "error",
            accessToken,
            error:
              error instanceof GroupApiError
                ? error
                : new GroupApiError(
                    "Unable to load your group. Please try again.",
                  ),
          });
        }
      },
    );

    return () => controller.abort();
  }, [accessToken, attempt]);

  function retry() {
    setOutcome(null);
    setAttempt((previous) => previous + 1);
  }
  async function handleSaveGroupName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSavingGroupName) return;

    setIsSavingGroupName(true);
    setGroupNameError("");

    try {
      await updateGroupName(accessToken, editedGroupName);

      setIsEditingGroupName(false);
      setOutcome(null);
      setAttempt((previous) => previous + 1);
    } catch (error) {
      setGroupNameError(
        error instanceof GroupApiError
          ? error.message
          : "Unable to update the group name. Please try again.",
      );
    } finally {
      setIsSavingGroupName(false);
    }
  }
  async function confirmRegenerateJoinCode() {
    if (isRegeneratingCode) return;

    setIsRegeneratingCode(true);
    setRegenerateCodeError("");

    try {
      await regenerateJoinCode(accessToken);

      setIsRegenerateCodeModalOpen(false);
      setOutcome(null);
      setAttempt((previous) => previous + 1);
    } catch (error) {
      setRegenerateCodeError(
        error instanceof GroupApiError
          ? error.message
          : "Unable to generate a new join code. Please try again.",
      );
    } finally {
      setIsRegeneratingCode(false);
    }
  }
  async function confirmLockGroup() {
    if (isLockingGroup) return;

    setIsLockingGroup(true);
    setLockGroupError("");

    try {
      await lockGroup(accessToken);

      setIsLockGroupModalOpen(false);
      setOutcome(null);
      setAttempt((previous) => previous + 1);
    } catch (error) {
      setLockGroupError(
        error instanceof GroupApiError
          ? error.message
          : "Unable to lock the group. Please try again.",
      );
    } finally {
      setIsLockingGroup(false);
    }
  }
  if (isLoading) {
    return (
      <>
        <div className={styles.headingRow}>
          <div>
            <h1 className={styles.title}>My Group</h1>
            <p className={styles.subtitle}>Loading your group details…</p>
          </div>
        </div>

        <section className={styles.panel} aria-busy="true">
          <p className={styles.groupLoading} role="status">
            <span className={styles.groupSpinner} aria-hidden="true" />
            Loading your group…
          </p>
        </section>
      </>
    );
  }

  if (result?.status === "error") {
    if (result.error.status === 404) {
      return <>{children}</>;
    }

    return (
      <>
        <div className={styles.headingRow}>
          <div>
            <h1 className={styles.title}>My Group</h1>
            <p className={styles.subtitle}>
              We could not load your group details.
            </p>
          </div>
        </div>

        <section className={styles.panel}>
          <p className={styles.groupError} role="alert">
            {result.error.message}
          </p>

          <button
            type="button"
            className={styles.groupRetryButton}
            onClick={result.error.status === 401 ? onSignOut : retry}
          >
            {result.error.status === 401 ? "Back to sign in" : "Retry"}
          </button>
        </section>
      </>
    );
  }

  const group = result?.group;

  if (!group) {
    return null;
  }

  const leader = group.members.find((member) => member.id === group.leader_id);

  return (
    <>
      <div className={styles.headingRow}>
        <div>
          <h1 className={styles.title}>My Group</h1>
          <p className={styles.subtitle}>
            Manage your capstone or thesis team.
          </p>
        </div>

        <span className={styles.groupStatusPill}>
          {group.is_locked ? "Locked" : "Open for members"}
        </span>
      </div>

      <div className={styles.groupPageLayout}>
        <section className={styles.groupSummaryCard}>
          <div className={styles.groupSummaryPrimary}>
            <span className={styles.groupMetaLabel}>Group name</span>

            {isEditingGroupName ? (
              <form
                className={styles.groupNameForm}
                onSubmit={handleSaveGroupName}
              >
                <label htmlFor="group-name" className={styles.srOnly}>
                  Group name
                </label>

                <input
                  id="group-name"
                  type="text"
                  className={styles.groupNameInput}
                  value={editedGroupName}
                  onChange={(event) => setEditedGroupName(event.target.value)}
                  placeholder="Enter group name"
                  maxLength={80}
                  disabled={isSavingGroupName}
                  required
                  autoFocus
                />

                <div className={styles.groupNameActions}>
                  <button
                    type="button"
                    className={styles.groupNameCancel}
                    onClick={() => {
                      setIsEditingGroupName(false);
                      setGroupNameError("");
                    }}
                    disabled={isSavingGroupName}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className={styles.groupNameSave}
                    disabled={isSavingGroupName}
                  >
                    {isSavingGroupName ? "Saving…" : "Save"}
                  </button>
                </div>

                {groupNameError && (
                  <p className={styles.groupError} role="alert">
                    {groupNameError}
                  </p>
                )}
              </form>
            ) : (
              <div className={styles.groupNameRow}>
                <p className={styles.groupName}>
                  {group.name?.trim() || "Unnamed group"}
                </p>

                {!group.is_locked && (
                  <button
                    type="button"
                    className={styles.editGroupNameButton}
                    onClick={() => {
                      setEditedGroupName(group.name?.trim() || "");
                      setGroupNameError("");
                      setIsEditingGroupName(true);
                    }}
                  >
                    Rename group
                  </button>
                )}
              </div>
            )}

            <p className={styles.groupMemberCount}>
              {group.members.length} of 3 members · Group leader:{" "}
              {leader?.name || "Not available"}
            </p>
          </div>

          <div className={styles.groupJoinCodeBlock}>
            <span className={styles.groupMetaLabel}>Join code</span>

            <div className={styles.groupJoinCodeRow}>
              <strong className={styles.groupJoinCode}>
                {group.join_code}
              </strong>

              <button
                type="button"
                className={styles.copyJoinCodeButton}
                onClick={() => {
                  if (navigator.clipboard) {
                    void navigator.clipboard.writeText(group.join_code);
                  }
                }}
                aria-label="Copy join code"
                title="Copy join code"
              >
                ⧉
              </button>

              {!group.is_locked && (
                <button
                  type="button"
                  className={styles.regenerateCodeButton}
                  onClick={() => {
                    setRegenerateCodeError("");
                    setIsRegenerateCodeModalOpen(true);
                  }}
                >
                  New code
                </button>
              )}
            </div>
          </div>
        </section>

        <div className={styles.groupLowerGrid}>
          <section className={`${styles.panel} ${styles.groupMembersPanel}`}>
            <div className={styles.groupPanelHeader}>
              <h2 className={styles.panelTitle}>Group Members</h2>
              <span className={styles.memberTotal}>
                {group.members.length} / 3
              </span>
            </div>

            <div className={styles.memberList}>
              {group.members.map((member) => (
                <div className={styles.memberRow} key={member.id}>
                  <span className={styles.memberInitials}>
                    {member.name
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")
                      .toUpperCase()}
                  </span>

                  <span className={styles.memberIdentity}>
                    <strong>{member.name}</strong>
                    <small>{member.email}</small>
                  </span>

                  {member.id === group.leader_id && (
                    <span className={styles.leaderBadge}>Leader</span>
                  )}
                </div>
              ))}
            </div>

            {!group.is_locked && (
              <p className={styles.groupInviteHint}>
                Share your join code to invite up to{" "}
                {Math.max(0, 3 - group.members.length)} teammates.
              </p>
            )}
          </section>

          <section className={`${styles.panel} ${styles.groupStatusPanel}`}>
            <h2 className={styles.panelTitle}>Group Status</h2>

            <p className={styles.groupStatusValue}>
              {group.is_locked ? "Locked" : "Open for members"}
            </p>

            <p className={styles.groupStatusDescription}>
              {group.is_locked
                ? "Your group is locked and ready for the supervisor preference process."
                : "Lock your group only after all teammates have joined."}
            </p>

            {!group.is_locked && (
              <button
                type="button"
                className={styles.lockGroupButton}
                onClick={() => {
                  setLockGroupError("");
                  setIsLockGroupModalOpen(true);
                }}
              >
                Lock Group
              </button>
            )}
          </section>
        </div>
      </div>
      {isRegenerateCodeModalOpen && (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onMouseDown={() => {
            if (!isRegeneratingCode) {
              setIsRegenerateCodeModalOpen(false);
              setRegenerateCodeError("");
            }
          }}
        >
          <section
            className={styles.confirmModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="regenerate-code-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className={styles.modalIcon} aria-hidden="true">
              !
            </div>

            <h2 id="regenerate-code-title">Generate a new join code?</h2>

            <p>
              Your current join code will stop working immediately. Share the
              new code only with teammates you want to invite.
            </p>

            {regenerateCodeError && (
              <p className={styles.modalError} role="alert">
                {regenerateCodeError}
              </p>
            )}

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.modalCancelButton}
                onClick={() => {
                  setIsRegenerateCodeModalOpen(false);
                  setRegenerateCodeError("");
                }}
                disabled={isRegeneratingCode}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.modalConfirmButton}
                onClick={confirmRegenerateJoinCode}
                disabled={isRegeneratingCode}
              >
                {isRegeneratingCode ? "Generating…" : "Generate new code"}
              </button>
            </div>
          </section>
        </div>
      )}

      {isLockGroupModalOpen && (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onMouseDown={() => {
            if (!isLockingGroup) {
              setIsLockGroupModalOpen(false);
              setLockGroupError("");
            }
          }}
        >
          <section
            className={styles.confirmModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="lock-group-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className={styles.modalIcon} aria-hidden="true">
              !
            </div>

            <h2 id="lock-group-title">Lock this group?</h2>

            <p>
              Members will no longer be able to join or leave this group after
              it is locked.
            </p>

            {lockGroupError && (
              <p className={styles.modalError} role="alert">
                {lockGroupError}
              </p>
            )}

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.modalCancelButton}
                onClick={() => {
                  setIsLockGroupModalOpen(false);
                  setLockGroupError("");
                }}
                disabled={isLockingGroup}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.lockGroupConfirmButton}
                onClick={confirmLockGroup}
                disabled={isLockingGroup}
              >
                {isLockingGroup ? "Locking…" : "Confirm lock group"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
type SupervisorLoadResult =
  | { status: "success"; supervisors: Supervisor[] }
  | { status: "error"; error: SupervisorApiError };

function SupervisorPage({
  accessToken,
  onSignOut,
}: Pick<StudentDashboardProps, "accessToken" | "onSignOut">) {
  const [outcome, setOutcome] = useState<SupervisorLoadResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [selectedResearchArea, setSelectedResearchArea] = useState("All areas");
  const [selectedSupervisorIds, setSelectedSupervisorIds] = useState<number[]>(
    [],
  );
  const [isSavingResearchArea, setIsSavingResearchArea] = useState(false);
  const [researchAreaMessage, setResearchAreaMessage] = useState("");

  useEffect(() => {
    let isCurrent = true;

    getSupervisors(
      accessToken,
      selectedResearchArea === "All areas" ? undefined : selectedResearchArea,
    ).then(
      (supervisors) => {
        if (isCurrent) {
          setOutcome({ status: "success", supervisors });
        }
      },
      (error: unknown) => {
        if (isCurrent) {
          setOutcome({
            status: "error",
            error:
              error instanceof SupervisorApiError
                ? error
                : new SupervisorApiError(
                    "Unable to load supervisors. Please try again.",
                  ),
          });
        }
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [accessToken, attempt, selectedResearchArea]);
  async function handleResearchAreaChange(area: string) {
    setSelectedResearchArea(area);
    setResearchAreaMessage("");

    if (area === "All areas") {
      return;
    }

    setIsSavingResearchArea(true);

    try {
      await setInterestedArea(accessToken, area);
      setResearchAreaMessage("Research area saved.");
    } catch (error) {
      setResearchAreaMessage(
        error instanceof SupervisorApiError
          ? error.message
          : "Unable to save research area.",
      );
    } finally {
      setIsSavingResearchArea(false);
    }
  }
  function toggleSupervisorSelection(supervisorId: number) {
    setSelectedSupervisorIds((previous) => {
      if (previous.includes(supervisorId)) {
        return previous.filter((id) => id !== supervisorId);
      }

      if (previous.length >= 3) {
        return previous;
      }

      return [...previous, supervisorId];
    });
  }

  function getSupervisorRank(supervisorId: number): number | null {
    const index = selectedSupervisorIds.indexOf(supervisorId);
    return index === -1 ? null : index + 1;
  }
  const [isSubmittingPreferences, setIsSubmittingPreferences] = useState(false);
  const [preferencesMessage, setPreferencesMessage] = useState("");

  async function handleSubmitPreferences() {
    if (selectedSupervisorIds.length !== 3 || isSubmittingPreferences) {
      return;
    }

    setIsSubmittingPreferences(true);
    setPreferencesMessage("");

    try {
      await submitSupervisorPreferences(accessToken, selectedSupervisorIds);
      setPreferencesMessage("Supervisor preferences submitted.");
    } catch (error) {
      setPreferencesMessage(
        error instanceof GroupApiError
          ? error.message
          : "Unable to submit supervisor preferences.",
      );
    } finally {
      setIsSubmittingPreferences(false);
    }
  }
  if (outcome === null) {
    return (
      <>
        <div className={styles.headingRow}>
          <div>
            <h1 className={styles.title}>Supervisor Preference</h1>
            <p className={styles.subtitle}>Loading available supervisors…</p>
          </div>
        </div>

        <section className={styles.panel} aria-busy="true">
          <p className={styles.groupLoading} role="status">
            <span className={styles.groupSpinner} aria-hidden="true" />
            Loading supervisors…
          </p>
        </section>
      </>
    );
  }

  if (outcome.status === "error") {
    return (
      <>
        <div className={styles.headingRow}>
          <div>
            <h1 className={styles.title}>Supervisor Preference</h1>
            <p className={styles.subtitle}>
              We could not load available supervisors.
            </p>
          </div>
        </div>

        <section className={styles.panel}>
          <p className={styles.groupError} role="alert">
            {outcome.error.message}
          </p>

          <button
            type="button"
            className={styles.groupRetryButton}
            onClick={
              outcome.error.status === 401
                ? onSignOut
                : () => {
                    setOutcome(null);
                    setAttempt((previous) => previous + 1);
                  }
            }
          >
            {outcome.error.status === 401 ? "Back to sign in" : "Retry"}
          </button>
        </section>
      </>
    );
  }

  return (
    <>
      <div className={styles.headingRow}>
        <div>
          <h1 className={styles.title}>Supervisor Preference</h1>
          <p className={styles.subtitle}>
            Browse supervisors before ranking your three choices.
          </p>
        </div>
      </div>

      <section className={`${styles.panel} ${styles.researchAreaPanel}`}>
        <div className={styles.researchAreaField}>
          <label htmlFor="research-area" className={styles.researchAreaLabel}>
            Research area
          </label>

          <select
            id="research-area"
            className={styles.researchAreaSelect}
            value={selectedResearchArea}
            onChange={(event) => {
              void handleResearchAreaChange(event.target.value);
            }}
            disabled={isSavingResearchArea}
          >
            <option value="All areas">All areas</option>
            <option value="Artificial Intelligence">
              Artificial Intelligence
            </option>
            <option value="Data Science">Data Science</option>
            <option value="Software Engineering">Software Engineering</option>
            <option value="Computer Networks">Computer Networks</option>
          </select>
          {researchAreaMessage && (
            <small className={styles.researchAreaMessage} role="status">
              {researchAreaMessage}
            </small>
          )}
        </div>
      </section>

      <section className={styles.panel}>
        <h2 className={styles.panelTitle}>Available Supervisors</h2>

        {outcome.supervisors.length === 0 ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyTitle}>No supervisors available</p>
            <p className={styles.emptyDescription}>
              Try again later or choose a different research area.
            </p>
          </div>
        ) : (
          <div className={styles.supervisorGrid}>
            {outcome.supervisors.map((supervisor) => {
              const availableSlots = Math.max(
                0,
                supervisor.capacity - supervisor.current_load,
              );

              const rank = getSupervisorRank(supervisor.id);
              const isSelected = rank !== null;

              return (
                <article className={styles.supervisorCard} key={supervisor.id}>
                  <div className={styles.supervisorCardHeader}>
                    <span className={styles.supervisorInitials}>
                      {supervisor.name
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")
                        .toUpperCase()}
                    </span>

                    <span>
                      <strong>{supervisor.name}</strong>
                      <small>{supervisor.department}</small>
                    </span>
                  </div>

                  <p className={styles.supervisorArea}>
                    {supervisor.research_areas}
                  </p>

                  <div className={styles.supervisorCapacity}>
                    <span>
                      {supervisor.current_load}/{supervisor.capacity} groups
                    </span>

                    <strong>
                      {availableSlots} slot
                      {availableSlots === 1 ? "" : "s"} available
                    </strong>
                  </div>

                  <button
                    type="button"
                    className={
                      isSelected
                        ? styles.supervisorPreferenceRemove
                        : styles.supervisorPreferenceButton
                    }
                    onClick={() => toggleSupervisorSelection(supervisor.id)}
                    disabled={!isSelected && selectedSupervisorIds.length >= 3}
                  >
                    {isSelected
                      ? `Choice ${rank} · Remove`
                      : "Add to preferences"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
        {selectedSupervisorIds.length > 0 && (
          <p className={styles.researchAreaMessage}>
            {selectedSupervisorIds.length}/3 supervisors selected
          </p>
        )}

        <button
          type="button"
          className={styles.searchButton}
          onClick={() => void handleSubmitPreferences()}
          disabled={
            selectedSupervisorIds.length !== 3 || isSubmittingPreferences
          }
        >
          {isSubmittingPreferences ? "Submitting..." : "Submit preferences"}
        </button>

        {preferencesMessage && (
          <p className={styles.groupError} role="status">
            {preferencesMessage}
          </p>
        )}
      </section>
    </>
  );
}
const summaryCards: { title: string; icon: IconName }[] = [
  { title: "Supervisor", icon: "supervisor" },
  { title: "Proposal Status", icon: "proposal" },
  { title: "Overall Progress", icon: "progress" },
];

export default function StudentDashboard({
  name,
  accessToken,
  theme,
  onToggleTheme,
  onSignOut,
}: StudentDashboardProps) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [proposalTitle, setProposalTitle] = useState("");
  const [proposalFile, setProposalFile] = useState<File | null>(null);
  const [isSubmittingProposal, setIsSubmittingProposal] = useState(false);
  const [proposalMessage, setProposalMessage] = useState("");
  const [researchMenuOpen, setResearchMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [chatPanelOpen, setChatPanelOpen] = useState(false);
  const [activePage, setActivePage] = useState<
    | "dashboard"
    | "my-group"
    | "supervisor"
    | "proposal"
    | "final-thesis"
    | "evidence"
    | "progress"
    | "thesis-repository"
    | "tasks"
    | "settings"
  >("dashboard");
  const [profilePhoto, setProfilePhoto] = useState<string | null>(() => {
    try {
      return localStorage.getItem("projectsphere-profile-photo");
    } catch {
      return null;
    }
  });
  useEffect(() => {
    const syncProfilePhoto = () => {
      setProfilePhoto(localStorage.getItem("projectsphere-profile-photo"));
    };

    window.addEventListener(
      "projectsphere-profile-photo-updated",
      syncProfilePhoto,
    );

    return () => {
      window.removeEventListener(
        "projectsphere-profile-photo-updated",
        syncProfilePhoto,
      );
    };
  }, []);
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false);
  const [createGroupError, setCreateGroupError] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [isJoiningGroup, setIsJoiningGroup] = useState(false);
  const [joinGroupError, setJoinGroupError] = useState("");
  const [groupRefreshKey, setGroupRefreshKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMessage, setSearchMessage] = useState("");
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;

    function handleOutsideClick(event: PointerEvent) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [profileMenuOpen]);
  useEffect(() => {
    if (!moreMenuOpen && !researchMenuOpen && !notificationOpen) return;

    function handleMenuOutsideClick(event: PointerEvent) {
      const target = event.target as HTMLElement;

      if (!target.closest(`.${styles.moreMenuWrapper}`)) {
        setMoreMenuOpen(false);
        setNotificationOpen(false);
        setResearchMenuOpen(false);
      }
    }

    function handleMenuEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMoreMenuOpen(false);
        setNotificationOpen(false);
        setResearchMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleMenuOutsideClick);
    document.addEventListener("keydown", handleMenuEscape);

    return () => {
      document.removeEventListener("pointerdown", handleMenuOutsideClick);
      document.removeEventListener("keydown", handleMenuEscape);
    };
  }, [moreMenuOpen, researchMenuOpen, notificationOpen]);
  function handleDashboardSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      setSearchMessage("Type what you want to find.");
      return;
    }

    const pageMatches = [
      { keywords: ["dashboard", "home"], page: "dashboard" as const },
      { keywords: ["my group", "group"], page: "my-group" as const },
      { keywords: ["supervisor"], page: "supervisor" as const },
      {
        keywords: ["proposal", "research", "proposal status", "research area"],
        page: "proposal" as const,
      },
      {
        keywords: ["final thesis"],
        page: "final-thesis" as const,
      },
      {
        keywords: ["evidence", "evidence submission"],
        page: "evidence" as const,
      },
      {
        keywords: ["progress", "overall progress"],
        page: "progress" as const,
      },
      {
        keywords: ["task", "tasks", "pending tasks"],
        page: "tasks" as const,
      },
      {
        keywords: ["thesis repository", "repository"],
        page: "thesis-repository" as const,
      },
    ];

    const matchedPage = pageMatches.find((item) =>
      item.keywords.some(
        (keyword) => keyword.includes(query) || query.includes(keyword),
      ),
    );

    if (matchedPage) {
      setActivePage(matchedPage.page);
      setSearchQuery("");
      setSearchMessage("");
      return;
    }

    const searchableSections = Array.from(
      document.querySelectorAll<HTMLElement>("[data-dashboard-search]"),
    );

    const matchedSection = searchableSections.find((section) =>
      section.dataset.dashboardSearch?.toLowerCase().includes(query),
    );

    if (!matchedSection) {
      setSearchMessage("No matching dashboard section found.");
      return;
    }

    matchedSection.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    matchedSection.focus({ preventScroll: true });
    setSearchMessage("");
  }
  const firstName = name.trim().split(/\s+/)[0] || "Student";
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "S";
  async function confirmCreateGroup() {
    if (isCreatingGroup) return;

    setIsCreatingGroup(true);
    setCreateGroupError("");

    try {
      await createGroup(accessToken);

      setGroupRefreshKey((previous) => previous + 1);
      setIsCreateGroupModalOpen(false);
      setActivePage("dashboard");
    } catch (error) {
      setCreateGroupError(
        error instanceof GroupApiError
          ? error.message
          : "Unable to create group. Please try again.",
      );
    } finally {
      setIsCreatingGroup(false);
    }
  }
  async function handleJoinGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isJoiningGroup) return;

    setIsJoiningGroup(true);
    setJoinGroupError("");

    try {
      await joinGroup(accessToken, joinCode);

      setJoinCode("");
      setGroupRefreshKey((previous) => previous + 1);
      setActivePage("dashboard");
    } catch (error) {
      setJoinGroupError(
        error instanceof GroupApiError
          ? error.message
          : "Unable to join the group. Please try again.",
      );
    } finally {
      setIsJoiningGroup(false);
    }
  }
  async function handleProposalSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmittingProposal) return;

    if (!proposalTitle.trim()) {
      setProposalMessage("Please enter a proposal title.");
      return;
    }

    if (!proposalFile) {
      setProposalMessage("Please choose a proposal file.");
      return;
    }

    setIsSubmittingProposal(true);
    setProposalMessage("");

    try {
      await submitProposal(accessToken, proposalTitle, [proposalFile]);

      setProposalMessage("Proposal submitted successfully.");
      setProposalTitle("");
      setProposalFile(null);
    } catch (error) {
      setProposalMessage(
        error instanceof ProposalApiError
          ? error.message
          : "Unable to submit proposal.",
      );
    } finally {
      setIsSubmittingProposal(false);
    }
  }
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.navbar}>
          <button
            type="button"
            className={styles.brand}
            onClick={() => setActivePage("dashboard")}
            aria-label="Go to dashboard"
          >
            <span className={styles.logo}>
              <span className={styles.logoLetter}>P</span>
            </span>
            <span>ProjectSphere</span>
          </button>

          <nav className={styles.navigation} aria-label="Student navigation">
            <button
              type="button"
              className={styles.navItem}
              onClick={() => setActivePage("dashboard")}
              aria-current={activePage === "dashboard" ? "page" : undefined}
            >
              <Icon name="dashboard" size={18} />
              <span>Dashboard</span>
            </button>

            <button
              type="button"
              className={styles.navItem}
              onClick={() => setActivePage("my-group")}
              aria-current={activePage === "my-group" ? "page" : undefined}
            >
              <Icon name="group" size={18} />
              <span>My Group</span>
            </button>

            <button
              type="button"
              className={styles.navItem}
              onClick={() => setActivePage("supervisor")}
              aria-current={activePage === "supervisor" ? "page" : undefined}
            >
              <Icon name="supervisor" size={18} />
              <span>Supervisor</span>
            </button>

            <div className={styles.moreMenuWrapper}>
              <button
                type="button"
                className={styles.navItem}
                onClick={() => setResearchMenuOpen((previous) => !previous)}
                aria-expanded={researchMenuOpen}
                aria-haspopup="menu"
              >
                <Icon name="research" size={18} />
                <span>Research</span>

                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {researchMenuOpen && (
                <div className={styles.moreMenu} role="menu">
                  <button
                    type="button"
                    className={styles.moreMenuItem}
                    role="menuitem"
                    onClick={() => {
                      setActivePage("proposal");
                      setResearchMenuOpen(false);
                    }}
                  >
                    <Icon name="proposal" size={18} />
                    <span>Proposal</span>
                  </button>

                  <button
                    type="button"
                    className={styles.moreMenuItem}
                    role="menuitem"
                    onClick={() => {
                      setActivePage("final-thesis");
                      setResearchMenuOpen(false);
                    }}
                  >
                    <Icon name="supervisor" size={18} />
                    <span>Final Thesis</span>
                  </button>
                </div>
              )}
            </div>

            <div className={styles.moreMenuWrapper}>
              <button
                type="button"
                className={styles.navItem}
                onClick={() => setMoreMenuOpen((previous) => !previous)}
                aria-expanded={moreMenuOpen}
                aria-haspopup="menu"
              >
                <Icon name="more" size={18} />
                <span>More</span>

                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {moreMenuOpen && (
                <div className={styles.moreMenu} role="menu">
                  <button
                    type="button"
                    className={styles.moreMenuItem}
                    role="menuitem"
                    onClick={() => {
                      setActivePage("tasks");
                      setMoreMenuOpen(false);
                    }}
                  >
                    <Icon name="tasks" size={18} />
                    <span>Tasks</span>
                  </button>

                  <button
                    type="button"
                    className={styles.moreMenuItem}
                    role="menuitem"
                    onClick={() => {
                      setActivePage("evidence");
                      setMoreMenuOpen(false);
                    }}
                  >
                    <Icon name="proposal" size={18} />
                    <span>Evidence Submission</span>
                  </button>

                  <button
                    type="button"
                    className={styles.moreMenuItem}
                    role="menuitem"
                    onClick={() => {
                      setActivePage("progress");
                      setMoreMenuOpen(false);
                    }}
                  >
                    <Icon name="progress" size={18} />
                    <span>Progress</span>
                  </button>

                  <button
                    type="button"
                    className={styles.moreMenuItem}
                    role="menuitem"
                    onClick={() => {
                      setActivePage("thesis-repository");
                      setMoreMenuOpen(false);
                    }}
                  >
                    <Icon name="calendar" size={18} />
                    <span>Thesis Repository</span>
                  </button>
                </div>
              )}
            </div>
          </nav>
          <form
            className={styles.searchForm}
            role="search"
            onSubmit={handleDashboardSearch}
          >
            <Icon name="search" size={18} />

            <input
              type="search"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setSearchMessage("");
              }}
              placeholder="Search thesis papers, groups..."
              aria-label="Search thesis papers, groups, and supervisors"
              className={styles.searchInput}
            />

            <button
              type="button"
              className={styles.searchClear}
              aria-label="Clear search"
              onClick={() => {
                setSearchQuery("");
                setSearchMessage("");
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>

            <button
              type="submit"
              className={styles.searchButton}
              aria-label="Search"
            >
              <Icon name="search" size={17} />
            </button>

            <div className={styles.searchSuggestions}>
              <p>Quick access</p>

              <button
                type="button"
                onClick={() => {
                  setActivePage("my-group");
                  setSearchQuery("");
                }}
              >
                My Group
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePage("supervisor");
                  setSearchQuery("");
                }}
              >
                Supervisor
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePage("proposal");
                  setSearchQuery("");
                }}
              >
                Proposal & Research
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePage("tasks");
                  setSearchQuery("");
                }}
              >
                Tasks
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePage("progress");
                  setSearchQuery("");
                }}
              >
                Progress
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePage("thesis-repository");
                  setSearchQuery("");
                }}
              >
                Thesis Repository
              </button>
            </div>

            {searchMessage && (
              <span className={styles.searchMessage} role="status">
                {searchMessage}
              </span>
            )}
          </form>
          <div className={styles.actions}>
            <div className={styles.notificationWrapper}>
              <button
                type="button"
                className={`${styles.iconButton} ${styles.notificationButton}`}
                onClick={() => setNotificationOpen((previous) => !previous)}
                aria-label="Open notifications"
                aria-haspopup="menu"
                aria-expanded={notificationOpen}
                title="Notifications"
              >
                <Icon name="bell" size={20} />

                <span
                  className={styles.notificationBadge}
                  aria-label="No new notifications"
                >
                  0
                </span>
              </button>

              {notificationOpen && (
                <div className={styles.notificationMenu} role="menu">
                  <h3>Notifications</h3>
                  <p>No new notifications</p>
                </div>
              )}
            </div>

            <div className={styles.profileMenuWrapper} ref={profileMenuRef}>
              <button
                type="button"
                className={`${styles.iconButton} ${styles.avatar}`}
                onClick={() => setProfileMenuOpen((previous) => !previous)}
                aria-label={`Open profile menu for ${name}`}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                title={name}
              >
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt={`${name} profile`}
                    className={styles.avatarImage}
                  />
                ) : (
                  initials
                )}
              </button>

              {profileMenuOpen && (
                <div className={styles.profileMenu} role="menu">
                  <div className={styles.profileSummary}>
                    <span className={styles.profileAvatar}>
                      {profilePhoto ? (
                        <img
                          src={profilePhoto}
                          alt={`${name} profile`}
                          className={styles.avatarImage}
                        />
                      ) : (
                        initials
                      )}
                    </span>

                    <span className={styles.profileIdentity}>
                      <strong>{name}</strong>
                      <small>Student</small>
                    </span>
                  </div>

                  <div className={styles.profileDivider} />

                  <button
                    type="button"
                    className={styles.profileMenuItem}
                    role="menuitem"
                    onClick={() => {
                      setActivePage("settings");
                      setProfileMenuOpen(false);
                    }}
                  >
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21a8 8 0 0 1 16 0" />
                    </svg>
                    <span>My Profile</span>
                  </button>

                  <button
                    type="button"
                    className={styles.profileMenuItem}
                    role="menuitem"
                    onClick={() => {
                      onToggleTheme();
                      setProfileMenuOpen(false);
                    }}
                  >
                    <Icon name={theme === "dark" ? "sun" : "moon"} size={19} />
                    <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
                  </button>

                  <button
                    type="button"
                    className={styles.profileMenuItem}
                    role="menuitem"
                    onClick={() => {
                      setActivePage("settings");
                      setProfileMenuOpen(false);
                    }}
                  >
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21H9.6v-.1A1.7 1.7 0 0 0 8.55 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3V9.6h.1A1.7 1.7 0 0 0 4.6 8.55a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.1A1.7 1.7 0 0 0 15.45 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.2.38.4.65.6 1 .25.35.4.76.4 1.2V13h-.1A1.7 1.7 0 0 0 19.4 15Z" />
                    </svg>
                    <span>Settings</span>
                  </button>

                  <button
                    type="button"
                    className={styles.profileMenuItem}
                    role="menuitem"
                    onClick={() => {
                      setActivePage("settings");
                      setProfileMenuOpen(false);
                    }}
                  >
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="4" y="10" width="16" height="11" rx="2" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
                    </svg>
                    <span>Change password</span>
                  </button>

                  <div className={styles.profileDivider} />

                  <button
                    type="button"
                    className={`${styles.profileMenuItem} ${styles.signOutItem}`}
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onSignOut();
                    }}
                  >
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M9 4H4v16h5M9 12h12m-4-4 4 4-4 4" />
                    </svg>
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className={styles.content}>
          {activePage === "settings" ? (
            <StudentSettings
              name={name}
              theme={theme}
              onToggleTheme={onToggleTheme}
              profilePhoto={profilePhoto}
              onProfilePhotoChange={(photo) => {
                setProfilePhoto(photo);
                localStorage.setItem("projectsphere-profile-photo", photo);
              }}
              onBack={() => setActivePage("dashboard")}
            />
          ) : activePage === "my-group" ? (
            <MyGroupPage
              key={groupRefreshKey}
              accessToken={accessToken}
              onSignOut={onSignOut}
            >
              <div className={styles.headingRow}>
                <div>
                  <h1 className={styles.title}>My Group</h1>
                  <p className={styles.subtitle}>
                    Create a new group or join an existing group.
                  </p>
                </div>
              </div>

              <div className={styles.panelsGrid}>
                <section className={styles.panel}>
                  <h2 className={styles.panelTitle}>Create Group</h2>

                  <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>
                      <Icon name="group" size={36} />
                    </span>

                    <p className={styles.emptyTitle}>
                      Create your project group
                    </p>

                    <p className={styles.emptyDescription}>
                      Start a new capstone or thesis group and invite your
                      teammates.
                    </p>

                    <button
                      type="button"
                      className={styles.searchButton}
                      onClick={() => setIsCreateGroupModalOpen(true)}
                      disabled={isCreatingGroup}
                    >
                      {isCreatingGroup ? "Creating..." : "Create Group"}
                    </button>

                    {createGroupError && (
                      <p className={styles.groupError} role="alert">
                        {createGroupError}
                      </p>
                    )}
                  </div>
                </section>

                <section className={styles.panel}>
                  <h2 className={styles.panelTitle}>Join Group</h2>

                  <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>
                      <Icon name="group" size={36} />
                    </span>

                    <p className={styles.emptyTitle}>
                      Already have a join code?
                    </p>

                    <p className={styles.emptyDescription}>
                      Enter your group's join code to become a member.
                    </p>

                    <form
                      className={styles.joinGroupForm}
                      onSubmit={handleJoinGroup}
                    >
                      <label
                        htmlFor="group-join-code"
                        className={styles.srOnly}
                      >
                        Group join code
                      </label>

                      <input
                        id="group-join-code"
                        type="text"
                        className={styles.joinCodeInput}
                        value={joinCode}
                        onChange={(event) => setJoinCode(event.target.value)}
                        placeholder="Enter join code"
                        autoComplete="off"
                        disabled={isJoiningGroup}
                        required
                      />

                      <button
                        type="submit"
                        className={styles.joinGroupButton}
                        disabled={isJoiningGroup}
                      >
                        {isJoiningGroup ? "Joining..." : "Join Group"}
                      </button>
                    </form>

                    {joinGroupError && (
                      <p className={styles.groupError} role="alert">
                        {joinGroupError}
                      </p>
                    )}
                  </div>
                </section>
              </div>
            </MyGroupPage>
          ) : activePage === "supervisor" ? (
            <SupervisorPage accessToken={accessToken} onSignOut={onSignOut} />
          ) : activePage === "proposal" ? (
            <>
              <div className={styles.headingRow}>
                <div>
                  <h1 className={styles.title}>Proposal & Research</h1>
                  <p className={styles.subtitle}>
                    Manage your capstone or thesis proposal.
                  </p>
                </div>
              </div>

              <div className={styles.panelsGrid}>
                <section
                  className={styles.panel}
                  data-dashboard-search="Proposal"
                  tabIndex={-1}
                >
                  <h2 className={styles.panelTitle}>Proposal Status</h2>
                  <form
                    className={styles.proposalForm}
                    onSubmit={handleProposalSubmit}
                  >
                    <label htmlFor="proposal-title">Proposal title</label>

                    <input
                      id="proposal-title"
                      type="text"
                      className={styles.proposalInput}
                      placeholder="Enter your proposal title"
                      value={proposalTitle}
                      onChange={(event) => setProposalTitle(event.target.value)}
                      disabled={isSubmittingProposal}
                      required
                    />

                    <label htmlFor="proposal-abstract">Abstract</label>

                    <textarea
                      id="proposal-abstract"
                      className={styles.proposalTextarea}
                      placeholder="Write a short abstract"
                      rows={5}
                      disabled
                    />

                    <label htmlFor="proposal-file">Proposal document</label>

                    <input
                      id="proposal-file"
                      type="file"
                      className={styles.proposalFileInput}
                      accept=".pdf,.doc,.docx"
                      onChange={(event) =>
                        setProposalFile(event.target.files?.[0] ?? null)
                      }
                      disabled={isSubmittingProposal}
                      required
                    />

                    <button
                      type="submit"
                      className={styles.searchButton}
                      disabled={isSubmittingProposal}
                    >
                      {isSubmittingProposal
                        ? "Submitting..."
                        : "Submit proposal"}
                    </button>

                    {proposalMessage && (
                      <p className={styles.groupError} role="status">
                        {proposalMessage}
                      </p>
                    )}
                  </form>
                </section>

                <section
                  className={styles.panel}
                  data-dashboard-search="Research Area"
                  tabIndex={-1}
                >
                  <h2 className={styles.panelTitle}>Research Area</h2>

                  <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>
                      <Icon name="research" size={36} />
                    </span>

                    <p className={styles.emptyTitle}>Research information</p>

                    <p className={styles.emptyDescription}>
                      Your selected research area and proposal details will
                      appear here.
                    </p>
                  </div>
                </section>
              </div>
            </>
          ) : activePage === "final-thesis" ? (
            <>
              <div className={styles.headingRow}>
                <div>
                  <h1 className={styles.title}>Final Thesis</h1>
                  <p className={styles.subtitle}>
                    Submit and track your final thesis document.
                  </p>
                </div>
              </div>

              <div className={styles.panelsGrid}>
                <section
                  className={styles.panel}
                  data-dashboard-search="Final Thesis"
                  tabIndex={-1}
                >
                  <h2 className={styles.panelTitle}>Final Thesis Submission</h2>

                  <div className={styles.proposalForm}>
                    <label htmlFor="thesis-title">Thesis title</label>

                    <input
                      id="thesis-title"
                      type="text"
                      className={styles.proposalInput}
                      placeholder="Enter your final thesis title"
                      disabled
                    />

                    <label htmlFor="thesis-file">Final thesis document</label>

                    <input
                      id="thesis-file"
                      type="file"
                      className={styles.proposalFileInput}
                      accept=".pdf,.doc,.docx"
                      disabled
                    />

                    <button
                      type="button"
                      className={styles.searchButton}
                      disabled
                      title="Final thesis submission will be connected later"
                    >
                      Submit final thesis
                    </button>

                    <p className={styles.groupError} role="status">
                      Final thesis submission will be connected after backend
                      integration.
                    </p>
                  </div>
                </section>

                <section
                  className={styles.panel}
                  data-dashboard-search="Submission Status"
                  tabIndex={-1}
                >
                  <h2 className={styles.panelTitle}>Submission Status</h2>

                  <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>
                      <Icon name="proposal" size={36} />
                    </span>

                    <p className={styles.emptyTitle}>Not submitted</p>

                    <p className={styles.emptyDescription}>
                      Your final thesis review status will appear here.
                    </p>
                  </div>
                </section>
              </div>
            </>
          ) : activePage === "evidence" ? (
            <>
              <div className={styles.headingRow}>
                <div>
                  <h1 className={styles.title}>Evidence Submission</h1>
                  <p className={styles.subtitle}>
                    Upload evidence files for your capstone or thesis progress.
                  </p>
                </div>
              </div>

              <div className={styles.panelsGrid}>
                <section
                  className={styles.panel}
                  data-dashboard-search="Evidence Submission"
                  tabIndex={-1}
                >
                  <h2 className={styles.panelTitle}>Submit Evidence</h2>

                  <div className={styles.proposalForm}>
                    <label htmlFor="evidence-title">Evidence title</label>

                    <input
                      id="evidence-title"
                      type="text"
                      className={styles.proposalInput}
                      placeholder="Enter evidence title"
                      disabled
                    />

                    <label htmlFor="evidence-description">Description</label>

                    <textarea
                      id="evidence-description"
                      className={styles.proposalTextarea}
                      placeholder="Describe this evidence"
                      rows={5}
                      disabled
                    />

                    <label htmlFor="evidence-file">Upload evidence file</label>

                    <input
                      id="evidence-file"
                      type="file"
                      className={styles.proposalFileInput}
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                      disabled
                    />

                    <button
                      type="button"
                      className={styles.searchButton}
                      disabled
                      title="Evidence submission will be connected later"
                    >
                      Submit evidence
                    </button>

                    <p className={styles.groupError} role="status">
                      Evidence submission will be connected after backend
                      integration.
                    </p>
                  </div>
                </section>

                <section
                  className={styles.panel}
                  data-dashboard-search="Evidence Status"
                  tabIndex={-1}
                >
                  <h2 className={styles.panelTitle}>Evidence Status</h2>

                  <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>
                      <Icon name="proposal" size={36} />
                    </span>

                    <p className={styles.emptyTitle}>No evidence submitted</p>

                    <p className={styles.emptyDescription}>
                      Your submitted evidence and review status will appear
                      here.
                    </p>
                  </div>
                </section>
              </div>
            </>
          ) : activePage === "progress" ? (
            <>
              <div className={styles.headingRow}>
                <div>
                  <h1 className={styles.title}>Project Progress</h1>
                  <p className={styles.subtitle}>
                    Track your capstone or thesis completion progress.
                  </p>
                </div>
              </div>

              <div className={styles.statsGrid}>
                <section
                  className={styles.statCard}
                  data-dashboard-search="Progress"
                  tabIndex={-1}
                >
                  <div className={styles.statHeader}>
                    <h2 className={styles.statLabel}>Overall Progress</h2>
                    <span className={styles.statIcon}>
                      <Icon name="progress" />
                    </span>
                  </div>

                  <p className={styles.statValue}>0%</p>
                  <p className={styles.statDescription}>
                    No progress data available yet.
                  </p>
                </section>

                <section className={styles.statCard}>
                  <div className={styles.statHeader}>
                    <h2 className={styles.statLabel}>Completed Tasks</h2>
                    <span className={styles.statIcon}>
                      <Icon name="tasks" />
                    </span>
                  </div>

                  <p className={styles.statValue}>0</p>
                  <p className={styles.statDescription}>
                    Completed tasks will appear here.
                  </p>
                </section>
              </div>

              <div className={styles.panelsGrid}>
                <section className={styles.panel}>
                  <h2 className={styles.panelTitle}>Progress Timeline</h2>

                  <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>
                      <Icon name="calendar" size={36} />
                    </span>

                    <p className={styles.emptyTitle}>No timeline available</p>

                    <p className={styles.emptyDescription}>
                      Your project milestones will appear after backend
                      connection.
                    </p>
                  </div>
                </section>

                <section className={styles.panel}>
                  <h2 className={styles.panelTitle}>Supervisor Feedback</h2>

                  <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>
                      <Icon name="supervisor" size={36} />
                    </span>

                    <p className={styles.emptyTitle}>No feedback available</p>

                    <p className={styles.emptyDescription}>
                      Supervisor feedback will appear here.
                    </p>
                  </div>
                </section>
              </div>
            </>
          ) : activePage === "thesis-repository" ? (
            <>
              <div className={styles.headingRow}>
                <div>
                  <h1 className={styles.title}>Thesis Repository</h1>
                  <p className={styles.subtitle}>
                    Access your group thesis documents and resources.
                  </p>
                </div>
              </div>

              <div className={styles.panelsGrid}>
                <section
                  className={styles.panel}
                  data-dashboard-search="Thesis Repository"
                  tabIndex={-1}
                >
                  <h2 className={styles.panelTitle}>Repository Files</h2>

                  <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>
                      <Icon name="proposal" size={36} />
                    </span>

                    <p className={styles.emptyTitle}>No files available</p>

                    <p className={styles.emptyDescription}>
                      Approved thesis files and project resources will appear
                      here.
                    </p>
                  </div>
                </section>

                <section className={styles.panel}>
                  <h2 className={styles.panelTitle}>Repository Status</h2>

                  <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>
                      <Icon name="calendar" size={36} />
                    </span>

                    <p className={styles.emptyTitle}>Not connected</p>

                    <p className={styles.emptyDescription}>
                      The thesis repository will be connected after backend
                      integration.
                    </p>
                  </div>
                </section>
              </div>
            </>
          ) : activePage === "tasks" ? (
            <>
              <div className={styles.headingRow}>
                <div>
                  <h1 className={styles.title}>Tasks</h1>
                  <p className={styles.subtitle}>
                    Track your assigned project tasks and deadlines.
                  </p>
                </div>
              </div>

              <section className={styles.panel}>
                <h2 className={styles.panelTitle}>Assigned Tasks</h2>

                <div className={styles.emptyState}>
                  <span className={styles.emptyIcon}>
                    <Icon name="tasks" size={36} />
                  </span>

                  <p className={styles.emptyTitle}>No tasks assigned</p>

                  <p className={styles.emptyDescription}>
                    Your supervisor-assigned tasks will appear here.
                  </p>
                </div>
              </section>
            </>
          ) : (
            <>
              <div className={styles.headingRow}>
                <div>
                  <h1 className={styles.title}>Welcome back, {firstName}!</h1>
                  <p className={styles.subtitle}>
                    Track your group, proposal, and thesis progress.
                  </p>
                </div>

                <div className={styles.semester}>
                  <span className={styles.semesterLabel}>Semester</span>
                  <span className={styles.semesterValue}>—</span>
                </div>
              </div>

              <p className={styles.previewNotice}>
                My Group loads from your account. Other dashboard sections are
                still previews.
              </p>

              <div className={styles.statsGrid}>
                <MyGroupCard
                  key={groupRefreshKey}
                  accessToken={accessToken}
                  onSignOut={onSignOut}
                />
                {summaryCards.map((card) => (
                  <section
                    key={card.title}
                    className={styles.statCard}
                    data-dashboard-search={card.title}
                    tabIndex={-1}
                  >
                    <div className={styles.statHeader}>
                      <h2 className={styles.statLabel}>{card.title}</h2>
                      <span className={styles.statIcon}>
                        <Icon name={card.icon} />
                      </span>
                    </div>

                    <p className={styles.statValue}>—</p>
                    <p className={styles.statDescription}>
                      Data will appear after connection.
                    </p>
                  </section>
                ))}
              </div>

              <div className={styles.panelsGrid}>
                <section
                  className={styles.panel}
                  data-dashboard-search="Pending Tasks"
                  tabIndex={-1}
                >
                  <h2 className={styles.panelTitle}>Pending Tasks</h2>
                  <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>
                      <Icon name="tasks" size={36} />
                    </span>
                    <p className={styles.emptyTitle}>Task preview</p>
                    <p className={styles.emptyDescription}>
                      Your assigned tasks will appear here.
                    </p>
                  </div>
                </section>

                <section
                  className={styles.panel}
                  data-dashboard-search="Upcoming Deadlines"
                  tabIndex={-1}
                >
                  <h2 className={styles.panelTitle}>Upcoming Deadlines</h2>
                  <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>
                      <Icon name="calendar" size={36} />
                    </span>
                    <p className={styles.emptyTitle}>Deadline preview</p>
                    <p className={styles.emptyDescription}>
                      Your academic and task deadlines will appear here.
                    </p>
                  </div>
                </section>
              </div>
            </>
          )}
          {isCreateGroupModalOpen && (
            <div
              className={styles.modalBackdrop}
              role="presentation"
              onMouseDown={() => {
                if (!isCreatingGroup) {
                  setIsCreateGroupModalOpen(false);
                  setCreateGroupError("");
                }
              }}
            >
              <section
                className={styles.confirmModal}
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-group-title"
                onMouseDown={(event) => event.stopPropagation()}
              >
                <div className={styles.modalIcon} aria-hidden="true">
                  !
                </div>

                <h2 id="create-group-title">Create a new group?</h2>

                <p>
                  You will become the group leader. A join code will be
                  generated for your teammates.
                </p>

                {createGroupError && (
                  <p className={styles.modalError} role="alert">
                    {createGroupError}
                  </p>
                )}

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.modalCancelButton}
                    onClick={() => {
                      setIsCreateGroupModalOpen(false);
                      setCreateGroupError("");
                    }}
                    disabled={isCreatingGroup}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className={styles.modalConfirmButton}
                    onClick={confirmCreateGroup}
                    disabled={isCreatingGroup}
                  >
                    {isCreatingGroup ? "Creating…" : "Confirm Create Group"}
                  </button>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      <div className={styles.chatWidget}>
        {chatPanelOpen && (
          <section
            className={styles.chatPanel}
            aria-labelledby="chat-panel-title"
          >
            <div className={styles.chatHeader}>
              <div>
                <h2 id="chat-panel-title">Supervisor chat</h2>
                <p>Group conversation</p>
              </div>

              <button
                type="button"
                className={styles.chatCloseButton}
                onClick={() => setChatPanelOpen(false)}
                aria-label="Close chat"
                title="Close chat"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6 18 18M18 6 6 18" />
                </svg>
              </button>
            </div>

            <div className={styles.chatEmptyState}>
              <Icon name="chat" size={34} />

              <strong>Chat is not connected yet</strong>

              <p>
                Chat will become available after your group and assigned
                supervisor are loaded.
              </p>
            </div>
          </section>
        )}

        <button
          type="button"
          className={styles.chatFloatingButton}
          onClick={() => setChatPanelOpen((previous) => !previous)}
          aria-label={
            chatPanelOpen ? "Close supervisor chat" : "Open supervisor chat"
          }
          aria-expanded={chatPanelOpen}
          title="Supervisor chat"
        >
          {chatPanelOpen ? (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6 18 18M18 6 6 18" />
            </svg>
          ) : (
            <Icon name="chat" size={24} />
          )}
        </button>
      </div>
    </div>
  );
}
