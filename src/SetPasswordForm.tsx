import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { setPassword } from "./lib/auth";
import PasswordField from "./PasswordField";
import styles from "./App.module.css";

type SetPasswordFormProps = {
  token: string;
  onBack: () => void;
};

export default function SetPasswordForm({
  token,
  onBack,
}: SetPasswordFormProps) {
  const requestInProgress = useRef(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (requestInProgress.current) return;

    const form = event.currentTarget;
    const formData = new FormData(form);

    const password = String(formData.get("password") ?? "");
    const confirmation = String(formData.get("confirm_password") ?? "");

    setError("");

    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    requestInProgress.current = true;
    setIsSubmitting(true);

    try {
      await setPassword(token, password);
      form.reset();
      setIsComplete(true);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Could not connect to the server. Please try again."
          : err instanceof Error
            ? err.message
            : "Could not set your password. Please try again.",
      );
    } finally {
      requestInProgress.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="set-password-title">
      <p className={styles.brand}>ProjectSphere</p>

      <h1 id="set-password-title" className={styles.title}>
        {isComplete ? "Password set successfully" : "Set your password"}
      </h1>

      {isComplete ? (
        <>
          <p className={styles.successMessage} role="status">
            Your password has been created successfully. You can now sign in to
            your ProjectSphere account.
          </p>

          <button
            type="button"
            className={styles.signInButton}
            onClick={onBack}
          >
            Back to Sign in
          </button>
        </>
      ) : !token.trim() ? (
        <>
          <p className={styles.errorMessage} role="alert">
            This invitation link is missing its token. Please contact your
            administrator and request a new invitation.
          </p>

          <button type="button" className={styles.authSwitch} onClick={onBack}>
            Back to Sign in
          </button>
        </>
      ) : (
        <>
          <p className={styles.description}>
            Welcome to ProjectSphere! Create a secure password to activate your
            account.
          </p>

          <form
            className={styles.loginFields}
            onSubmit={handleSubmit}
            aria-busy={isSubmitting}
          >
            <PasswordField
              name="password"
              label="New password"
              placeholder="Enter your new password"
              autoComplete="new-password"
              disabled={isSubmitting}
            />

            <PasswordField
              name="confirm_password"
              label="Confirm password"
              placeholder="Confirm your new password"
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
              {isSubmitting ? "Setting password…" : "Set Password"}
            </button>
          </form>

          <button
            type="button"
            className={`${styles.authSwitch} ${styles.backButton}`}
            onClick={onBack}
            disabled={isSubmitting}
          >
            Back to Sign in
          </button>
        </>
      )}
    </section>
  );
}
