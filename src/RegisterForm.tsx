import { useState } from "react";
import type { FormEvent } from "react";
import { registerAccount } from "./lib/auth";
import styles from "./App.module.css";
import PasswordField from "./PasswordField";
import VerifyEmailForm from "./VerifyEmailForm";

type RegisterFormProps = {
  onBack: () => void;
};

const academicFields = [
  { name: "student_id", label: "Student ID" },
  { name: "department", label: "Department" },
  { name: "level", label: "Level" },
  { name: "term", label: "Term" },
  { name: "section", label: "Section" },
];

export default function RegisterForm({ onBack }: RegisterFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isCreated, setIsCreated] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const read = (name: string) => String(formData.get(name) ?? "");

    const password = read("password");

    setError("");

    if (password !== read("confirm_password")) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      await registerAccount({
        name: read("name"),
        email: read("email"),
        password,
        student_id: read("student_id"),
        department: read("department"),
        level: read("level"),
        term: read("term"),
        section: read("section"),
      });
      setRegisteredEmail(read("email").trim());
      setIsCreated(true);
      setIsCreated(true);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Could not connect to the server. Please try again."
          : err instanceof Error
            ? err.message
            : "Could not create your account. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }
  if (isCreated) {
    return <VerifyEmailForm email={registeredEmail} onBack={onBack} />;
  }
  return (
    <section className={styles.card} aria-labelledby="register-title">
      <p className={styles.brand}>ProjectSphere</p>

      <h1 id="register-title" className={styles.title}>
        {isCreated ? "Verify your email" : "Create your account"}
      </h1>

      {isCreated ? (
        <p className={styles.successMessage} role="status">
          Your account has been created. Check your email for the verification
          code.
        </p>
      ) : (
        <>
          <p className={styles.description}>
            Enter your details to get started.
          </p>

          <form className={styles.loginFields} onSubmit={handleRegister}>
            <fieldset className={styles.registerFields} disabled={isSubmitting}>
              <label className={styles.field}>
                <span className={styles.label}>Full name</span>
                <input
                  name="name"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  className={styles.input}
                  required
                />
              </label>

              <label className={styles.field}>
                <span className={styles.label}>University email</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="Enter your university email"
                  className={styles.input}
                  required
                />
              </label>

              <PasswordField
                name="password"
                label="Password"
                placeholder="Create a password"
                disabled={isSubmitting}
              />

              <PasswordField
                name="confirm_password"
                label="Confirm password"
                placeholder="Enter the same password again"
                disabled={isSubmitting}
              />

              <div className={styles.academicGrid}>
                {academicFields.map((field) => (
                  <label key={field.name} className={styles.field}>
                    <span className={styles.label}>{field.label}</span>
                    <input
                      name={field.name}
                      type="text"
                      placeholder={`Enter your ${field.label.toLowerCase()}`}
                      className={styles.input}
                      required
                    />
                  </label>
                ))}
              </div>
            </fieldset>

            {error && (
              <p className={styles.errorMessage} role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className={styles.signInButton}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating account…" : "Create account"}
            </button>
          </form>
        </>
      )}

      <button
        type="button"
        className={`${styles.authSwitch} ${styles.backButton}`}
        onClick={onBack}
        disabled={isSubmitting}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m12 19-7-7 7-7" />
          <path d="M5 12h14" />
        </svg>

        <span>Back to sign in</span>
      </button>
    </section>
  );
}
