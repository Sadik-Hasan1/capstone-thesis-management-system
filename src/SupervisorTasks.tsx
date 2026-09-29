import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import styles from "./SupervisorDashboard.module.css";
import SupervisorTaskActions from "./SupervisorTaskActions";
import { supervisorApiUrl } from "./lib/supervisorApi";

type SupervisorTasksProps = {
  accessToken: string;
};

type Group = {
  id: number;
  name: string | null;
};

type Task = {
  id: number;
  group_id: number;
  title: string;
  description: string;
  deadline: string;
  reference_file_url: string | null;
};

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

export default function SupervisorTasks({ accessToken }: SupervisorTasksProps) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoadingGroups, setIsLoadingGroups] = useState(Boolean(accessToken));
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskDeadline, setTaskDeadline] = useState("");
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [taskRefresh, setTaskRefresh] = useState(0);

  useEffect(() => {
    if (!accessToken) {
      setIsLoadingGroups(false);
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

        const data = (await response.json()) as Group[] | { detail?: string };

        if (!response.ok) {
          throw new Error(
            getErrorMessage(data, "Unable to load assigned groups."),
          );
        }

        if (isCurrent) {
          const loadedGroups = data as Group[];
          setGroups(loadedGroups);

          if (loadedGroups.length > 0) {
            setSelectedGroupId(String(loadedGroups[0].id));
          }
        }
      } catch (loadError) {
        if (isCurrent) {
          setMessage(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load assigned groups.",
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoadingGroups(false);
        }
      }
    }

    void loadGroups();

    return () => {
      isCurrent = false;
    };
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken || !selectedGroupId) {
      setTasks([]);
      return;
    }

    let isCurrent = true;

    async function loadTasks() {
      setIsLoadingTasks(true);
      setMessage("");

      try {
        const response = await fetch(
          supervisorApiUrl(`/groups/${selectedGroupId}/tasks`),
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        );

        const data = (await response.json()) as Task[] | { detail?: string };

        if (!response.ok) {
          throw new Error(getErrorMessage(data, "Unable to load tasks."));
        }

        if (isCurrent) {
          setTasks(data as Task[]);
        }
      } catch (loadError) {
        if (isCurrent) {
          setMessage(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load tasks.",
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoadingTasks(false);
        }
      }
    }

    void loadTasks();

    return () => {
      isCurrent = false;
    };
  }, [accessToken, selectedGroupId, taskRefresh]);

  async function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedGroupId || isCreatingTask) return;

    setIsCreatingTask(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("title", taskTitle.trim());
      formData.append("description", taskDescription.trim());
      formData.append("deadline", new Date(taskDeadline).toISOString());

      if (referenceFile) {
        formData.append("reference_file", referenceFile);
      }

      const response = await fetch(
        supervisorApiUrl(`/groups/${selectedGroupId}/tasks`),
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: formData,
        },
      );

      const data = (await response.json()) as Task | { detail?: string };

      if (!response.ok) {
        throw new Error(getErrorMessage(data, "Unable to create task."));
      }

      setTasks((previous) => [...previous, data as Task]);
      setTaskTitle("");
      setTaskDescription("");
      setTaskDeadline("");
      setReferenceFile(null);
      setMessage("Task created successfully.");
    } catch (createError) {
      setMessage(
        createError instanceof Error
          ? createError.message
          : "Unable to create task.",
      );
    } finally {
      setIsCreatingTask(false);
    }
  }

  return (
    <div className={styles.supervisorContent}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>SUPERVISOR PORTAL</p>
          <h1>Tasks</h1>
          <p>Create and manage tasks for your assigned student groups.</p>
        </div>
      </div>

      {!accessToken ? (
        <section className={styles.panel}>
          <div className={styles.emptyState}>
            <strong>Supervisor sign-in required</strong>
            <p>Tasks load for a signed-in supervisor account.</p>
          </div>
        </section>
      ) : isLoadingGroups ? (
        <section className={styles.panel}>
          <div className={styles.emptyState}>
            <strong>Loading assigned groups…</strong>
          </div>
        </section>
      ) : groups.length === 0 ? (
        <section className={styles.panel}>
          <div className={styles.emptyState}>
            <strong>No groups assigned</strong>
            <p>A task can be created after a group is assigned to you.</p>
          </div>
        </section>
      ) : (
        <div className={styles.taskPageGrid}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>CREATE TASK</p>
                <h2>New task</h2>
              </div>
            </div>

            <form className={styles.taskForm} onSubmit={handleCreateTask}>
              <label className={styles.reviewLabel} htmlFor="task-group">
                Assigned group
              </label>

              <select
                id="task-group"
                className={styles.reviewInput}
                value={selectedGroupId}
                onChange={(event) => setSelectedGroupId(event.target.value)}
                disabled={isCreatingTask}
              >
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name || "Untitled group"} · Group #{group.id}
                  </option>
                ))}
              </select>

              <label className={styles.reviewLabel} htmlFor="task-title">
                Task title
              </label>

              <input
                id="task-title"
                type="text"
                className={styles.reviewInput}
                value={taskTitle}
                onChange={(event) => setTaskTitle(event.target.value)}
                placeholder="For example: Submit literature review"
                required
                disabled={isCreatingTask}
              />

              <label className={styles.reviewLabel} htmlFor="task-description">
                Description
              </label>

              <textarea
                id="task-description"
                className={styles.reviewInput}
                value={taskDescription}
                onChange={(event) => setTaskDescription(event.target.value)}
                placeholder="Describe the expected work"
                rows={5}
                required
                disabled={isCreatingTask}
              />

              <label className={styles.reviewLabel} htmlFor="task-deadline">
                Deadline
              </label>

              <input
                id="task-deadline"
                type="datetime-local"
                className={styles.reviewInput}
                value={taskDeadline}
                onChange={(event) => setTaskDeadline(event.target.value)}
                required
                disabled={isCreatingTask}
              />

              <label className={styles.reviewLabel} htmlFor="task-file">
                Reference file <span>(optional)</span>
              </label>

              <input
                id="task-file"
                type="file"
                className={styles.reviewInput}
                onChange={(event) =>
                  setReferenceFile(event.target.files?.[0] ?? null)
                }
                disabled={isCreatingTask}
              />

              <button
                type="submit"
                className={styles.primaryButton}
                disabled={isCreatingTask}
              >
                {isCreatingTask ? "Creating…" : "Create task"}
              </button>
            </form>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>TASK LIST</p>
                <h2>Group tasks</h2>
              </div>

              <span className={styles.countBadge}>{tasks.length} tasks</span>
            </div>

            {message && (
              <p className={styles.taskMessage} role="status">
                {message}
              </p>
            )}

            {isLoadingTasks ? (
              <div className={styles.emptyState}>
                <strong>Loading tasks…</strong>
              </div>
            ) : tasks.length === 0 ? (
              <div className={styles.emptyState}>
                <strong>No tasks yet</strong>
                <p>Create the first task for this group.</p>
              </div>
            ) : (
              <div className={styles.taskList}>
                {tasks.map((task) => (
                  <article className={styles.taskCard} key={task.id}>
                    <div>
                      <h3>{task.title}</h3>
                      <p>{task.description}</p>
                    </div>

                    <span>Due {new Date(task.deadline).toLocaleString()}</span>
                    <SupervisorTaskActions
                      task={task}
                      accessToken={accessToken}
                      onChanged={() => setTaskRefresh((value) => value + 1)}
                    />
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
