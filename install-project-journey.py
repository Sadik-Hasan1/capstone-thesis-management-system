from pathlib import Path
import subprocess, tempfile, shutil

root = Path.cwd()
dashboard = root / "src/StudentDashboard.tsx"
component = root / "src/StudentProjectJourney.tsx"
if not (root / "package.json").is_file() or not dashboard.is_file():
    raise SystemExit("Run this inside projectsphere-frontend.")
source = r'''import { useEffect, useState } from "react";
import { getMyGroup, GroupApiError } from "./lib/groups";

type Page = "my-group" | "supervisor" | "proposal" | "progress" | "final-thesis";
type Step = { title: string; page: Page; detail: string; done?: boolean; error?: boolean };
const initial: Step[] = [
  { title: "Group", page: "my-group", detail: "Loading…" },
  { title: "Supervisor", page: "supervisor", detail: "Check assignment" },
  { title: "Proposal", page: "proposal", detail: "Loading…" },
  { title: "Tasks", page: "progress", detail: "Loading…" },
  { title: "Final submission", page: "final-thesis", detail: "Loading…" },
];
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readable(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, x => x.toUpperCase());
}

export default function StudentProjectJourney({ accessToken, onNavigate }: {
  accessToken: string; onNavigate: (page: Page) => void;
}) {
  const [result, setResult] = useState<{ token: string; steps: Step[] } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const steps = result?.token === accessToken ? result.steps : initial;
  const loading = result?.token !== accessToken;
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    async function load() {
      const next = initial.map(step => ({ ...step }));
      async function read(path: string): Promise<unknown> {
        const base = import.meta.env.VITE_API_BASE_URL;
        if (typeof base !== "string" || !base.trim()) throw new Error("Missing API address");
        const response = await fetch(`${base.replace(/\/+$/, "")}${path}`, {
          headers: { Accept: "application/json", Authorization: `Bearer ${accessToken}` },
          cache: "no-store", signal,
        });
        if (response.status === 404) return null;
        if (!response.ok) throw new Error("Request failed");
        return response.json();
      }
      function unavailable(index: number) {
        next[index] = { ...next[index], detail: "Status unavailable", error: true };
      }
      const [group, proposal, thesis] = await Promise.allSettled([
        getMyGroup(accessToken, signal), read("/proposals/mine"), read("/theses/mine"),
      ]);
      if (signal.aborted) return;
      if (group.status === "fulfilled") {
        next[0].detail = group.value.is_locked ? "Group locked" : "Not locked";
        next[0].done = group.value.is_locked;
      } else if (group.reason instanceof GroupApiError && group.reason.status === 404) {
        next[0].detail = "Create or join a group";
      } else unavailable(0);
      if (proposal.status === "fulfilled" && proposal.value === null) {
        next[2].detail = "Not submitted";
      } else if (proposal.status === "fulfilled" && record(proposal.value) &&
        typeof proposal.value.status === "string" && proposal.value.status.trim()) {
        next[2].detail = readable(proposal.value.status);
        next[2].done = proposal.value.status === "approved";
      } else unavailable(2);
      if (thesis.status === "fulfilled" && thesis.value === null) {
        next[4].detail = "Not submitted";
      } else if (thesis.status === "fulfilled" && record(thesis.value) &&
        typeof thesis.value.status === "string" && thesis.value.status.trim()) {
        next[4].detail = readable(thesis.value.status);
        next[4].done = thesis.value.status === "approved" || thesis.value.status === "published";
      } else unavailable(4);
      if (group.status === "fulfilled" && next[2].done) {
        try {
          const p = await read(`/groups/${group.value.id}/progress`);
          if (!record(p) || typeof p.total_tasks !== "number" ||
            typeof p.verified_tasks !== "number" || !Number.isSafeInteger(p.total_tasks) ||
            !Number.isSafeInteger(p.verified_tasks) || p.total_tasks < 0 ||
            p.verified_tasks < 0 || p.verified_tasks > p.total_tasks) throw new Error("Invalid progress");
          next[3].detail = p.total_tasks > 0
            ? `${p.verified_tasks}/${p.total_tasks} tasks verified` : "No tasks assigned";
          next[3].done = p.total_tasks > 0 && p.verified_tasks === p.total_tasks;
        } catch { unavailable(3); }
      } else if (next[2].error || next[0].error) unavailable(3);
      else next[3].detail = "After proposal approval";
      if (!signal.aborted) setResult({ token: accessToken, steps: next });
    }
    void load();
    return () => controller.abort();
  }, [accessToken, attempt]);
  return (
    <section className="ps-journey" aria-label="Project journey" aria-busy={loading}>
      <style>{`
        .ps-journey{margin:0 0 24px;padding:24px;border:1px solid var(--color-border);border-radius:20px;background:var(--color-surface);color:var(--color-text)}
        .ps-journey header{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:20px}
        .ps-journey h2{margin:0 0 6px;font-size:18px;letter-spacing:-.025em}
        .ps-journey p{margin:0;color:var(--color-muted);font-size:13px;line-height:1.6}
        .ps-journey ol{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;padding:0;margin:0;list-style:none}
        .ps-journey li{min-width:0}
        .ps-journey button{font:inherit;color:inherit;cursor:pointer}
        .ps-journey header button{padding:8px 12px;background:transparent;border:1px solid var(--color-border);border-radius:9px;font-size:12px}
        .ps-journey li button{display:flex;flex-direction:column;gap:10px;width:100%;height:100%;text-align:left;padding:16px;border:1px solid var(--color-border);border-radius:13px;background:var(--color-glass);transition:border-color .18s,transform .18s}
        .ps-journey li button:hover{border-color:var(--color-focus);transform:translateY(-2px)}
        .ps-journey button:focus-visible{outline:2px solid var(--color-focus);outline-offset:3px}
        .ps-journey .number{display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:var(--color-surface);border:1px solid var(--color-border);font-size:12px;color:var(--color-focus)}
        .ps-journey [data-done="true"] .number{background:#166534;color:white;border-color:#166534}
        .ps-journey strong{font-size:13px;font-weight:600}
        .ps-journey small{font-size:12px;line-height:1.5;color:var(--color-muted);overflow-wrap:anywhere}
        .ps-journey [data-error="true"] small{color:var(--color-text)}
        .ps-journey .note{margin-top:14px;font-size:12px}
        @media(max-width:1000px){.ps-journey ol{grid-template-columns:repeat(3,minmax(0,1fr))}}
        @media(max-width:600px){.ps-journey{padding:18px}.ps-journey ol{grid-template-columns:1fr}.ps-journey li button{gap:8px}}
        @media(prefers-reduced-motion:reduce){.ps-journey li button{transition:none}.ps-journey li button:hover{transform:none}}
      `}</style>
      <header><div><h2>Your project journey</h2><p>Open a stage to view details and continue your work.</p></div>
        <button type="button" disabled={loading} onClick={() => { setResult(null); setAttempt(n => n + 1); }}>Refresh</button>
      </header>
      <ol>{steps.map((step, index) => <li key={step.page}>
        <button type="button" data-done={step.done} data-error={step.error} onClick={() => onNavigate(step.page)}>
          <span className="number" aria-hidden="true">{step.done ? "✓" : `0${index + 1}`}</span>
          <strong>{step.title}</strong><small>{step.detail}</small>
        </button>
      </li>)}</ol>
      <p className="note" role="status">{loading ? "Loading project status…" : steps.some(step => step.error)
        ? "Some statuses could not be loaded. Use Refresh to try again."
        : "Supervisor assignment is not reported here. Open Supervisor to check details."}</p>
    </section>
  );
}
'''
old = dashboard.read_text()
new = old
marker = '              <div className={styles.statsGrid}>'
addition = '              <StudentProjectJourney\n                key={groupRefreshKey}\n                accessToken={accessToken}\n                onNavigate={(page) => setActivePage(page)}\n              />\n\n'
if '<StudentProjectJourney' not in old:
    start = old.find('<OverviewSpotlight')
    end = old.find('/>', start)
    anchor = old.find(marker, end)
    if start < 0 or end < 0 or anchor < 0 or old[end+2:anchor].strip():
        raise SystemExit("Dashboard layout differs. No files changed.")
    new = old[:anchor] + addition + old[anchor:]
    new = 'import StudentProjectJourney from "./StudentProjectJourney";\n' + new
if component.exists() and component.read_text() != source:
    raise SystemExit("Journey file already exists with different code. No files changed.")
backup = Path(tempfile.mkdtemp(prefix="projectsphere-journey-backup-"))
shutil.copy2(dashboard, backup / dashboard.name)
if component.exists(): shutil.copy2(component, backup / component.name)
try:
    component.write_text(source)
    dashboard.write_text(new)
except Exception:
    shutil.copy2(backup / dashboard.name, dashboard)
    if (backup / component.name).exists(): shutil.copy2(backup / component.name, component)
    else: component.unlink(missing_ok=True)
    raise
print("Journey installed. Backup:", backup)
subprocess.run(["npm", "run", "build"], check=True)
