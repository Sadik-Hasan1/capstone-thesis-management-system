from pathlib import Path
import shutil
import subprocess
import tempfile


dashboard = Path("src/StudentDashboard.tsx")
styles = Path("src/StudentDashboard.module.css")
if not Path("package.json").is_file() or not dashboard.is_file() or not styles.is_file():
    raise SystemExit("Run inside projectsphere-frontend. Required files are missing.")

old_handler = '''  async function handleResearchAreaChange(area: string) {
    setSelectedResearchArea(area);
    setResearchAreaMessage("");

    if (area === "All areas") {
      return;
    }

    setIsSavingResearchArea(true);

    try {
      await setInterestedArea(accessToken, area);
      setResearchAreaMessage("Research area saved.");
    } catch (error) {
      setResearchAreaMessage(
        error instanceof SupervisorApiError
          ? error.message
          : "Unable to save research area.",
      );
    } finally {
      setIsSavingResearchArea(false);
    }
  }
'''
new_handler = '''  async function handleSaveResearchArea() {
    const area = selectedResearchArea;
    if (area === "All areas" || isSavingResearchArea) {
      return;
    }

    setIsSavingResearchArea(true);
    setResearchAreaMessage("");

    try {
      await setInterestedArea(accessToken, area);
      setResearchAreaMessage(`${area} saved as your group's research area.`);
    } catch (error) {
      setResearchAreaMessage(
        error instanceof SupervisorApiError
          ? error.message
          : "Unable to save research area.",
      );
    } finally {
      setIsSavingResearchArea(false);
    }
  }
'''

old_filter = '''          <label htmlFor="research-area" className={styles.researchAreaLabel}>
            Research area
          </label>

          <select
            id="research-area"
            className={styles.researchAreaSelect}
            value={selectedResearchArea}
            onChange={(event) => {
              void handleResearchAreaChange(event.target.value);
            }}
            disabled={isSavingResearchArea}
          >
            <option value="All areas">All areas</option>
            <option value="Artificial Intelligence">
              Artificial Intelligence
            </option>
            <option value="Data Science">Data Science</option>
            <option value="Software Engineering">Software Engineering</option>
            <option value="Computer Networks">Computer Networks</option>
          </select>
          {researchAreaMessage && (
            <small className={styles.researchAreaMessage} role="status">
              {researchAreaMessage}
            </small>
          )}'''
new_filter = '''          <label htmlFor="research-area" className={styles.researchAreaLabel}>
            Filter supervisors by research area
          </label>

          <select
            id="research-area"
            className={styles.researchAreaSelect}
            value={selectedResearchArea}
            onChange={(event) => {
              setSelectedResearchArea(event.target.value);
              setResearchAreaMessage("");
            }}
            disabled={isSavingResearchArea}
          >
            <option value="All areas">All areas</option>
            <option value="Artificial Intelligence">
              Artificial Intelligence
            </option>
            <option value="Data Science">Data Science</option>
            <option value="Software Engineering">Software Engineering</option>
            <option value="Computer Networks">Computer Networks</option>
          </select>
          <p className={styles.researchAreaMessage}>
            Group leader: save a selected area for your group when ready.
          </p>
          <button
            type="button"
            className={styles.researchAreaSaveButton}
            onClick={() => void handleSaveResearchArea()}
            disabled={selectedResearchArea === "All areas" || isSavingResearchArea}
          >
            {isSavingResearchArea ? "Saving…" : "Save group area"}
          </button>
          {researchAreaMessage && (
            <small className={styles.researchAreaMessage} role="status">
              {researchAreaMessage}
            </small>
          )}'''

old_css = '''.researchAreaSelect:focus {
  outline: 2px solid rgba(139, 92, 246, 0.65);
  outline-offset: 2px;
}
'''
new_css = old_css + '''
.researchAreaSaveButton {
  min-height: 42px;
  padding: 0 14px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: var(--color-glass);
  color: var(--color-text);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.researchAreaSaveButton:hover:not(:disabled) {
  border-color: var(--color-focus);
}

.researchAreaSaveButton:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.researchAreaSaveButton:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
'''

def change(contents: str, replacements: list[tuple[str, str]], label: str) -> str:
    before_all = all(contents.count(old) == 1 for old, _ in replacements)
    after_all = all(contents.count(new) == 1 for _, new in replacements)
    if after_all:
        return contents
    if not before_all:
        raise SystemExit(f"{label} differs from expected layout. No files changed.")
    for old, new in replacements:
        contents = contents.replace(old, new, 1)
    return contents

old_dashboard = dashboard.read_text()
old_styles = styles.read_text()
new_dashboard = change(old_dashboard, [(old_handler, new_handler), (old_filter, new_filter)], "Student dashboard")
new_styles = change(old_styles, [(old_css, new_css)], "Student styles")
if (new_dashboard == old_dashboard) != (new_styles == old_styles):
    raise SystemExit("Partial install detected. No files changed.")

if new_dashboard != old_dashboard:
    backup_dir = Path(tempfile.mkdtemp(prefix="projectsphere-supervisor-area-"))
    for file in (dashboard, styles):
        shutil.copy2(file, backup_dir / file.name)
    try:
        dashboard.write_text(new_dashboard)
        styles.write_text(new_styles)
        subprocess.run(["npm", "run", "build"], check=True)
    except Exception:
        for file in (dashboard, styles):
            shutil.copy2(backup_dir / file.name, file)
        raise
    print("Supervisor filter and group area save are separate. Backup:", backup_dir)
else:
    print("Already installed. Checking build.")
    subprocess.run(["npm", "run", "build"], check=True)
