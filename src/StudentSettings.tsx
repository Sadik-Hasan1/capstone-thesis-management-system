import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import styles from "./StudentSettings.module.css";

type StudentSettingsProps = {
  name: string;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onBack: () => void;
  profilePhoto: string | null;
  onProfilePhotoChange: (photo: string) => void;
};

export default function StudentSettings({
  name,
  theme,
  onToggleTheme,
  profilePhoto,
  onProfilePhotoChange,
  onBack,
}: StudentSettingsProps) {
  const [displayName, setDisplayName] = useState(name);
  const [message, setMessage] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [deadlineNotifications, setDeadlineNotifications] = useState(true);
  const [messageNotifications, setMessageNotifications] = useState(true);

  function handlePasswordSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const newPassword = String(formData.get("new-password") ?? "");
    const confirmPassword = String(formData.get("confirm-password") ?? "");

    if (newPassword.length < 8) {
      setPasswordMessage("Password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage("Passwords do not match.");
      return;
    }

    setPasswordMessage(
      "Password form is ready. It will work after backend connection.",
    );
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      const photo = String(reader.result);

      setPhotoPreview(photo);
      onProfilePhotoChange(photo);
    };

    reader.readAsDataURL(file);
  }

  function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!displayName.trim()) {
      setMessage("Your display name cannot be empty.");
      return;
    }

    setMessage("Profile changes are saved in this UI preview only.");
  }

  return (
    <section className={styles.settingsPage}>
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>ACCOUNT</p>
          <h1>Profile & Settings</h1>
          <p>Manage your profile, appearance, and account preferences.</p>
        </div>

        <button type="button" className={styles.backButton} onClick={onBack}>
          ← Back to dashboard
        </button>
      </div>

      <p className={styles.notice}>
        Some account actions will be connected after backend integration.
      </p>

      <div className={styles.settingsGrid}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <p className={styles.eyebrow}>PROFILE</p>
              <h2>Your information</h2>
              {profilePhoto && (
                <img
                  src={profilePhoto}
                  alt="Profile preview"
                  className={styles.profilePhoto}
                />
              )}
            </div>

            <span className={styles.avatar}>
              {photoPreview ? (
                <img src={photoPreview} alt={`${name} profile`} />
              ) : (
                name
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase()
              )}
            </span>
          </div>
          <label htmlFor="student-profile-photo">Profile photo</label>

          <input type="file" accept="image/*" onChange={handlePhotoChange} />
          <form className={styles.form} onSubmit={handleProfileSave}>
            <label htmlFor="student-display-name">Display name</label>
            <input
              id="student-display-name"
              value={displayName}
              onChange={(event) => {
                setDisplayName(event.target.value);
                setMessage("");
              }}
              placeholder="Enter your name"
            />

            <label>Account role</label>
            <div className={styles.readonlyField}>Student</div>

            <button type="submit" className={styles.primaryButton}>
              Save profile
            </button>

            {message && (
              <p className={styles.statusMessage} role="status">
                {message}
              </p>
            )}
          </form>
        </section>

        <section className={styles.card}>
          <p className={styles.eyebrow}>ACCOUNT DETAILS</p>
          <h2>Student information</h2>

          <div className={styles.infoList}>
            <div>
              <span>Full name</span>
              <strong>{displayName || "Not available"}</strong>
            </div>

            <div>
              <span>Email address</span>
              <strong>Will appear after backend connection</strong>
            </div>

            <div>
              <span>Student ID</span>
              <strong>Will appear after backend connection</strong>
            </div>

            <div>
              <span>Department</span>
              <strong>Will appear after backend connection</strong>
            </div>

            <div>
              <span>Academic term</span>
              <strong>Will appear after backend connection</strong>
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <p className={styles.eyebrow}>APPEARANCE</p>
          <h2>Theme preference</h2>
          <p className={styles.description}>
            Choose the appearance that feels most comfortable for you.
          </p>

          <div className={styles.themeRow}>
            <div>
              <strong>{theme === "dark" ? "Dark mode" : "Light mode"}</strong>
              <span>
                {theme === "dark"
                  ? "Low-light workspace appearance"
                  : "Bright workspace appearance"}
              </span>
            </div>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={onToggleTheme}
            >
              Use {theme === "dark" ? "light" : "dark"} mode
            </button>
          </div>
        </section>

        <section className={styles.card}>
          <p className={styles.eyebrow}>NOTIFICATIONS</p>
          <h2>Notification preferences</h2>
          <p className={styles.description}>
            Choose which updates you want to receive.
          </p>

          <div className={styles.preferenceList}>
            <label className={styles.preferenceRow}>
              <span>
                <strong>Deadline reminders</strong>
                <small>Get reminders before task deadlines.</small>
              </span>

              <input
                type="checkbox"
                checked={deadlineNotifications}
                onChange={(event) =>
                  setDeadlineNotifications(event.target.checked)
                }
              />
            </label>

            <label className={styles.preferenceRow}>
              <span>
                <strong>Group messages</strong>
                <small>Get notified when your group receives a message.</small>
              </span>

              <input
                type="checkbox"
                checked={messageNotifications}
                onChange={(event) =>
                  setMessageNotifications(event.target.checked)
                }
              />
            </label>
          </div>
        </section>

        <section className={styles.card}>
          <p className={styles.eyebrow}>SECURITY</p>
          <h2>Password & security</h2>
          <p className={styles.description}>
            Change your password securely. Password updates will be activated
            after the account settings API is connected.
          </p>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => {
              setPasswordOpen((previous) => !previous);
              setPasswordMessage("");
            }}
          >
            {passwordOpen ? "Close password form" : "Change password"}
          </button>

          {passwordOpen && (
            <form className={styles.form} onSubmit={handlePasswordSave}>
              <label htmlFor="current-password">Current password</label>
              <input
                id="current-password"
                name="current-password"
                type="password"
                placeholder="Enter current password"
                required
              />

              <label htmlFor="new-password">New password</label>
              <input
                id="new-password"
                name="new-password"
                type="password"
                placeholder="Minimum 8 characters"
                required
              />

              <label htmlFor="confirm-password">Confirm new password</label>
              <input
                id="confirm-password"
                name="confirm-password"
                type="password"
                placeholder="Repeat new password"
                required
              />

              <button type="submit" className={styles.primaryButton}>
                Save new password
              </button>

              {passwordMessage && (
                <p className={styles.statusMessage} role="status">
                  {passwordMessage}
                </p>
              )}
            </form>
          )}
        </section>
      </div>
    </section>
  );
}
