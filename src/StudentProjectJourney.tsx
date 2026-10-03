import { useEffect, useState } from "react";
import { getMyGroup, GroupApiError } from "./lib/groups";
import OverviewSpotlight from "./OverviewSpotlight";

type Page = "my-group" | "supervisor" | "proposal" | "tasks" | "progress" | "final-thesis";
type Step = { title: string; page: Page; detail: string; done?: boolean; error?: boolean };
type Action = { title: string; description: string; label: string; page: Page | "refresh" };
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
function nextAction(steps: Step[], loading: boolean): Action {
  const [group, , proposal, tasks, thesis] = steps;
  if (loading) return {
    title: "Loading your project status", description: "Your next action will appear shortly.",
    label: "Open my group", page: "my-group",
  };
  if (group.error || proposal.error || (proposal.done && tasks.error)) return {
    title: "Project status unavailable", description: "Refresh to check your latest project activity.",
    label: "Refresh status", page: "refresh",
  };
  if (!group.done) return {
    title: group.detail === "Create or join a group" ? "Start with your group" : "Finish your group setup",
    description: group.detail === "Create or join a group"
      ? "Create a group or join your teammates to begin." : "Lock your group when its members and name are ready.",
    label: "Open my group", page: "my-group",
  };
  if (proposal.detail === "Not submitted") return {
    title: "Prepare your proposal", description: "Check your supervisor assignment, then submit a topic.",
    label: "Open supervisor", page: "supervisor",
  };
  if (!proposal.done) return {
    title: proposal.detail.toLowerCase().includes("reject") ? "Revise your proposal" : "Track your proposal review",
    description: "Open your proposal to read the latest status and feedback.",
    label: "View proposal", page: "proposal",
  };
  if (!thesis.error && thesis.detail !== "Not submitted") return {
    title: thesis.done ? "View your completed submission" : "Track your final submission",
    description: `Current status: ${thesis.detail}.`,
    label: "View submission", page: "final-thesis",
  };
  if (tasks.detail === "No tasks assigned") return {
    title: "Your proposal is approved", description: "View tasks as your supervisor assigns them.",
    label: "Open tasks", page: "tasks",
  };
  if (!tasks.done) return {
    title: "Continue your assigned tasks", description: tasks.detail,
    label: "Open tasks", page: "tasks",
  };
  if (thesis.error) return {
    title: "Final submission status unavailable", description: "Refresh to check your final submission.",
    label: "Refresh status", page: "refresh",
  };
  if (thesis.detail === "Not submitted") return {
    title: "Prepare your final submission", description: "Your assigned tasks are verified. Open the submission page.",
    label: "Open final submission", page: "final-thesis",
  };
  return { title: "Check final submission", description: "Open the submission page for details.",
    label: "Open final submission", page: "final-thesis" };
}

export default function StudentProjectJourney({ accessToken, onNavigate }: {
  accessToken: string; onNavigate: (page: Page) => void;
}) {
  const [result, setResult] = useState<{ token: string; steps: Step[] } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const steps = result?.token === accessToken ? result.steps : initial;
  const loading = result?.token !== accessToken;
  const action = nextAction(steps, loading);
  function refresh() { setResult(null); setAttempt(n => n + 1); }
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
    <>
    <OverviewSpotlight
      portal="student"
      eyebrow="Your next step"
      title={action.title}
      description={action.description}
      primaryLabel={action.label}
      onPrimary={() => action.page === "refresh" ? refresh() : onNavigate(action.page)}
      secondaryLabel={action.page === "progress" ? "Open my group" : "View progress"}
      onSecondary={() => onNavigate(action.page === "progress" ? "my-group" : "progress")}
    />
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
        /* student-overview-refinement-v1 */
        .ps-journey header{margin-bottom:16px}
        .ps-journey li button{display:grid;grid-template-columns:30px minmax(0,1fr);grid-template-rows:auto 1fr;column-gap:10px;row-gap:5px;padding:15px;min-height:92px;align-items:start;background:transparent}
        .ps-journey .number{grid-row:1/3;border-radius:50%;margin-top:1px}
        .ps-journey strong{line-height:1.5}
        .ps-journey [data-current="true"]{border-color:var(--color-focus);background:rgba(139,92,246,.09)}
        .ps-journey [data-current="true"] .number{background:#7c3aed;border-color:#7c3aed;color:#fff}
        .ps-journey .note{font-size:11px;margin-top:12px}
        @media(max-width:1000px){.ps-journey ol{grid-template-columns:repeat(3,minmax(0,1fr))}}
        @media(max-width:600px){.ps-journey{padding:18px}.ps-journey ol{grid-template-columns:1fr}.ps-journey li button{gap:8px}}
        @media(prefers-reduced-motion:reduce){.ps-journey li button{transition:none}.ps-journey li button:hover{transform:none}}
      `}</style>
      <header><div><h2>Your project journey</h2><p>Open a stage to view details and continue your work.</p></div>
        <button type="button" disabled={loading} onClick={refresh}>Refresh</button>
      </header>
      <ol>{steps.map((step, index) => <li key={step.page}>
        <button type="button" data-done={step.done} data-error={step.error} data-current={index === 0 && !step.done && !step.error && !loading} onClick={() => onNavigate(step.page)}>
          <span className="number" aria-hidden="true">{step.done ? "✓" : `0${index + 1}`}</span>
          <strong>{step.title}</strong><small>{step.detail}</small>
        </button>
      </li>)}</ol>
      <p className="note" role="status">{loading ? "Loading project status…" : steps.some(step => step.error)
        ? "Some statuses could not be loaded. Use Refresh to try again."
        : "Open Supervisor to view preferences and assignment details."}</p>
    </section>
    </>
  );
}
