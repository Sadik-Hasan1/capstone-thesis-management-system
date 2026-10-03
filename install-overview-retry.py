from pathlib import Path
import shutil, subprocess, tempfile

supervisor = Path("src/SupervisorOverview.tsx")
admin = Path("src/AdminDashboard.tsx")
if not Path("package.json").is_file() or not supervisor.is_file() or not admin.is_file():
    raise SystemExit("Run inside projectsphere-frontend. Required files are missing.")
changes_s = [('  const [error, setError] = useState("");\n', '  const [error, setError] = useState("");\n  const [overviewRetry, setOverviewRetry] = useState(0);\n'), ('if (results.some((result) => result.status === "rejected"))', 'if (results.some((result) => result.status === "rejected" || !Array.isArray(result.value)))'), ('  }, [accessToken]);', '  }, [accessToken, overviewRetry]);'), ('      {error && <p className={styles.reviewError} role="alert">{error}</p>}\n', '      {error && (\n        <div className={styles.reviewError} role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>\n          <span>{error}</span>\n          <button type="button" className={styles.secondaryButton} onClick={() => setOverviewRetry(value => value + 1)}>\n            Retry overview\n          </button>\n        </div>\n      )}\n'), ('Open Proposal Review to retry.', 'Use Retry overview above to load the queue again.')]
changes_a = [('  const [overviewError, setOverviewError] = useState("");\n', '  const [overviewError, setOverviewError] = useState("");\n  const [overviewRetry, setOverviewRetry] = useState(0);\n'), ('  }, [accessToken, activePage]);', '  }, [accessToken, activePage, overviewRetry]);'), ('              {overviewError && <p className={styles.errorMessage} role="alert">{overviewError}</p>}\n\n', '              {overviewError && (\n                <div className={styles.errorMessage} role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>\n                  <span>{overviewError}</span>\n                  <button type="button" className={styles.secondaryButton} onClick={() => setOverviewRetry(value => value + 1)}>\n                    Retry overview\n                  </button>\n                </div>\n              )}\n\n')]

def update(current, changes, label):
    if all(after in current for _, after in changes):
        return current
    if any(current.count(before) != 1 for before, _ in changes):
        raise SystemExit(f"{label} differs from expected layout. No files changed.")
    for before, after in changes:
        current = current.replace(before, after, 1)
    return current

old_s, old_a = supervisor.read_text(), admin.read_text()
new_s = update(old_s, changes_s, "Supervisor overview")
new_a = update(old_a, changes_a, "Admin overview")
if new_s == old_s and new_a == old_a:
    print("Already installed. Checking build.")
else:
    backup = Path(tempfile.mkdtemp(prefix="projectsphere-overview-retry-backup-"))
    for file in (supervisor, admin): shutil.copy2(file, backup / file.name)
    try:
        supervisor.write_text(new_s)
        admin.write_text(new_a)
    except Exception:
        for file in (supervisor, admin): shutil.copy2(backup / file.name, file)
        raise
    print("Overview retry installed. Backup:", backup)
subprocess.run(["npm", "run", "build"], check=True)
