import type { ReactNode } from "react";
import styles from "./StudentDashboard.module.css";

type StudentDashboardProps = {
  name: string;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onSignOut: () => void;
};

type IconName =
  | "group"
  | "supervisor"
  | "proposal"
  | "progress"
  | "tasks"
  | "calendar"
  | "sun"
  | "moon";

function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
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

const summaryCards: { title: string; icon: IconName }[] = [
  { title: "My Group", icon: "group" },
  { title: "Supervisor", icon: "supervisor" },
  { title: "Proposal Status", icon: "proposal" },
  { title: "Overall Progress", icon: "progress" },
];

export default function StudentDashboard({
  name,
  theme,
  onToggleTheme,
  onSignOut,
}: StudentDashboardProps) {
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

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.navbar}>
          <div className={styles.brand}>
            <span className={styles.logo}>P</span>
            <span>ProjectSphere</span>
          </div>

          <nav className={styles.navigation} aria-label="Student navigation">
            <span className={styles.navItem} aria-current="page">
              Dashboard
            </span>

            {["My Group", "Supervisor", "Research", "More"].map((label) => (
              <button
                key={label}
                type="button"
                className={styles.navItem}
                disabled
                title="This page is not connected yet"
              >
                {label}
                {(label === "Research" || label === "More") && (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                )}
              </button>
            ))}
          </nav>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.iconButton}
              onClick={onToggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              title={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={20} />
            </button>

            <span
              className={`${styles.iconButton} ${styles.avatar}`}
              aria-label={name}
              title={name}
            >
              {initials}
            </span>

            <button
              type="button"
              className={styles.iconButton}
              onClick={onSignOut}
              aria-label="Sign out"
              title="Sign out"
            >
              <svg
                width="20"
                height="20"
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
            </button>
          </div>
        </header>

        <main className={styles.content}>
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
            Layout preview — dashboard data is not connected yet.
          </p>

          <div className={styles.statsGrid}>
            {summaryCards.map((card) => (
              <section key={card.title} className={styles.statCard}>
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
            <section className={styles.panel}>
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

            <section className={styles.panel}>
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
        </main>
      </div>
    </div>
  );
}
