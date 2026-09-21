import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./AdminDashboard.module.css";

type ThesisAction = "publish" | "unpublish" | "reject_hold";

type Thesis = {
  id: number;
  title: string;
  group: string;
  supervisor: string;
  status: "Escalated" | "Approved" | "Published" | "On hold";
  submitted: string;
  escalationNote: string;
};

const initialTheses: Thesis[] = [
  {
    id: 1,
    title: "AI-Powered Capstone & Thesis Management System",
    group: "ProjectSphere · Group #9",
    supervisor: "Dr. Amina Rahman",
    status: "Escalated",
    submitted: "Today",
    escalationNote: "Supervisor requested administrative review.",
  },
  {
    id: 2,
    title: "Student Performance Analytics Platform",
    group: "DataVision · Group #12",
    supervisor: "Dr. Nusrat Jahan",
    status: "Approved",
    submitted: "Yesterday",
    escalationNote: "",
  },
];

function actionLabel(action: ThesisAction) {
  if (action === "publish") return "Publish";
  if (action === "unpublish") return "Unpublish";
  return "Reject / hold";
}

export default function AdminThesisOversight() {
  const [theses, setTheses] = useState(initialTheses);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [action, setAction] = useState<ThesisAction>("publish");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");

  const selectedThesis = theses.find((thesis) => thesis.id === selectedId);

  function openReview(thesis: Thesis) {
    setSelectedId(thesis.id);
    setAction(thesis.status === "Published" ? "unpublish" : "publish");
    setNote("");
    setMessage("");
  }

  function saveDecision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedThesis) return;

    const newStatus: Thesis["status"] =
      action === "publish"
        ? "Published"
        : action === "unpublish"
          ? "Approved"
          : "On hold";

    setTheses((previous) =>
      previous.map((thesis) =>
        thesis.id === selectedThesis.id
          ? { ...thesis, status: newStatus }
          : thesis,
      ),
    );

    setMessage(
      `${actionLabel(action)} saved in this preview. No thesis status was changed on the server.`,
    );
  }

  if (selectedThesis) {
    return (
      <>
        <div className={styles.heading}>
          <div>
            <p className={styles.eyebrow}>ADMIN PORTAL</p>
            <h1>Thesis decision</h1>
            <p>{selectedThesis.group}</p>
          </div>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => {
              setSelectedId(null);
              setMessage("");
            }}
          >
            ← Back to thesis oversight
          </button>
        </div>

        <p className={styles.notice}>
          Sample manuscript only. Decisions below remain in this browser
          preview.
        </p>

        {message && (
          <p className={styles.successMessage} role="status">
            {message}
          </p>
        )}

        <div className={styles.thesisReviewLayout}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>MANUSCRIPT DETAILS</p>
                <h2>Submitted thesis</h2>
              </div>

              <span
                className={
                  selectedThesis.status === "Escalated"
                    ? styles.statusPending
                    : selectedThesis.status === "Published"
                      ? styles.statusActive
                      : styles.statusInactive
                }
              >
                {selectedThesis.status}
              </span>
            </div>

            <div className={styles.thesisInfo}>
              <div>
                <span>Title</span>
                <strong>{selectedThesis.title}</strong>
              </div>

              <div>
                <span>Supervisor</span>
                <strong>{selectedThesis.supervisor}</strong>
              </div>

              <div>
                <span>Submitted</span>
                <strong>{selectedThesis.submitted}</strong>
              </div>
            </div>

            {selectedThesis.escalationNote && (
              <div className={styles.escalationNote}>
                <strong>Escalation note</strong>
                <p>{selectedThesis.escalationNote}</p>
              </div>
            )}

            <button type="button" className={styles.secondaryButton} disabled>
              Open manuscript
            </button>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>ADMIN DECISION</p>
                <h2>Publication action</h2>
              </div>
            </div>

            <form className={styles.thesisForm} onSubmit={saveDecision}>
              <div className={styles.adminField}>
                <label htmlFor="thesis-action">Action</label>
                <select
                  id="thesis-action"
                  value={action}
                  onChange={(event) => {
                    const value = event.target.value;

                    if (
                      value === "publish" ||
                      value === "unpublish" ||
                      value === "reject_hold"
                    ) {
                      setAction(value);
                      setMessage("");
                    }
                  }}
                >
                  <option value="publish">Publish to repository</option>
                  <option value="unpublish">Unpublish from repository</option>
                  <option value="reject_hold">Reject / hold publication</option>
                </select>
              </div>

              <div className={styles.adminField}>
                <label htmlFor="thesis-note">
                  Administrative note · Optional
                </label>
                <textarea
                  id="thesis-note"
                  rows={6}
                  value={note}
                  onChange={(event) => {
                    setNote(event.target.value);
                    setMessage("");
                  }}
                  placeholder="Add a note for the review record."
                />
              </div>

              <p className={styles.actionHint}>
                {action === "publish" &&
                  "The manuscript would become visible in the public repository."}
                {action === "unpublish" &&
                  "The manuscript would be hidden from the public repository."}
                {action === "reject_hold" &&
                  "The manuscript would remain unavailable until a later decision."}
              </p>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setSelectedId(null)}
                >
                  Cancel
                </button>

                <button type="submit" className={styles.primaryButton}>
                  Save preview action
                </button>
              </div>
            </form>
          </section>
        </div>
      </>
    );
  }

  return (
    <>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>ADMIN PORTAL</p>
          <h1>Thesis Oversight</h1>
          <p>
            Review escalated cases and control final repository publication.
          </p>
        </div>
      </div>

      <p className={styles.notice}>
        Sample thesis data only. Publication actions are not connected to the
        repository.
      </p>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>REVIEW QUEUE</p>
            <h2>Manuscripts ({theses.length})</h2>
          </div>
        </div>

        <div className={styles.thesisList}>
          {theses.map((thesis) => (
            <article className={styles.thesisRow} key={thesis.id}>
              <div>
                <p className={styles.thesisGroup}>{thesis.group}</p>
                <h3>{thesis.title}</h3>
                <p className={styles.thesisMeta}>
                  {thesis.supervisor} · Submitted {thesis.submitted}
                </p>
              </div>

              <div className={styles.thesisRowActions}>
                <span
                  className={
                    thesis.status === "Escalated"
                      ? styles.statusPending
                      : thesis.status === "Published"
                        ? styles.statusActive
                        : styles.statusInactive
                  }
                >
                  {thesis.status}
                </span>

                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => openReview(thesis)}
                >
                  Review thesis
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
