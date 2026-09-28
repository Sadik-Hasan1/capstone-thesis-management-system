import { useEffect, useMemo, useState } from "react";
import styles from "./AdminDashboard.module.css";

type Student = {
  id: number;
  name: string;
  email: string;
  student_id: string;
  department: string;
  level: string;
  term: string;
  section: string;
  is_active: boolean;
  is_verified: boolean;
};

type BulkImportResult = {
  created: number;
  skipped: number;
  skipped_emails: string[];
};

type AdminStudentsProps = {
  accessToken: string;
};

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "ST"
  );
}

function apiUrl(path: string): string {
  const base = import.meta.env.VITE_API_BASE_URL;

  if (typeof base !== "string" || !base.trim()) {
    throw new Error("API address is missing. Check VITE_API_BASE_URL.");
  }

  const url = new URL(base);
  url.pathname = `${url.pathname.replace(/\/+$/, "")}${path}`;
  return url.toString();
}

async function apiRequest<T>(
  path: string,
  accessToken: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...options.headers,
    },
  });

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Session expired. Sign out and sign in again.");
    }

    if (response.status === 403) {
      throw new Error("This account does not have admin access.");
    }

    const detail =
      body &&
      typeof body === "object" &&
      "detail" in body &&
      typeof body.detail === "string"
        ? body.detail
        : `Request failed (${response.status}). Please try again.`;

    throw new Error(detail);
  }

  return body as T;
}

export default function AdminStudents({ accessToken }: AdminStudentsProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [importing, setImporting] = useState(false);
  const [changingId, setChangingId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadStudents() {
      setLoading(true);
      setLoadError("");

      try {
        const result = await apiRequest<Student[]>(
          "/admin/students",
          accessToken,
          { signal: controller.signal },
        );

        if (!Array.isArray(result)) {
          throw new Error("The server returned an unexpected student list.");
        }

        setStudents(result);
      } catch (error) {
        if (controller.signal.aborted) return;

        setLoadError(
          error instanceof Error ? error.message : "Could not load students.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadStudents();

    return () => controller.abort();
  }, [accessToken, refreshKey]);

  const filteredStudents = useMemo(() => {
    const cleanQuery = query.trim().toLowerCase();

    if (!cleanQuery) return students;

    return students.filter((student) =>
      [
        student.name,
        student.email,
        student.student_id,
        student.department,
        student.section,
      ].some((value) => value.toLowerCase().includes(cleanQuery)),
    );
  }, [query, students]);

  async function importStudents() {
    setMessage("");
    setActionError("");

    if (!selectedFile) {
      setActionError("Choose a CSV file first.");
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      setActionError("Choose a file with the .csv extension.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    setImporting(true);

    try {
      const result = await apiRequest<BulkImportResult>(
        "/admin/students/bulk-import",
        accessToken,
        { method: "POST", body: formData },
      );

      setMessage(
        `Import complete: ${result.created} created, ${result.skipped} skipped.`,
      );
      setSelectedFile(null);
      setFileKey((previous) => previous + 1);
      setRefreshKey((previous) => previous + 1);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Could not import students.",
      );
    } finally {
      setImporting(false);
    }
  }

  async function toggleAccount(student: Student) {
    setMessage("");
    setActionError("");
    setChangingId(student.id);

    const action = student.is_active ? "deactivate" : "reactivate";

    try {
      await apiRequest<{ message: string }>(
        `/admin/users/${student.id}/${action}`,
        accessToken,
        { method: "POST" },
      );

      setStudents((previous) =>
        previous.map((item) =>
          item.id === student.id
            ? { ...item, is_active: !student.is_active }
            : item,
        ),
      );

      setMessage(
        `${student.name} was ${
          student.is_active ? "deactivated" : "reactivated"
        }.`,
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Could not update account status.",
      );
    } finally {
      setChangingId(null);
    }
  }

  return (
    <>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>ADMIN PORTAL</p>
          <h1>Student Management</h1>
          <p>Import student records and manage account access.</p>
        </div>
      </div>

      {message && (
        <p className={styles.successMessage} role="status">
          {message}
        </p>
      )}

      {actionError && (
        <p className={styles.errorMessage} role="alert">
          {actionError}
        </p>
      )}

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>BULK IMPORT</p>
            <h2>Import a student CSV</h2>
          </div>
        </div>

        <div className={styles.importRow}>
          <div>
            <strong>Required CSV columns</strong>
            <p>name, email, student_id, department, level, term, section</p>
          </div>

          <div className={styles.importActions}>
            <input
              key={fileKey}
              id="student-csv"
              type="file"
              accept=".csv,text/csv"
              disabled={importing}
              onChange={(event) =>
                setSelectedFile(event.target.files?.[0] ?? null)
              }
            />

            <button
              type="button"
              className={styles.primaryButton}
              onClick={importStudents}
              disabled={importing || !selectedFile}
            >
              {importing ? "Importing…" : "Import students"}
            </button>
          </div>
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>STUDENT DIRECTORY</p>
            <h2>All students ({loading ? "…" : filteredStudents.length})</h2>
          </div>

          <div className={styles.searchField}>
            <label htmlFor="student-search">Search students</label>
            <input
              id="student-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name, ID, email…"
            />
          </div>
        </div>

        {loading ? (
          <div className={styles.emptyState}>
            <strong>Loading students…</strong>
          </div>
        ) : loadError ? (
          <div className={styles.emptyState} role="alert">
            <strong>Could not load students</strong>
            <p>{loadError}</p>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setRefreshKey((previous) => previous + 1)}
            >
              Try again
            </button>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>
              {query.trim() ? "No matching students" : "No students yet"}
            </strong>
            <p>
              {query.trim()
                ? "Try a different name, email, or student ID."
                : "Imported students will appear here."}
            </p>
          </div>
        ) : (
          <div className={styles.studentList}>
            {filteredStudents.map((student) => (
              <article className={styles.studentRow} key={student.id}>
                <div className={styles.supervisorIdentity}>
                  <span className={styles.supervisorInitials}>
                    {initials(student.name)}
                  </span>

                  <div>
                    <h3>{student.name}</h3>
                    <p>{student.email}</p>
                    <p>
                      ID: {student.student_id} · {student.department}
                    </p>
                  </div>
                </div>

                <div className={styles.studentAcademicInfo}>
                  <span>Level {student.level}</span>
                  <span>Term {student.term}</span>
                  <span>Section {student.section}</span>
                </div>

                <div className={styles.studentActions}>
                  <span
                    className={
                      student.is_active
                        ? styles.statusActive
                        : styles.statusInactive
                    }
                  >
                    {student.is_active ? "Active" : "Inactive"}
                  </span>

                  <button
                    type="button"
                    className={styles.secondaryButton}
                    disabled={changingId === student.id}
                    onClick={() => toggleAccount(student)}
                  >
                    {changingId === student.id
                      ? "Updating…"
                      : student.is_active
                        ? "Deactivate"
                        : "Reactivate"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
