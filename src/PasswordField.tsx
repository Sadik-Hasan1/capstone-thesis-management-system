import { useId, useState } from "react";
import styles from "./App.module.css";

type PasswordFieldProps = {
  name: string;
  label: string;
  placeholder: string;
  autoComplete?: "new-password" | "current-password";
  disabled?: boolean;
};

export default function PasswordField({
  name,
  label,
  placeholder,
  autoComplete = "new-password",
  disabled = false,
}: PasswordFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>

      <div className={styles.passwordField}>
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className={`${styles.input} ${styles.passwordInput}`}
          disabled={disabled}
          required
        />

        <button
          type="button"
          className={styles.passwordToggle}
          onClick={() => setVisible((previous) => !previous)}
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-controls={id}
          title={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          disabled={disabled}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {visible ? (
              <>
                <path d="m3 3 18 18" />
                <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                <path d="M9.9 5.2A10.9 10.9 0 0 1 12 5c7 0 10 7 10 7a16.9 16.9 0 0 1-3.1 4.2" />
                <path d="M6.5 6.5A17.3 17.3 0 0 0 2 12s3 7 10 7a10.7 10.7 0 0 0 5.5-1.5" />
              </>
            ) : (
              <>
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          </svg>
        </button>
      </div>
    </div>
  );
}
