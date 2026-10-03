from pathlib import Path
import shutil
import subprocess
import tempfile


overview = Path("src/SupervisorOverview.tsx")
styles = Path("src/SupervisorDashboard.module.css")
if not Path("package.json").is_file() or not overview.is_file() or not styles.is_file():
    raise SystemExit("Run inside projectsphere-frontend. Required files are missing.")

old_alert = '<div className={styles.reviewError} role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>'
new_alert = '<div className={`${styles.reviewError} ${styles.overviewError}`} role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>'
old_grid = '''.metricsGrid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-bottom: 24px;
}'''
new_grid = old_grid.replace('repeat(4,', 'repeat(3,')
anchor = '''.reviewSuccess {
  color: var(--su-success);
}
'''
new_rules = anchor + '''
.reviewError.overviewError {
  margin: 0 0 24px;
  padding: 16px 18px;
  border-radius: 16px;
  background: rgba(127, 29, 29, 0.08);
}
'''

current_overview, current_styles = overview.read_text(), styles.read_text()
already_overview = current_overview.count(new_alert) == 1
already_styles = current_styles.count(new_grid) == 1 and current_styles.count(new_rules) == 1
if already_overview and already_styles:
    print("Supervisor overview layout already updated. Checking build.")
    subprocess.run(["npm", "run", "build"], check=True)
elif not already_overview and not already_styles:
    if (current_overview.count(old_alert) != 1 or
            current_styles.count(old_grid) != 1 or
            current_styles.count(anchor) != 1 or
            ".reviewError.overviewError" in current_styles):
        raise SystemExit("Supervisor files differ from expected layout. No files changed.")

    backup_dir = Path(tempfile.mkdtemp(prefix="projectsphere-supervisor-layout-"))
    for file in (overview, styles):
        shutil.copy2(file, backup_dir / file.name)
    try:
        overview.write_text(current_overview.replace(old_alert, new_alert, 1))
        updated = current_styles.replace(old_grid, new_grid, 1)
        styles.write_text(updated.replace(anchor, new_rules, 1))
        subprocess.run(["npm", "run", "build"], check=True)
    except Exception:
        for file in (overview, styles):
            shutil.copy2(backup_dir / file.name, file)
        raise
    print("Supervisor overview alignment updated. Backup:", backup_dir)
else:
    raise SystemExit("Partial layout update found. No files changed.")
