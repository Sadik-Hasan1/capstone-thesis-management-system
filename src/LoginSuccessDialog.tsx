import { useEffect, useRef } from "react";
import styles from "./App.module.css";

type LoginSuccessDialogProps = {
  name: string;
  role: string;
  onClose: () => void;
};

export default function LoginSuccessDialog({
  name,
  role,
  onClose,
}: LoginSuccessDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={styles.successDialog}
      aria-labelledby="login-success-title"
      aria-describedby="login-success-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className={styles.successIcon}>
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 3 3 5-6" />
        </svg>
      </div>

      <h2 id="login-success-title" className={styles.title}>
        Signed in successfully
      </h2>

      <p id="login-success-description" className={styles.description}>
        Welcome back, {name}!
      </p>

      <span className={styles.roleBadge}>{role}</span>

      <button
        type="button"
        className={styles.signInButton}
        onClick={onClose}
        autoFocus
      >
        {role === "student" ? "Go to dashboard" : "Close"}
      </button>
    </dialog>
  );
}
