import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import styles from "./SupervisorDashboard.module.css";
import SupervisorGroups from "./SupervisorGroups";
import SupervisorProposalReview from "./SupervisorProposalReview";
import SupervisorTasks from "./SupervisorTasks";
import SupervisorThesisReview from "./SupervisorThesisReview";
import SupervisorChat from "./SupervisorChat";
import ProjectSphereBrandIcon from "./ProjectSphereBrandIcon";

type SupervisorDashboardProps = {
  name: string;
  accessToken: string;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onSignOut: () => void;
};

type Page = "overview" | "groups" | "proposals" | "tasks" | "thesis";
type Popup = "profile" | "notifications" | null;
type IconName = Page | "search" | "bell" | "chat" | "theme" | "close";

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, string> = {
    overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    groups:
      "M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M3 21v-3a6 6 0 0 1 12 0v3 M16 4a3 3 0 0 1 0 6 M21 21v-3a6 6 0 0 0-4-5.65",
    proposals:
      "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h6",
    tasks: "M4 5h15 M4 12h10 M4 19h8 M16 18l3 3 4-5",
    thesis: "M2 9 12 4 22 9 12 14z M6 11v6c4 3 8 3 12 0v-6 M22 9v7",
    search: "M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M16 16l5 5",
    bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
    chat: "M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z M8 10h.01 M12 10h.01 M16 10h.01",
    theme:
      "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5 19 19 M5 19l1.5-1.5 M17.5 6.5 19 5",
    close: "M6 6l12 12 M18 6 6 18",
  };

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

const navigation: { page: Page; label: string }[] = [
  { page: "overview", label: "Dashboard" },
  { page: "groups", label: "My Groups" },
  { page: "proposals", label: "Proposals" },
  { page: "tasks", label: "Tasks" },
  { page: "thesis", label: "Thesis" },
];

