import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import styles from "./StudentSettings.module.css";

type StudentSettingsProps = {
  name: string;
  accessToken: string;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onNameChange: (name: string) => void;
  onBack: () => void;
  profilePhoto: string | null;
  onProfilePhotoChange: (photo: string) => void;
};

function apiBase(): string {
  const value = import.meta.env.VITE_API_BASE_URL;
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("API address is missing.");
  }
  return value.replace(/\/+$/, "");
}

function resolvePhotoUrl(url: string): string {
  if (/^(https?:|data:)/i.test(url)) return url;
  return new URL(url, `${apiBase()}/`).toString();
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Request failed. Please try again.";
}

async function settingsRequest<T = unknown>(
  accessToken: string,
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${apiBase()}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(typeof options.body === "string" ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data && typeof data === "object" && "detail" in data
      ? (data as {detail?: unknown}).detail : null;
    throw new Error(typeof detail === "string" ? detail : `Request failed (${response.status}).`);
  }
  return data as T;
}

export default function StudentSettings({
  name,
  accessToken,
  theme,
  onToggleTheme,
  onNameChange,
  profilePhoto,
  onProfilePhotoChange,
  onBack,
}: StudentSettingsProps) {
  const [displayName, setDisplayName] = useState(name);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoInputKey, setPhotoInputKey] = useState(0);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [themeBusy, setThemeBusy] = useState(false);
  const [themeMessage, setThemeMessage] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadProfile() {
      try {
        const profile = await settingsRequest<{name: string; email: string}>(
          accessToken, "/settings/profile", { signal: controller.signal },
        );
        if (!controller.signal.aborted) {
          setDisplayName(profile.name);
          setEmail(profile.email);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setEmail("Unavailable");
          setMessage(errorMessage(error));
        }
      }
    }
    void loadProfile();
    return () => controller.abort();
  }, [accessToken]);

  async function handlePasswordSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passwordBusy) return;
    const form = event.currentTarget;

    const formData = new FormData(form);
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

    setPasswordBusy(true);
    setPasswordMessage("");
    try {
      await settingsRequest(accessToken, "/settings/change-password", {
        method: "POST",
        body: JSON.stringify({
          current_password: String(formData.get("current-password") ?? ""),
          new_password: newPassword,
        }),
      });
      form.reset();
      setPasswordMessage("Password changed successfully.");
    } catch (error) {
      setPasswordMessage(errorMessage(error));
    } finally {
      setPasswordBusy(false);
    }
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage("Choose an image file.");
      return;
    }
    setSelectedPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
    setMessage("");
  }

  async function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!displayName.trim()) {
      setMessage("Your display name cannot be empty.");
      return;
    }
    const nameChanged = displayName.trim() !== name;
    if (!nameChanged && !selectedPhoto) {
      setMessage("Choose a photo or change your name first.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      if (nameChanged) {
        const profile = await settingsRequest<{ name: string }>(
          accessToken, "/settings/profile", {
            method: "PATCH", body: JSON.stringify({ name: displayName.trim() }),
          },
        );
        setDisplayName(profile.name);
        onNameChange(profile.name);
      }

      if (selectedPhoto) {
        const body = new FormData();
        body.append("photo", selectedPhoto);
        const profile = await settingsRequest<{ photo_url: string | null }>(
          accessToken, "/settings/profile/photo", { method: "POST", body },
        );
        if (!profile.photo_url) {
          throw new Error("Photo uploaded, but the server did not return its URL.");
        }
        const photoUrl = resolvePhotoUrl(profile.photo_url);
        await new Promise<void>((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve();
          image.onerror = () => reject(new Error(
            "Photo uploaded, but its saved URL could not be displayed.",
          ));
          image.src = photoUrl;
        });
        setPhotoFailed(false);
        onProfilePhotoChange(photoUrl);
        setSelectedPhoto(null);
        setPhotoPreview(null);
        setPhotoInputKey((previous) => previous + 1);
      }

      setMessage(selectedPhoto ? "Profile photo saved." : "Display name saved.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function saveTheme() {
    if (themeBusy) return;
    const nextTheme = theme === "dark" ? "light" : "dark";
    setThemeBusy(true);
    setThemeMessage("");
    try {
      await settingsRequest(accessToken, "/settings/theme", {
        method: "PATCH", body: JSON.stringify({ theme: nextTheme }),
      });
      onToggleTheme();
      setThemeMessage("Theme saved to your account.");
    } catch (error) {
      setThemeMessage(errorMessage(error));
    } finally {
      setThemeBusy(false);
    }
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

      <div className={styles.settingsGrid}>
        <div className={styles.settingsColumn}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <p className={styles.eyebrow}>PROFILE</p>
              <h2>Your information</h2>
            </div>

            <span className={styles.avatar}>
              {photoPreview ? (
                <img src={photoPreview} alt="Selected profile preview" />
              ) : profilePhoto && !photoFailed ? (
                <img
                  src={profilePhoto}
                  alt=""
                  onError={() => setPhotoFailed(true)}
                />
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

          <input
            key={photoInputKey}
            id="student-profile-photo"
            className={styles.photoInput}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            disabled={busy}
          />
          {selectedPhoto && (
            <p className={styles.photoHint}>
              Selected: {selectedPhoto.name}. Press Save profile to upload it.
            </p>
          )}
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

            <button type="submit" className={styles.primaryButton} disabled={busy}>
              {busy ? "Saving…" : "Save profile"}
            </button>

            {message && (
              <p className={styles.statusMessage} role="status">
                {message}
              </p>
            )}
          </form>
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
              onClick={() => void saveTheme()}
              disabled={themeBusy}
            >
              {themeBusy ? "Saving…" : `Use ${theme === "dark" ? "light" : "dark"} mode`}
            </button>
          </div>
          {themeMessage && <p className={styles.statusMessage} role="status">{themeMessage}</p>}
        </section>
        <section className={styles.card}>
          <p className={styles.eyebrow}>SECURITY</p>
          <h2>Password & security</h2>
          <p className={styles.description}>
            Confirm your current password to set a new one.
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

              <button type="submit" className={styles.primaryButton} disabled={passwordBusy}>
                {passwordBusy ? "Saving…" : "Save new password"}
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
        <div className={styles.settingsColumn}>
        <section className={styles.card}>
          <p className={styles.eyebrow}>ACCOUNT DETAILS</p>
          <h2>Student information</h2>

          <div className={styles.infoList}>
            <div>
              <span>Full name</span>
              <strong>{name}</strong>
            </div>

            <div>
              <span>Email address</span>
              <strong>{email || "Loading…"}</strong>
            </div>
            <div><span>Account role</span><strong>Student</strong></div>
          </div>
        </section>
        <section className={styles.card}>
          <p className={styles.eyebrow}>NOTIFICATIONS</p>
          <h2>Updates</h2>
          <p className={styles.description}>
            Notification preferences are not available in account settings yet.
          </p>
        </section>
        </div>
      </div>
    </section>
  );
}
