#!/usr/bin/env python3
"""Add the shared overview panel to an existing ProjectSphere checkout.

All three files are checked before any source file is written. Running again is safe.
"""

from pathlib import Path
import sys

ROOT = Path.cwd()
SRC = ROOT / "src"


def insert_once(source: str, old: str, new: str, label: str) -> str:
    if new in source:
        return source
    if source.count(old) != 1:
        raise ValueError(f"{label}: expected one insertion point, found {source.count(old)}")
    return source.replace(old, new, 1)


def add_import(source: str, reference: str, label: str) -> str:
    line = 'import OverviewSpotlight from "./OverviewSpotlight";\n'
    if line in source:
        return source
    return insert_once(source, reference, reference + line, label)


def patch_student(source: str) -> str:
    source = add_import(
        source,
        'import ProjectSphereBrandIcon from "./ProjectSphereBrandIcon";\n',
        "Student import",
    )
    old = '''              </div>

              <div className={styles.statsGrid}>
'''
    new = '''              </div>

              <OverviewSpotlight
                portal="student"
                eyebrow="Your next step"
                title="Move your project forward"
                description="See your group, check proposal updates, and keep track of the next deadline."
                primaryLabel="Open my group"
                onPrimary={() => setActivePage("my-group")}
                secondaryLabel="View progress"
                onSecondary={() => setActivePage("progress")}
              />

              <div className={styles.statsGrid}>
'''
    return insert_once(source, old, new, "Student overview")


def patch_supervisor(source: str) -> str:
    source = add_import(
        source,
        'import { supervisorRequest } from "./lib/supervisorApi";\n',
        "Supervisor import",
    )
    old = '''        <button type="button" className={styles.primaryButton} onClick={() => onNavigate("groups")}>
          View my groups</button>
      </div>
      {error &&'''
    new = '''      </div>
      <OverviewSpotlight
        portal="supervisor"
        eyebrow="Review workspace"
        title={summary.proposals ? `${summary.proposals} proposals awaiting review` : "Guide your groups forward"}
        description="Review submitted proposals, follow up on tasks, and support your assigned groups."
        primaryLabel="Review proposals"
        onPrimary={() => onNavigate("proposals")}
        secondaryLabel="View my groups"
        onSecondary={() => onNavigate("groups")}
      />
      {error &&'''
    source = insert_once(source, old, new, "Supervisor overview")
    old = '''        {loading ? <div className={styles.emptyState}><strong>Loading proposals…</strong></div> :
          recent.length === 0 ?'''
    new = '''        {loading ? <div className={styles.emptyState}><strong>Loading proposals…</strong></div> :
          summary.proposals === null ? <div className={styles.emptyState} role="alert">
            <strong>Could not load proposals</strong>
            <p>Open Proposal Review to retry.</p></div> :
          recent.length === 0 ?'''
    return insert_once(source, old, new, "Supervisor request state")


def patch_admin(source: str) -> str:
    source = add_import(
        source,
        'import ProjectSphereBrandIcon from "./ProjectSphereBrandIcon";\n',
        "Admin import",
    )
    old = '''              </div>

              {overviewError &&'''
    new = '''              </div>

              <OverviewSpotlight
                portal="admin"
                eyebrow="Admin workspace"
                title="Keep the academic workflow on track"
                description="Review groups, manage supervisor assignments, and prepare the active semester."
                primaryLabel="Manage groups"
                onPrimary={() => setActivePage("groups")}
                secondaryLabel="View supervisors"
                onSecondary={() => setActivePage("supervisors")}
              />

              {overviewError &&'''
    return insert_once(source, old, new, "Admin overview")


def main() -> None:
    if not (ROOT / "package.json").is_file():
        raise ValueError("Run this from the projectsphere-frontend folder (package.json missing).")
    operations = {
        "StudentDashboard.tsx": patch_student,
        "SupervisorOverview.tsx": patch_supervisor,
        "AdminDashboard.tsx": patch_admin,
    }
    updated = {}
    for filename, patch in operations.items():
        path = SRC / filename
        updated[path] = patch(path.read_text(encoding="utf-8"))
    for path, content in updated.items():
        if path.read_text(encoding="utf-8") != content:
            path.write_text(content, encoding="utf-8")
            print(f"Updated {path.relative_to(ROOT)}")
        else:
            print(f"Already updated {path.relative_to(ROOT)}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        print(f"Stopped without changing any dashboard files: {error}", file=sys.stderr)
        sys.exit(1)
