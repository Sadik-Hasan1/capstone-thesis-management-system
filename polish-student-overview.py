from pathlib import Path
import shutil, subprocess, tempfile

journey = Path("src/StudentProjectJourney.tsx")
hero = Path("src/OverviewSpotlight.module.css")
if not Path("package.json").is_file() or not journey.is_file() or not hero.is_file():
    raise SystemExit("Run inside projectsphere-frontend. Required files are missing.")

old_j, old_h = journey.read_text(), hero.read_text()
new_j, new_h = old_j, old_h
marker = "/* student-overview-refinement-v1 */"
if marker not in old_j:
    anchor = "        @media(max-width:1000px)"
    button = "data-done={step.done} data-error={step.error}"
    if old_j.count(anchor) != 1 or old_j.count(button) != 1:
        raise SystemExit("Journey code differs. No files changed.")
    css = '''        /* student-overview-refinement-v1 */
        .ps-journey header{margin-bottom:16px}
        .ps-journey li button{display:grid;grid-template-columns:30px minmax(0,1fr);grid-template-rows:auto 1fr;column-gap:10px;row-gap:5px;padding:15px;min-height:92px;align-items:start;background:transparent}
        .ps-journey .number{grid-row:1/3;border-radius:50%;margin-top:1px}
        .ps-journey strong{line-height:1.5}
        .ps-journey [data-current="true"]{border-color:var(--color-focus);background:rgba(139,92,246,.09)}
        .ps-journey [data-current="true"] .number{background:#7c3aed;border-color:#7c3aed;color:#fff}
        .ps-journey .note{font-size:11px;margin-top:12px}
'''
    new_j = old_j.replace(anchor, css + anchor).replace(
        button, button + ' data-current={index === 0 && !step.done && !step.error && !loading}')
    new_j = new_j.replace(
        "Supervisor assignment is not reported here. Open Supervisor to check details.",
        "Open Supervisor to view preferences and assignment details.")
if marker not in old_h:
    new_h += '''
/* student-overview-refinement-v1 */
.spotlight[data-portal="student"]{min-height:0;padding:22px 26px;margin-bottom:20px;border-radius:20px}
.spotlight[data-portal="student"] .content{max-width:720px}
.spotlight[data-portal="student"] .eyebrow{margin-bottom:9px;font-size:10px}
.spotlight[data-portal="student"] .content h2{font-size:clamp(22px,2.2vw,28px)}
.spotlight[data-portal="student"] .description{margin:8px 0 16px;font-size:13px;max-width:65ch}
.spotlight[data-portal="student"] .actions button{min-height:38px;padding:8px 14px}
.spotlight[data-portal="student"] .art{width:125px;height:125px;right:5%;opacity:.32}
@media(max-width:700px){.spotlight[data-portal="student"]{padding:20px}.spotlight[data-portal="student"] .art{display:none}}
'''
backup = Path(tempfile.mkdtemp(prefix="projectsphere-polish-backup-"))
for file in (journey, hero):
    shutil.copy2(file, backup / file.name)
try:
    journey.write_text(new_j)
    hero.write_text(new_h)
except Exception:
    for file in (journey, hero):
        shutil.copy2(backup / file.name, file)
    raise
print("Polish installed. Backup:", backup)
subprocess.run(["npm", "run", "build"], check=True)
