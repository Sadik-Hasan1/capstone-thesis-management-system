import { useEffect, useState } from "react";
import styles from "./AdminDashboard.module.css";

type Group = {
  id: number;
  name: string | null;
  leader_id: number;
  is_locked: boolean;
  member_count: number;
  assigned_supervisor_id: number | null;
  member_risk: boolean;
  progress_risk: boolean;
};

type Supervisor = {
  id: number;
  name: string;
  capacity: number;
  current_load: number;
  is_active: boolean;
};

type GroupPreference = {
  group_id: number;
  group_name: string | null;
  preferences: number[];
};

type AdminGroupsProps = {
  accessToken: string;
};

function apiUrl(path: string): string {
  const base = import.meta.env.VITE_API_BASE_URL;
  if (typeof base !== "string" || !base.trim()) {
    throw new Error("API address is missing. Check VITE_API_BASE_URL.");
  }
  const url = new URL(base);
  url.pathname = `${url.pathname.replace(/\/+$/, "")}${path}`;
  return url.toString();
}

async function apiRequest<T>(
  path: string,
  accessToken: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const data: unknown = await response.json().catch(() => null);

    if (
      data &&
      typeof data === "object" &&
      "detail" in data &&
      typeof data.detail === "string"
    ) {
      throw new Error(data.detail);
    }

    throw new Error(`Request failed (${response.status}).`);
  }

  return (await response.json()) as T;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export default function AdminGroups({ accessToken }: AdminGroupsProps) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [supervisors, setSupervisors] = useState<Supervisor[]>([]);
  const [preferences, setPreferences] = useState<GroupPreference[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [supervisorId, setSupervisorId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [loading, setLoading] = useState(true);
  const [directoryError, setDirectoryError] = useState("");
  const [supervisorError, setSupervisorError] = useState("");
  const [preferenceError, setPreferenceError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function loadData() {
      setLoading(true);

      const [groupResult, supervisorResult, preferenceResult] =
        await Promise.allSettled([
          apiRequest<Group[]>("/admin/groups", accessToken, {
            signal: controller.signal,
          }),
          apiRequest<Supervisor[]>("/admin/supervisors", accessToken, {
            signal: controller.signal,
          }),
          apiRequest<GroupPreference[]>(
            "/admin/supervisor-preferences",
            accessToken,
            { signal: controller.signal },
          ),
        ]);

      if (cancelled) return;

      if (groupResult.status === "fulfilled") {
        setGroups(groupResult.value);
        setDirectoryError("");
      } else {
        setGroups([]);
        setDirectoryError(errorText(groupResult.reason));
      }

      if (supervisorResult.status === "fulfilled") {
        setSupervisors(supervisorResult.value);
        setSupervisorError("");
      } else {
        setSupervisors([]);
        setSupervisorError(errorText(supervisorResult.reason));
      }

      if (preferenceResult.status === "fulfilled") {
        setPreferences(preferenceResult.value);
        setPreferenceError("");
      } else {
        setPreferences([]);
        setPreferenceError(errorText(preferenceResult.reason));
      }

      setLoading(false);
    }

    void loadData();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [accessToken, refreshKey]);

  const selectedGroup = groups.find((group) => group.id === selectedGroupId);

  function supervisorName(id: number | null): string {
    if (id === null) return "Not assigned";

    return (
      supervisors.find((supervisor) => supervisor.id === id)?.name ??
      `Supervisor #${id}`
    );
  }

  function openGroup(group: Group) {
    setSelectedGroupId(group.id);
    setSupervisorId(
      group.assigned_supervisor_id === null
        ? ""
        : String(group.assigned_supervisor_id),
    );
    setDeadline("");
    setError("");
    setMessage("");
  }

  async function submitAction(
    path: string,
    successMessage: string,
    body?: object,
  ) {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      await apiRequest<unknown>(path, accessToken, {
        method: "POST",
        ...(body ? { body: JSON.stringify(body) } : {}),
      });

      setMessage(successMessage);
      setRefreshKey((previous) => previous + 1);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy(false);
    }
  }

  function toggleLock() {
    if (!selectedGroup) return;

    const action = selectedGroup.is_locked ? "unlock" : "lock";

    void submitAction(
      `/admin/groups/${selectedGroup.id}/${action}`,
      `Group ${selectedGroup.is_locked ? "unlocked" : "locked"}.`,
    );
  }

  function saveAssignment() {
    if (!selectedGroup) return;

    const id = Number(supervisorId);

    if (!Number.isSafeInteger(id) || id < 1) {
      setError("Select a supervisor first.");
      return;
    }

    void submitAction(
      "/admin/assign-supervisor",
      "Supervisor assigned successfully.",
      {
        group_id: selectedGroup.id,
        supervisor_id: id,
      },
    );
  }

  function saveDeadline() {
    if (!selectedGroup) return;

    const date = new Date(deadline);

    if (!deadline || Number.isNaN(date.getTime()) || date <= new Date()) {
      setError("Choose a future deadline.");
      return;
    }

    void submitAction(
      `/admin/groups/${selectedGroup.id}/extend-deadline`,
      "Group deadline extended successfully.",
      { new_deadline: date.toISOString() },
    );
  }

  if (selectedGroup) {
    const groupPreferences =
      preferences.find((item) => item.group_id === selectedGroup.id)
        ?.preferences ?? [];

    const atRisk = selectedGroup.member_risk || selectedGroup.progress_risk;

    return (
      <>
        <div className={styles.heading}>
          <div>
            <p className={styles.eyebrow}>ADMIN PORTAL</p>
            <h1>{selectedGroup.name || `Group #${selectedGroup.id}`}</h1>
            <p>
              Group #{selectedGroup.id} · {selectedGroup.member_count} members
            </p>
          </div>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => {
              setSelectedGroupId(null);
              setError("");
              setMessage("");
            }}
          >
            ← Back to groups
          </button>
        </div>

        {error && (
          <p className={styles.errorMessage} role="alert">
            {error}
          </p>
        )}

        {message && (
          <p className={styles.successMessage} role="status">
            {message}
          </p>
        )}

        <div className={styles.groupDetailsGrid}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>GROUP STATUS</p>
                <h2>Assignment and lock</h2>
              </div>

              <span
                className={
                  selectedGroup.is_locked
                    ? styles.statusActive
                    : styles.statusInactive
                }
              >
                {selectedGroup.is_locked ? "Locked" : "Open"}
              </span>
            </div>

            <div className={styles.detailList}>
              <div>
                <span>Members</span>
                <strong>{selectedGroup.member_count}</strong>
              </div>

              <div>
                <span>Assigned supervisor</span>
                <strong>
                  {supervisorName(selectedGroup.assigned_supervisor_id)}
                </strong>
              </div>

              <div>
                <span>Risk status</span>
                <strong className={atRisk ? styles.riskText : styles.safeText}>
                  {atRisk ? "Needs attention" : "On track"}
                </strong>
              </div>
            </div>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={toggleLock}
              disabled={busy}
            >
              {selectedGroup.is_locked ? "Unlock group" : "Lock group"}
            </button>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>SUPERVISOR PREFERENCES</p>
                <h2>Ranked choices</h2>
              </div>
            </div>

            {preferenceError ? (
              <p className={styles.errorMessage} role="alert">
                Could not load preferences: {preferenceError}
              </p>
            ) : groupPreferences.length === 0 ? (
              <div className={styles.smallEmptyState}>
                No supervisor preferences submitted yet.
              </div>
            ) : (
              <ol className={styles.preferenceList}>
                {groupPreferences.map((id, index) => (
                  <li key={`${id}-${index}`}>
                    <span>{index + 1}</span>
                    {supervisorName(id)}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className={styles.groupDetailsGrid}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>FINAL ASSIGNMENT</p>
                <h2>Assign supervisor</h2>
              </div>
            </div>

            {supervisorError && (
              <p className={styles.errorMessage} role="alert">
                Could not load supervisors: {supervisorError}
              </p>
            )}

            <div className={styles.adminField}>
              <label htmlFor="group-supervisor">Supervisor</label>
              <select
                id="group-supervisor"
                value={supervisorId}
                onChange={(event) => {
                  setSupervisorId(event.target.value);
                  setError("");
                }}
                disabled={busy || Boolean(supervisorError)}
              >
                <option value="">Select supervisor</option>

                {supervisors
                  .filter((supervisor) => supervisor.is_active)
                  .map((supervisor) => {
                    const available = Math.max(
                      0,
                      supervisor.capacity - supervisor.current_load,
                    );

                    return (
                      <option
                        key={supervisor.id}
                        value={supervisor.id}
                        disabled={
                          available === 0 &&
                          selectedGroup.assigned_supervisor_id !== supervisor.id
                        }
                      >
                        {supervisor.name} · {available} slots available
                      </option>
                    );
                  })}
              </select>
            </div>

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={saveAssignment}
                disabled={busy || Boolean(supervisorError)}
              >
                Assign supervisor
              </button>
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>DEADLINE OVERRIDE</p>
                <h2>Extend deadline</h2>
              </div>
            </div>

            <div className={styles.adminField}>
              <label htmlFor="group-deadline">New deadline</label>
              <input
                id="group-deadline"
                type="datetime-local"
                value={deadline}
                onChange={(event) => {
                  setDeadline(event.target.value);
                  setError("");
                }}
                disabled={busy}
              />
            </div>

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={saveDeadline}
                disabled={busy}
              >
                Extend deadline
              </button>
            </div>
          </section>
        </div>
      </>
    );
  }

  return (
    <>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>ADMIN PORTAL</p>
          <h1>Group Management</h1>
          <p>Review groups, resolve preferences, and finalize supervision.</p>
        </div>

        <button
          type="button"
          className={styles.primaryButton}
          disabled={busy}
          onClick={() => {
            if (
              window.confirm(
                "Assign all ungrouped students? This may create new groups."
              )
            ) {
              void submitAction(
                "/admin/groups/assign-leftover-students",
                "Leftover student assignment completed."
              );
            }
          }}
        >
          {busy ? "Working…" : "Assign leftover students"}
        </button>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>GROUP DIRECTORY</p>
            <h2>All groups ({groups.length})</h2>
          </div>
        </div>

        {loading ? (
          <div className={styles.smallEmptyState}>Loading groups…</div>
        ) : directoryError ? (
          <p className={styles.errorMessage} role="alert">
            Could not load groups: {directoryError}
          </p>
        ) : groups.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>No groups yet</strong>
            <p>Groups will appear here when students create them.</p>
          </div>
        ) : (
          <div className={styles.adminGroupsGrid}>
            {groups.map((group) => {
              const atRisk = group.member_risk || group.progress_risk;

              return (
                <article className={styles.adminGroupCard} key={group.id}>
                  <div className={styles.groupCardHeader}>
                    <div>
                      <h3>{group.name || `Group #${group.id}`}</h3>
                      <p>Group #{group.id}</p>
                    </div>

                    <span
                      className={
                        atRisk ? styles.statusPending : styles.statusActive
                      }
                    >
                      {atRisk ? "At risk" : "On track"}
                    </span>
                  </div>

                  <div className={styles.groupCardInfo}>
                    <span>{group.member_count} members</span>
                    <span>{group.is_locked ? "Locked" : "Open"}</span>
                    <span>
                      {group.assigned_supervisor_id === null
                        ? "No supervisor assigned"
                        : supervisorName(group.assigned_supervisor_id)}
                    </span>
                  </div>

                  <button
                    type="button"
                    className={styles.primaryButton}
                    onClick={() => openGroup(group)}
                  >
                    Manage group
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
