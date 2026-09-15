import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { forgotPassword } from "./lib/auth";
import styles from "./App.module.css";

type ForgotPasswordFormProps = {
  onBack: () => void;
};

export default function ForgotPasswordForm({
  onBack,
}: ForgotPasswordFormProps) {
  const requestInProgress = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestInProgress.current) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();

    requestInProgress.current = true;
    setIsSubmitting(true);
    setError("");
    setMessage("");

    try {
      const responseMessage = await forgotPassword(email);
      setMessage(responseMessage);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Could not connect to the server. Please try again."
          : err instanceof Error
            ? err.message
            : "Could not request a password reset. Please try again.",
      );
    } finally {
      requestInProgress.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="forgot-title">
      <p className={styles.brand}>ProjectSphere</p>

      <h1 id="forgot-title" className={styles.title}>
        Forgot password?
      </h1>

      <p className={styles.description}>
        Enter your account email to request password reset instructions.
      </p>

      <form
        className={styles.loginFields}
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
      >
        <div className={styles.field}>
          <label htmlFor="reset-email" className={styles.label}>
            University email
          </label>

          <input
            id="reset-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Enter your university email"
            className={styles.input}
            disabled={isSubmitting}
            onChange={() => {
              setError("");
              setMessage("");
            }}
            required
          />
        </div>

        {error && (
          <p className={styles.errorMessage} role="alert">
            {error}
          </p>
        )}

        {message && (
          <p className={styles.successMessage} role="status">
            {message}
          </p>
        )}

        <button
          type="submit"
          className={styles.signInButton}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Sending…" : "Send reset instructions"}
        </button>
      </form>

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
