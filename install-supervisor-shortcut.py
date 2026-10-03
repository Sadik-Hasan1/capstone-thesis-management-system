from pathlib import Path
import shutil
import subprocess
import tempfile


dashboard = Path("src/StudentDashboard.tsx")
if not Path("package.json").is_file() or not dashboard.is_file():
    raise SystemExit("Run inside projectsphere-frontend. Required files are missing.")

old = '''                  <strong>Find your supervisor</strong>
                  <p>Explore research areas and rank your preferences.</p>
                  <button
                    type="button"
                    className={styles.supervisorShortcutButton}
                    onClick={() => setActivePage("supervisor")}
                  >
                    Browse supervisors <span aria-hidden="true">↗</span>
                  </button>'''
new = '''                  <strong>Supervisor preferences</strong>
                  <p>Explore research areas and manage your three choices.</p>
                  <button
                    type="button"
                    className={styles.supervisorShortcutButton}
                    onClick={() => setActivePage("supervisor")}
                  >
                    Open supervisor page <span aria-hidden="true">↗</span>
                  </button>'''

current = dashboard.read_text()
if new in current:
    if old in current:
        raise SystemExit("Both old and new shortcut found. No files changed.")
    print("Supervisor shortcut already updated. Checking build.")
    subprocess.run(["npm", "run", "build"], check=True)
elif current.count(old) == 1:
    backup_dir = Path(tempfile.mkdtemp(prefix="projectsphere-supervisor-shortcut-"))
    backup = backup_dir / dashboard.name
    shutil.copy2(dashboard, backup)
    try:
        dashboard.write_text(current.replace(old, new, 1))
        subprocess.run(["npm", "run", "build"], check=True)
    except Exception:
        shutil.copy2(backup, dashboard)
        raise
    print("Supervisor shortcut updated. Backup:", backup)
else:
    raise SystemExit("Student dashboard differs from expected layout. No files changed.")
