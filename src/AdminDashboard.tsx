import { useState } from "react";
import styles from "./AdminDashboard.module.css";
import AdminSupervisorManagement from "./AdminSupervisorManagement";
import AdminStudents from "./AdminStudents";
import AdminGroups from "./AdminGroups";
import AdminSemesters from "./AdminSemesters";
import AdminThesisOversight from "./AdminThesisOversight";

type AdminDashboardProps = {
  name: string;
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

const navigation: { page: AdminPage; label: string }[] = [
  { page: "overview", label: "Overview" },
  { page: "supervisors", label: "Supervisors" },
  { page: "students", label: "Students" },
  { page: "groups", label: "Groups" },
  { page: "semesters", label: "Semesters" },
  { page: "theses", label: "Thesis Oversight" },
];

export default function AdminDashboard({
  name,
  theme,
  onToggleTheme,
  onSignOut,
}: AdminDashboardProps) {
  const [activePage, setActivePage] = useState<AdminPage>("overview");
  const [profileOpen, setProfileOpen] = useState(false);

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
          <div className={styles.brand}>
            <span className={styles.logo}>P</span>
            <span>ProjectSphere</span>
          </div>

          <nav className={styles.navigation} aria-label="Admin navigation">
            {navigation.map((item) => (
              <button
                key={item.page}
                type="button"
                className={
                  activePage === item.page ? styles.navActive : styles.navItem
                }
                onClick={() => setActivePage(item.page)}
              >
                {item.label}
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
                <small>Administrator · UI preview</small>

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
            <AdminSupervisorManagement />
          ) : activePage === "students" ? (
            <AdminStudents />
          ) : activePage === "groups" ? (
            <AdminGroups />
          ) : activePage === "semesters" ? (
            <AdminSemesters />
          ) : activePage === "theses" ? (
            <AdminThesisOversight />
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

              <p className={styles.notice}>
                UI preview — live administrative data is not connected yet.
              </p>

              <section className={styles.metricsGrid}>
                {[
                  ["Supervisors", "Manage capacity and invitations"],
                  ["Students", "Import and manage student accounts"],
                  ["Groups", "Assign supervisors and resolve conflicts"],
                  ["Semesters", "Control deadlines and active semester"],
                ].map(([title, description]) => (
                  <article className={styles.metricCard} key={title}>
                    <span>{title}</span>
                    <strong>—</strong>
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
                <p></p>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