export default function SupervisorDashboard({
  name,
  accessToken,
  theme,
  onToggleTheme,
  onSignOut,
}: SupervisorDashboardProps) {
  const [activePage, setActivePage] = useState<Page>("overview");
  const [popup, setPopup] = useState<Popup>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [searchMessage, setSearchMessage] = useState("");
  const actionsRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLElement>(null);

  const firstName = name.trim().split(/\s+/)[0] || "Supervisor";
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "SU";

  useEffect(() => {
    function handlePointer(event: PointerEvent) {
      if (
        actionsRef.current &&
        !actionsRef.current.contains(event.target as Node)
      ) {
        setPopup(null);
      }
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPopup(null);
        setChatOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  function navigate(page: Page) {
    setActivePage(page);
    setPopup(null);
    setSearchMessage("");
    window.scrollTo({ top: 0, behavior: "auto" });
    contentRef.current?.focus({ preventScroll: true });
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim().toLowerCase();

    if (!query) {
      setSearchMessage("Type a page name to search.");
      return;
    }

    const match = navigation.find(
      (item) =>
        item.label.toLowerCase().includes(query) || item.page.includes(query),
    );

    if (match) {
      navigate(match.page);
    } else {
      setSearchMessage("Try Dashboard, Groups, Proposals, Tasks, or Thesis.");
    }
  }

  return (
    <div className={styles.supervisorShell} data-theme={theme}>
      <div className={styles.container}>
        <header className={styles.supervisorNavbar}>
          <button
            type="button"
            className={styles.supervisorBrand}
            onClick={() => navigate("overview")}
            aria-label="Go to supervisor overview"
          >
            <ProjectSphereBrandIcon />
            <span>ProjectSphere</span>
          </button>

          <nav
            className={styles.supervisorNavigation}
            aria-label="Supervisor navigation"
          >
            {navigation.map((item) => (
              <button
                key={item.page}
                type="button"
                className={
                  activePage === item.page
                    ? styles.supervisorNavActive
                    : styles.supervisorNavItem
                }
                aria-current={activePage === item.page ? "page" : undefined}
                onClick={() => navigate(item.page)}
              >
                <Icon name={item.page} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <form
            className={styles.searchForm}
            role="search"
            data-searching={search.trim() ? "true" : "false"}
            onSubmit={handleSearch}
          >
            <Icon name="search" />

            <input
              className={styles.searchInput}
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setSearchMessage("");
              }}
              placeholder="Search groups, proposals, tasks..."
              aria-label="Search supervisor groups, proposals, and tasks"
            />

            <button
              type="button"
              className={styles.searchClear}
              aria-label="Clear search"
              onClick={() => {
                setSearch("");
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
              <Icon name="search" />
            </button>

            <div className={styles.searchSuggestions}>
              <p>Quick access</p>

              <button type="button" onClick={() => navigate("overview")}>
                Dashboard
              </button>

              <button type="button" onClick={() => navigate("groups")}>
                My Groups
              </button>

              <button type="button" onClick={() => navigate("proposals")}>
                Proposal Reviews
              </button>

              <button type="button" onClick={() => navigate("tasks")}>
                Tasks
              </button>

              <button type="button" onClick={() => navigate("thesis")}>
                Thesis Reviews
              </button>
            </div>

            {searchMessage && (
              <span className={styles.searchMessage} role="status">
                {searchMessage}
              </span>
            )}
          </form>

          <div className={styles.supervisorNavRight} ref={actionsRef}>
            <button
              type="button"
              className={styles.notificationButton}
              aria-label="Notifications"
              aria-expanded={popup === "notifications"}
              aria-controls="supervisor-notifications"
              onClick={() =>
                setPopup((current) =>
                  current === "notifications" ? null : "notifications",
                )
              }
            >
              <Icon name="bell" />
            </button>

            <button
              type="button"
              className={styles.supervisorAvatar}
              aria-label="Open profile"
              aria-expanded={popup === "profile"}
              aria-controls="supervisor-profile"
              onClick={() =>
                setPopup((current) =>
                  current === "profile" ? null : "profile",
                )
              }
            >
              {initials}
            </button>

            {popup === "notifications" && (
              <section
                id="supervisor-notifications"
                className={styles.dropdown}
                aria-label="Notifications"
              >
                <strong>Notifications</strong>
                <p>Notification preview. Live notifications are not loaded.</p>
              </section>
            )}

            {popup === "profile" && (
              <section
                id="supervisor-profile"
                className={styles.dropdown}
                aria-label="Profile options"
              >
                <div className={styles.profileIdentity}>
                  <strong>{name}</strong>
                  <small>Supervisor · UI preview</small>
                </div>

                <button
                  type="button"
                  className={styles.dropdownButton}
                  onClick={() => {
                    onToggleTheme();
                    setPopup(null);
                  }}
                >
                  <Icon name="theme" />
                  {theme === "dark" ? "Light mode" : "Dark mode"}
                </button>

                <button
                  type="button"
                  className={styles.dropdownButton}
                  disabled
                >
                  Profile & settings — coming soon
                </button>

                <button
                  type="button"
                  className={`${styles.dropdownButton} ${styles.signOut}`}
                  onClick={onSignOut}
                >
                  Sign out / Exit preview
                </button>
              </section>
            )}
          </div>
        </header>

        <main
          ref={contentRef}
          tabIndex={-1}
          className={styles.supervisorContent}
        >
          {activePage === "overview" && (
            <>
              <div className={styles.heading}>
                <div>
                  <h1>Welcome back, {firstName}!</h1>
                  <p>
                    Review proposals, manage assigned groups, and track student
                    work.
                  </p>
                </div>

                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => navigate("groups")}
                >
                  View my groups
                </button>
              </div>

              <p className={styles.previewNotice}>
                UI preview — live counts and review queues are not loaded.
              </p>

              <section
                className={styles.metricsGrid}
                aria-label="Workspace summary"
              >
                {[
                  ["Assigned Groups", "Your assigned student groups"],
                  ["Pending Proposals", "Proposals waiting for review"],
                  ["Pending Evidence", "Student evidence to verify"],
                  ["Thesis Reviews", "Final documents to review"],
                ].map(([label, description]) => (
                  <article className={styles.metricCard} key={label}>
                    <span>{label}</span>
                    <strong>—</strong>
                    <small>{description}</small>
                  </article>
                ))}
              </section>

              <section className={styles.panel}>
                <div className={styles.panelHeader}>
                  <h2>Recent Proposal Reviews</h2>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => navigate("proposals")}
                  >
                    View all
                  </button>
                </div>

                <div className={styles.emptyState}>
                  <Icon name="proposals" />
                  <strong>Proposal review preview</strong>
                  <p>Live submissions will appear here when connected.</p>
                </div>
              </section>
            </>
          )}

          {activePage === "groups" && (
            <SupervisorGroups
              accessToken={accessToken}
              onBack={() => navigate("overview")}
            />
          )}

          {activePage === "proposals" && (
            <SupervisorProposalReview
              accessToken={accessToken}
              onBack={() => navigate("overview")}
            />
          )}

          {activePage === "tasks" && (
            <SupervisorTasks accessToken={accessToken} />
          )}

          {activePage === "thesis" && (
            <SupervisorThesisReview accessToken={accessToken} />
          )}
        </main>
      </div>

      <div className={styles.chatWidget}>
        {chatOpen && (
          <section
            className={styles.chatPanel}
            aria-labelledby="supervisor-chat-title"
          >
            <div className={styles.chatHeader}>
              <strong id="supervisor-chat-title">Group messages</strong>
              <button
                type="button"
                className={styles.notificationButton}
                aria-label="Close messages"
                onClick={() => setChatOpen(false)}
              >
                <Icon name="close" />
              </button>
            </div>
            <SupervisorChat />
          </section>
        )}

        <button
          type="button"
          className={styles.chatButton}
          aria-label={chatOpen ? "Close messages" : "Open messages"}
          aria-expanded={chatOpen}
          onClick={() => setChatOpen((current) => !current)}
        >
          <Icon name={chatOpen ? "close" : "chat"} />
        </button>
      </div>
    </div>
  );
}
