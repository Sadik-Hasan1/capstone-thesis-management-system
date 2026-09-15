import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { resendVerification, verifyEmail } from "./lib/auth";
import styles from "./App.module.css";

type VerifyEmailFormProps = {
  email: string;
  onBack: () => void;
};

export default function VerifyEmailForm({
  email,
  onBack,
}: VerifyEmailFormProps) {
  const emailInput = useRef<HTMLInputElement>(null);
  const requestInProgress = useRef(false);

  const [emailValue, setEmailValue] = useState(email);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState<"verify" | "resend" | null>(null);
  const [isVerified, setIsVerified] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const isBusy = pending !== null;

  function showError(err: unknown) {
    setError(
      err instanceof TypeError
        ? "Could not connect to the server. Please try again."
        : err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
    );
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestInProgress.current) return;

    setError("");
    setNotice("");

    if (!/^[0-9]{6}$/.test(code.trim())) {
      setError("Enter the 6-digit code from your email.");
      return;
    }

    requestInProgress.current = true;
    setPending("verify");

    try {
      await verifyEmail(emailValue.trim(), code.trim());
      setIsVerified(true);
      setCode("");
    } catch (err) {
      showError(err);
    } finally {
      requestInProgress.current = false;
      setPending(null);
    }
  }

  async function handleResend() {
    if (requestInProgress.current) return;

    setError("");
    setNotice("");

    // Resending needs a valid email, but does not need a code.
    if (!emailInput.current?.reportValidity()) return;

    requestInProgress.current = true;
    setPending("resend");

    try {
      const message = await resendVerification(emailValue.trim());
      setNotice(message);
      setCode("");
    } catch (err) {
      showError(err);
    } finally {
      requestInProgress.current = false;
      setPending(null);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="verify-title">
      <p className={styles.brand}>ProjectSphere</p>

      <h1 id="verify-title" className={styles.title}>
        {isVerified ? "Email verified" : "Verify your email"}
      </h1>

      {isVerified ? (
        <p className={styles.successMessage} role="status">
          Your email has been verified. You can now sign in.
        </p>
      ) : (
        <>
          <p className={styles.description}>
            Enter the 6-digit code sent to your university email.
          </p>

          <form
            className={styles.loginFields}
            onSubmit={handleVerify}
            aria-busy={isBusy}
          >
            <div className={styles.field}>
              <label htmlFor="verify-email" className={styles.label}>
                University email
              </label>

              <input
                ref={emailInput}
                id="verify-email"
                name="email"
                type="email"
                value={emailValue}
                onChange={(event) => {
                  setEmailValue(event.target.value);
                  setCode("");
                  setError("");
                  setNotice("");
                }}
                autoComplete="email"
                className={styles.input}
                placeholder="Enter your university email"
                disabled={isBusy}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="verify-code" className={styles.label}>
                Verification code
              </label>

              <input
                id="verify-code"
                name="code"
                type="text"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setError("");
                }}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                minLength={6}
                maxLength={6}
                title="Enter the 6-digit code from your email"
                placeholder="Enter 6-digit code"
                className={styles.input}
                disabled={isBusy}
                required
              />
            </div>

            {error && (
              <p className={styles.errorMessage} role="alert">
                {error}
              </p>
            )}

            {notice && (
              <p className={styles.successMessage} role="status">
                {notice}
              </p>
            )}

            <button
              type="submit"
              className={styles.signInButton}
              disabled={isBusy}
            >
              {pending === "verify" ? "Verifying…" : "Verify email"}
            </button>

            <button
              type="button"
              className={`${styles.authSwitch} ${styles.backButton}`}
              onClick={handleResend}
              disabled={isBusy}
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
                <path d="M20 7v5h-5" />
                <path d="M4 17v-5h5" />
                <path d="M6.1 7a7 7 0 0 1 11.6-1L20 9" />
                <path d="M4 15l2.3 3A7 7 0 0 0 17.9 17" />
              </svg>

              <span>{pending === "resend" ? "Sending…" : "Resend code"}</span>
            </button>
          </form>
        </>
      )}

      <button
        type="button"
        className={`${styles.authSwitch} ${styles.backButton}`}
        onClick={onBack}
        disabled={isBusy}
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
