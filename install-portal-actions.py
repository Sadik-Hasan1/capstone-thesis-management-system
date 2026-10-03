from pathlib import Path
import shutil, subprocess, tempfile

supervisor = Path("src/SupervisorOverview.tsx")
admin = Path("src/AdminDashboard.tsx")
if not Path("package.json").is_file() or not supervisor.is_file() or not admin.is_file():
    raise SystemExit("Run inside projectsphere-frontend. Required files are missing.")
supervisor_focus = '  const focus = loading\n    ? { title: "Loading review queues", description: "Checking proposals and final documents.",\n        label: "Review proposals", page: "proposals" as const }\n    : summary.proposals !== null && summary.proposals > 0\n      ? { title: `${summary.proposals} ${summary.proposals === 1 ? "proposal" : "proposals"} awaiting review`,\n          description: "Open the review queue and respond to your groups.",\n          label: "Review proposals", page: "proposals" as const }\n      : summary.theses !== null && summary.theses > 0\n        ? { title: `${summary.theses} final ${summary.theses === 1 ? "document" : "documents"} awaiting review`,\n            description: "Open thesis review to check the submitted documents.",\n            label: "Review documents", page: "thesis" as const }\n        : summary.proposals === null || summary.theses === null\n          ? { title: "Review status unavailable", description: "Open a review section to check its latest status.",\n              label: "Open proposal reviews", page: "proposals" as const }\n          : { title: summary.groups === 0 ? "No groups assigned yet" : "Review your assigned groups",\n              description: "The proposal and final document queues are clear.",\n              label: "View my groups", page: "groups" as const };\n'
admin_focus = '  const focus = overviewLoading\n    ? { title: "Loading system overview", description: "Checking people, groups, and semesters.",\n        label: "Manage groups", page: "groups" as AdminPage }\n    : counts.supervisors === 0\n      ? { title: "Add your first supervisor", description: "Set up supervisor accounts and capacity.",\n          label: "Manage supervisors", page: "supervisors" as AdminPage }\n      : counts.semesters === 0\n        ? { title: "Set up a semester", description: "Configure the semester and its dates.",\n            label: "Manage semesters", page: "semesters" as AdminPage }\n        : counts.students === 0\n          ? { title: "Add student accounts", description: "Import students to begin organizing groups.",\n              label: "Manage students", page: "students" as AdminPage }\n          : counts.groups === 0\n            ? { title: "Organize student groups", description: "Review group formation and supervisor assignments.",\n                label: "Manage groups", page: "groups" as AdminPage }\n            : overviewError\n              ? { title: "Some overview data is unavailable", description: "Open a section to check its latest records.",\n                  label: "Manage groups", page: "groups" as AdminPage }\n              : { title: `Review ${counts.groups} ${counts.groups === 1 ? "group" : "groups"}`,\n                  description: "Check group membership and supervisor assignments.",\n                  label: "Manage groups", page: "groups" as AdminPage };\n'
supervisor_old = '      <OverviewSpotlight\n        portal="supervisor"\n        eyebrow="Review workspace"\n        title={summary.proposals ? `${summary.proposals} proposals awaiting review` : "Guide your groups forward"}\n        description="Review submitted proposals, follow up on tasks, and support your assigned groups."\n        primaryLabel="Review proposals"\n        onPrimary={() => onNavigate("proposals")}\n        secondaryLabel="View my groups"\n        onSecondary={() => onNavigate("groups")}\n      />\n'
supervisor_new = '      <OverviewSpotlight\n        portal="supervisor"\n        eyebrow="Review workspace"\n        title={focus.title}\n        description={focus.description}\n        primaryLabel={focus.label}\n        onPrimary={() => onNavigate(focus.page)}\n        secondaryLabel={focus.page === "groups" ? "Review proposals" : "View my groups"}\n        onSecondary={() => onNavigate(focus.page === "groups" ? "proposals" : "groups")}\n      />\n'
admin_old = '              <OverviewSpotlight\n                portal="admin"\n                eyebrow="Admin workspace"\n                title="Keep the academic workflow on track"\n                description="Review groups, manage supervisor assignments, and prepare the active semester."\n                primaryLabel="Manage groups"\n                onPrimary={() => setActivePage("groups")}\n                secondaryLabel="View supervisors"\n                onSecondary={() => setActivePage("supervisors")}\n              />\n\n'
admin_new = '              <OverviewSpotlight\n                portal="admin"\n                eyebrow="Admin workspace"\n                title={focus.title}\n                description={focus.description}\n                primaryLabel={focus.label}\n                onPrimary={() => setActivePage(focus.page)}\n                secondaryLabel={focus.page === "supervisors" ? "Manage groups" : "View supervisors"}\n                onSecondary={() => setActivePage(focus.page === "supervisors" ? "groups" : "supervisors")}\n              />\n\n'
supervisor_anchor = '  return (\n    <>\n      <div className={styles.heading}>'
admin_anchor = '  const initials ='

def update(current, anchor, old_block, new_block, focus, label):
    if focus in current and new_block in current and old_block not in current:
        return current
    if current.count(anchor) != 1 or current.count(old_block) != 1 or focus in current:
        raise SystemExit(f"{label} differs from expected layout. No files changed.")
    separator = "" if label == "Admin overview" else "\n"
    return current.replace(anchor, focus + separator + anchor, 1).replace(old_block, new_block, 1)

old_s, old_a = supervisor.read_text(), admin.read_text()
new_s = update(old_s, supervisor_anchor, supervisor_old, supervisor_new, supervisor_focus, "Supervisor overview")
new_a = update(old_a, admin_anchor, admin_old, admin_new, admin_focus, "Admin overview")
if new_s == old_s and new_a == old_a:
    print("Already installed. Checking build.")
else:
    backup = Path(tempfile.mkdtemp(prefix="projectsphere-portal-focus-backup-"))
    for file in (supervisor, admin): shutil.copy2(file, backup / file.name)
    try:
        supervisor.write_text(new_s)
        admin.write_text(new_a)
    except Exception:
        for file in (supervisor, admin): shutil.copy2(backup / file.name, file)
        raise
    print("Portal actions installed. Backup:", backup)
subprocess.run(["npm", "run", "build"], check=True)
