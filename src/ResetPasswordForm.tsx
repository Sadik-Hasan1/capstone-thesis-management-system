import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { resetPassword } from "./lib/auth";
import PasswordField from "./PasswordField";
import styles from "./App.module.css";

type ResetPasswordFormProps = {
  token: string;
  onBack: () => void;
  onRequestNewLink: () => void;
};

export default function ResetPasswordForm({
  token,
  onBack,
  onRequestNewLink,
}: ResetPasswordFormProps) {
  const requestInProgress = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestInProgress.current) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const password = String(formData.get("new_password") ?? "");
    const confirmation = String(formData.get("confirm_password") ?? "");

    setError("");

    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }

    requestInProgress.current = true;
    setIsSubmitting(true);

    try {
      await resetPassword(token, password);
      form.reset();
      setIsComplete(true);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Could not connect to the server. Please try again."
          : err instanceof Error
            ? err.message
            : "Could not reset your password. Please try again.",
      );
    } finally {
      requestInProgress.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="reset-title">
      <p className={styles.brand}>ProjectSphere</p>

      <h1 id="reset-title" className={styles.title}>
        {isComplete ? "Password updated" : "Set a new password"}
      </h1>

      {isComplete ? (
        <p className={styles.successMessage} role="status">
          Your password has been updated. Sign in with your new password.
        </p>
      ) : !token.trim() ? (
        <p className={styles.errorMessage} role="alert">
          This link is missing its reset token. Request a new link below.
        </p>
      ) : (
        <>
          <p className={styles.description}>
            Enter your new password twice to confirm it.
          </p>

          <form
            className={styles.loginFields}
            onSubmit={handleSubmit}
            aria-busy={isSubmitting}
          >
            <PasswordField
              name="new_password"
              label="New password"
              placeholder="Enter your new password"
              autoComplete="new-password"
              disabled={isSubmitting}
            />

            <PasswordField
              name="confirm_password"
              label="Confirm password"
              placeholder="Enter the same password again"
              autoComplete="new-password"
              disabled={isSubmitting}
            />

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
              {isSubmitting ? "Updating…" : "Update password"}
            </button>
          </form>
        </>
      )}

      {!isComplete && (
        <button
          type="button"
          className={styles.authSwitch}
          onClick={onRequestNewLink}
          disabled={isSubmitting}
        >
          Request a new reset link
        </button>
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
