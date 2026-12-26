import { useEffect, useState } from "react";
import styles from "./AdminDashboard.module.css";
import AdminSupervisorManagement from "./AdminSupervisorManagement";
import AdminStudents from "./AdminStudents";
import AdminGroups from "./AdminGroups";
import AdminSemesters from "./AdminSemesters";
import AdminThesisOversight from "./AdminThesisOversight";
import ProjectSphereBrandIcon from "./ProjectSphereBrandIcon";
import OverviewSpotlight from "./OverviewSpotlight";

type AdminDashboardProps = {
  name: string;
  accessToken: string;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onSignOut: () => void;
};

type AdminPage =
  | "overview"
  | "supervisors"
  | "students"
  | "groups"
  | "semesters"
  | "theses";

type AdminIconName =
  | "overview"
  | "supervisors"
  | "students"
  | "groups"
  | "semesters"
  | "theses";

type Counts = {
  supervisors: number | null;
  students: number | null;
  groups: number | null;
  semesters: number | null;
};
const emptyCounts: Counts = {
  supervisors: null,
  students: null,
  groups: null,
  semesters: null,
};

function adminUrl(path: string): string {
  const base = import.meta.env.VITE_API_BASE_URL;
  if (typeof base !== "string" || !base.trim())
    throw new Error("API address is missing. Check VITE_API_BASE_URL.");
  const url = new URL(base);
  url.pathname = `${url.pathname.replace(/\/+$/, "")}${path}`;
  return url.toString();
}

function AdminIcon({ name }: { name: AdminIconName }) {
  const icons: Record<AdminIconName, string> = {
    overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",

    supervisors: "M2 8l10-5 10 5-10 5L2 8Z M6 10v5c3 2 9 2 12 0v-5 M22 8v6",

    students: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0",

    groups:
      "M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 21v-3a6 6 0 0 1 12 0v3 M16 4a3 3 0 0 1 0 6 M21 21v-3a6 6 0 0 0-4-5.6",

    semesters: "M4 5h16v15H4z M8 3v4M16 3v4M4 10h16",

    theses: "M4 4h16v16H4z M8 8h8M8 12h8M8 16h5",
  };

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}

const navigation: {
  page: AdminPage;
  label: string;
  icon: AdminIconName;
}[] = [
  { page: "overview", label: "Overview", icon: "overview" },
  { page: "supervisors", label: "Supervisors", icon: "supervisors" },
  { page: "students", label: "Students", icon: "students" },
  { page: "groups", label: "Groups", icon: "groups" },
  { page: "semesters", label: "Semesters", icon: "semesters" },
  { page: "theses", label: "Approval", icon: "theses" },
];

