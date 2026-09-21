import { useMemo, useState } from "react";
import styles from "./AdminDashboard.module.css";

type Student = {
  id: number;
  name: string;
  email: string;
  studentId: string;
  department: string;
  level: string;
  term: string;
  section: string;
  active: boolean;
};

const initialStudents: Student[] = [
  {
    id: 1,
    name: "Sadik Hasan",
    email: "sadik@example.edu",
    studentId: "2021-1-60-001",
    department: "CSE",
    level: "3",
    term: "2",
    section: "A",
    active: true,
  },
  {
    id: 2,
    name: "Afsana Rahman",
    email: "afsana@example.edu",
    studentId: "2021-1-60-002",
    department: "CSE",
    level: "3",
    term: "2",
    section: "A",
    active: true,
  },
  {
    id: 3,
    name: "Imran Hossain",
    email: "imran@example.edu",
    studentId: "2021-1-60-003",
    department: "CSE",
    level: "3",
    term: "2",
    section: "A",
    active: false,
  },
];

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

export default function AdminStudents() {
  const [students, setStudents] = useState(initialStudents);
  const [query, setQuery] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [message, setMessage] = useState("");

  const filteredStudents = useMemo(() => {
    const cleanQuery = query.trim().toLowerCase();

    if (!cleanQuery) return students;

    return students.filter((student) =>
      [
        student.name,
        student.email,
        student.studentId,
        student.department,
        student.section,
      ].some((value) => value.toLowerCase().includes(cleanQuery)),
    );
  }, [query, students]);

  function importPreview() {
    if (!selectedFile) {
      setMessage("Choose a CSV file first.");
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      setMessage("Choose a file with the .csv extension.");
      return;
    }

    setMessage(
      `${selectedFile.name} is ready for preview. The file was not uploaded or imported.`,
    );
    setSelectedFile(null);
    setFileKey((previous) => previous + 1);
  }

  function toggleAccount(studentId: number) {
    setStudents((previous) =>
      previous.map((student) =>
        student.id === studentId
          ? { ...student, active: !student.active }
          : student,
      ),
    );

    const student = students.find((item) => item.id === studentId);

    if (student) {
      setMessage(
        `${student.name} was ${
          student.active ? "deactivated" : "reactivated"
        } in this preview only.`,
      );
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

      <p className={styles.notice}>
        Sample student data only. Import and account-status changes are not sent
        to the server.
      </p>

      {message && (
        <p className={styles.successMessage} role="status">
          {message}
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
              onChange={(event) =>
                setSelectedFile(event.target.files?.[0] ?? null)
              }
            />

            <button
              type="button"
              className={styles.primaryButton}
              onClick={importPreview}
            >
              Import preview
            </button>
          </div>
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>STUDENT DIRECTORY</p>
            <h2>All students ({filteredStudents.length})</h2>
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

        {filteredStudents.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>No students found</strong>
            <p>Try a different name, email, or student ID.</p>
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
                      ID: {student.studentId} · {student.department}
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
                      student.active
                        ? styles.statusActive
                        : styles.statusInactive
                    }
                  >
                    {student.active ? "Active" : "Inactive"}
                  </span>

                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => toggleAccount(student.id)}
                  >
                    {student.active ? "Deactivate" : "Reactivate"}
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
