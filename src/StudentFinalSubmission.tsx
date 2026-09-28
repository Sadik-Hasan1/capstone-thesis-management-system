import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import styles from "./StudentFinalSubmission.module.css";

type Thesis = {
  id: number;
  category: string;
  status: string;
  feedback: string | null;
  is_published: boolean;
};

type Props = {
  accessToken: string;
};

function isThesis(value: unknown): value is Thesis {
  if (typeof value !== "object" || value === null) return false;
  const thesis = value as Record<string, unknown>;

  return (
    typeof thesis.id === "number" &&
    typeof thesis.category === "string" &&
    typeof thesis.status === "string" &&
    (thesis.feedback === null || typeof thesis.feedback === "string") &&
    typeof thesis.is_published === "boolean"
  );
}

function readableStatus(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function StudentFinalSubmission({ accessToken }: Props) {
  const [category, setCategory] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [thesis, setThesis] = useState<Thesis | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSubmission() {
      setStatus("loading");

      try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL;

        if (typeof baseUrl !== "string" || !baseUrl.trim()) {
          throw new Error("API address is missing");
        }

        const response = await fetch(
          `${baseUrl.replace(/\/+$/, "")}/theses/mine`,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (response.status === 404) {
          if (!controller.signal.aborted) {
            setThesis(null);
            setStatus("ready");
          }
          return;
        }

        if (!response.ok) throw new Error("Could not load submission");

        const result: unknown = await response.json();

        if (!isThesis(result)) {
          throw new Error("Unexpected submission response");
        }

        if (!controller.signal.aborted) {
          setThesis(result);
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    void loadSubmission();
    return () => controller.abort();
  }, [accessToken, refresh]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (category !== "thesis" && category !== "project") {
      setError("Choose Thesis or Project.");
      return;
    }

    if (!file || !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Choose a PDF file.");
      return;
    }

    const baseUrl = import.meta.env.VITE_API_BASE_URL;

    if (typeof baseUrl !== "string" || !baseUrl.trim()) {
      setError("API address is missing.");
      return;
    }

    const body = new FormData();
    body.append("category", category);
    body.append("file", file);

    setSubmitting(true);

    try {
      const response = await fetch(
        `${baseUrl.replace(/\/+$/, "")}/theses/submit`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body,
        },
      );

      if (!response.ok) {
        let detail = "";

        try {
          const result: unknown = await response.json();

          if (
            typeof result === "object" &&
            result !== null &&
            "detail" in result &&
            typeof result.detail === "string"
          ) {
            detail = result.detail;
          }
        } catch {
          // Keep a readable fallback if the server returns non-JSON.
        }

        throw new Error(detail || "The PDF could not be submitted.");
      }

      const result: unknown = await response.json();

      if (!isThesis(result)) {
        throw new Error(
          "The server returned an unexpected submission response.",
        );
      }

      setThesis(result);
      setStatus("ready");
      setFile(null);
      setFileKey((value) => value + 1);
      setMessage(
        "Submission received. Its current status appears on the right.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The PDF could not be submitted.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className={styles.heading}>
        <h1>Final Thesis / Project</h1>
        <p>Submit your final PDF and follow its review status.</p>
      </div>

      <div className={styles.grid}>
        <section className={styles.panel} data-dashboard-search="Final Thesis">
          <p className={styles.eyebrow}>FINAL SUBMISSION</p>
          <h2>Submit manuscript</h2>
          <p className={styles.help}>
            Select the category for your academic level. The backend checks
            whether your group can submit it.
          </p>

          <form
            className={styles.form}
            onSubmit={(event) => void handleSubmit(event)}
          >
            <label htmlFor="final-category">Category</label>
            <select
              id="final-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              disabled={submitting}
              required
            >
              <option value="">Choose a category</option>
              <option value="thesis">Thesis</option>
              <option value="project">Project</option>
            </select>

            <label htmlFor="final-pdf">Manuscript PDF</label>
            <input
              key={fileKey}
              id="final-pdf"
              type="file"
              accept=".pdf,application/pdf"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              disabled={submitting}
              required
            />

            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}

            {message && (
              <p className={styles.success} role="status">
                {message}
              </p>
            )}

            <button type="submit" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit PDF"}
            </button>
          </form>
        </section>

        <section
          className={styles.panel}
          data-dashboard-search="Submission Status"
        >
          <div className={styles.statusHeader}>
            <div>
              <p className={styles.eyebrow}>REVIEW STATUS</p>
              <h2>Your submission</h2>
            </div>

            <button
              type="button"
              className={styles.refresh}
              onClick={() => setRefresh((value) => value + 1)}
              disabled={status === "loading"}
            >
              Refresh
            </button>
          </div>

          {status === "loading" && (
            <p className={styles.statusMessage} role="status">
              Loading submission…
            </p>
          )}

          {status === "error" && (
            <p className={styles.statusMessage} role="alert">
              Submission status couldn’t be loaded. Try Refresh.
            </p>
          )}

          {status === "ready" && !thesis && (
            <div className={styles.empty}>
              <span aria-hidden="true">◇</span>
              <strong>No submission available</strong>
              <p>Your review status will appear after submission.</p>
            </div>
          )}

          {status === "ready" && thesis && (
            <div className={styles.result}>
              <span className={styles.badge}>
                {readableStatus(thesis.status)}
              </span>

              <div className={styles.detail}>
                <span>Category</span>
                <strong>{readableStatus(thesis.category)}</strong>
              </div>

              <div className={styles.detail}>
                <span>Published</span>
                <strong>{thesis.is_published ? "Yes" : "No"}</strong>
              </div>

              {thesis.feedback && (
                <div className={styles.detail}>
                  <span>Review feedback</span>
                  <strong>{thesis.feedback}</strong>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