export default function AdminDashboard({
  name,
  theme,
  accessToken,
  onToggleTheme,
  onSignOut,
}: AdminDashboardProps) {
  const [activePage, setActivePage] = useState<AdminPage>("overview");
  const [profileOpen, setProfileOpen] = useState(false);
  const [counts, setCounts] = useState<Counts>(emptyCounts);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState("");
  const [overviewRetry, setOverviewRetry] = useState(0);
  useEffect(() => {
    if (activePage !== "overview") return;
    const controller = new AbortController();
    async function loadCounts() {
      setOverviewLoading(true);
      setOverviewError("");
      const keys = ["supervisors", "students", "groups", "semesters"] as const;
      const results = await Promise.allSettled(
        keys.map(async (key) => {
          const response = await fetch(adminUrl(`/admin/${key}`), {
            headers: { Authorization: `Bearer ${accessToken}` },
            signal: controller.signal,
          });
          if (!response.ok)
            throw new Error(`Could not load ${key} (${response.status}).`);
          const data: unknown = await response.json();
          if (!Array.isArray(data)) throw new Error(`Unexpected ${key} list.`);
          return data.length;
        }),
      );
      if (controller.signal.aborted) return;
      const next = { ...emptyCounts };
      const failures: string[] = [];
      results.forEach((result, index) => {
        const key = keys[index];
        if (result.status === "fulfilled") next[key] = result.value;
        else failures.push(key);
      });
      setCounts(next);
      if (failures.length)
        setOverviewError(`Could not load: ${failures.join(", ")}.`);
      setOverviewLoading(false);
    }
    void loadCounts();
    return () => controller.abort();
  }, [accessToken, activePage, overviewRetry]);
  const focus = overviewLoading
    ? {
        title: "Loading system overview",
        description: "Checking people, groups, and semesters.",
        label: "Manage groups",
        page: "groups" as AdminPage,
      }
    : counts.supervisors === 0
      ? {
          title: "Add your first supervisor",
          description: "Set up supervisor accounts and capacity.",
          label: "Manage supervisors",
          page: "supervisors" as AdminPage,
        }
      : counts.semesters === 0
        ? {
            title: "Set up a semester",
            description: "Configure the semester and its dates.",
            label: "Manage semesters",
            page: "semesters" as AdminPage,
          }
        : counts.students === 0
          ? {
              title: "Add student accounts",
              description: "Import students to begin organizing groups.",
              label: "Manage students",
              page: "students" as AdminPage,
            }
          : counts.groups === 0
            ? {
                title: "Organize student groups",
                description:
                  "Review group formation and supervisor assignments.",
                label: "Manage groups",
                page: "groups" as AdminPage,
              }
            : overviewError
              ? {
                  title: "Some overview data is unavailable",
                  description: "Open a section to check its latest records.",
                  label: "Manage groups",
                  page: "groups" as AdminPage,
                }
              : {
                  title: `Review ${counts.groups} ${counts.groups === 1 ? "group" : "groups"}`,
                  description:
                    "Check group membership and supervisor assignments.",
                  label: "Manage groups",
                  page: "groups" as AdminPage,
                };
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "AD";

  return (
    <div className={styles.shell} data-theme={theme}>
      <div className={styles.container}>
        <header className={styles.navbar}>
          <button
            type="button"
            className={styles.brand}
            onClick={() => setActivePage("overview")}
            aria-label="Go to admin overview"
          >
            <ProjectSphereBrandIcon />
            <span>ProjectSphere</span>
          </button>

          <nav className={styles.navigation} aria-label="Admin navigation">
            {navigation.map((item) => (
              <button
                key={item.page}
                type="button"
                className={
                  activePage === item.page ? styles.navActive : styles.navItem
                }
                aria-current={activePage === item.page ? "page" : undefined}
                onClick={() => setActivePage(item.page)}
              >
                <AdminIcon name={item.icon} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.avatar}
              aria-label="Open admin profile options"
              aria-expanded={profileOpen}
              onClick={() => setProfileOpen((previous) => !previous)}
            >
              {initials}
            </button>

            {profileOpen && (
              <section className={styles.profileMenu}>
                <strong>{name}</strong>
                <small>Administrator</small>

                <button
                  type="button"
                  onClick={() => {
                    onToggleTheme();
                    setProfileOpen(false);
                  }}
                >
                  {theme === "dark"
                    ? "Switch to light mode"
                    : "Switch to dark mode"}
                </button>

                <button
                  type="button"
                  className={styles.signOut}
                  onClick={onSignOut}
                >
                  Sign out
                </button>
              </section>
            )}
          </div>
        </header>

        <main className={styles.content}>
          {activePage === "supervisors" ? (
            <AdminSupervisorManagement accessToken={accessToken} />
          ) : activePage === "students" ? (
            <AdminStudents accessToken={accessToken} />
          ) : activePage === "groups" ? (
            <AdminGroups accessToken={accessToken} />
          ) : activePage === "semesters" ? (
            <AdminSemesters accessToken={accessToken} />
          ) : activePage === "theses" ? (
            <AdminThesisOversight accessToken={accessToken} />
          ) : activePage === "overview" ? (
            <>
              <div className={styles.heading}>
                <div>
                  <p className={styles.eyebrow}>ADMIN PORTAL</p>
                  <h1>System overview</h1>
                  <p>
                    Manage people, groups, semesters, and thesis publication.
                  </p>
                </div>
              </div>

              <OverviewSpotlight
                portal="admin"
                eyebrow="Admin workspace"
                title={focus.title}
                description={focus.description}
                primaryLabel={focus.label}
                onPrimary={() => setActivePage(focus.page)}
                secondaryLabel={
                  focus.page === "supervisors"
                    ? "Manage groups"
                    : "View supervisors"
                }
                onSecondary={() =>
                  setActivePage(
                    focus.page === "supervisors" ? "groups" : "supervisors",
                  )
                }
              />

              {overviewError && (
                <div
                  className={styles.errorMessage}
                  role="alert"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <span>{overviewError}</span>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => setOverviewRetry((value) => value + 1)}
                  >
                    Retry overview
                  </button>
                </div>
              )}

              <section className={styles.metricsGrid}>
                {(
                  [
                    [
                      "Supervisors",
                      "supervisors",
                      "Manage capacity and invitations",
                    ],
                    [
                      "Students",
                      "students",
                      "Import and manage student accounts",
                    ],
                    [
                      "Groups",
                      "groups",
                      "Assign supervisors and resolve conflicts",
                    ],
                    [
                      "Semesters",
                      "semesters",
                      "Control deadlines and active semester",
                    ],
                  ] as const
                ).map(([title, key, description]) => (
                  <article className={styles.metricCard} key={title}>
                    <span>{title}</span>
                    <strong>
                      {overviewLoading ? "…" : (counts[key] ?? "—")}
                    </strong>
                    <small>{description}</small>
                  </article>
                ))}
              </section>

              <section className={styles.panel}>
                <p className={styles.eyebrow}>ADMINISTRATIVE WORKFLOW</p>
                <h2>Get started</h2>

                <div className={styles.workflow}>
                  <button
                    type="button"
                    onClick={() => setActivePage("supervisors")}
                  >
                    1. Add supervisors
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePage("students")}
                  >
                    2. Import students
                  </button>

                  <button type="button" onClick={() => setActivePage("groups")}>
                    3. Assign groups
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePage("semesters")}
                  >
                    4. Activate semester
                  </button>
                </div>
              </section>
            </>
          ) : (
            <section className={styles.panel}>
              <p className={styles.eyebrow}>ADMIN PORTAL</p>

              <h1>
                {navigation.find((item) => item.page === activePage)?.label}
              </h1>

              <div className={styles.emptyState}>
                <strong>This workspace is ready for UI setup</strong>
                <p>More administrative tools will appear here.</p>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
