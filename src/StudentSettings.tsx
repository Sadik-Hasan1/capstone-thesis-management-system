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
  const [activeSettingsSection, setActiveSettingsSection] = useState<
    "profile" | "appearance" | "security"
  >("profile");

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

  async function saveTheme(nextTheme: "light" | "dark") {
    if (themeBusy || nextTheme === theme) return;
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
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <button type="button" onClick={onBack}>Dashboard</button>
        <span aria-hidden="true">›</span>
        <span>Account settings</span>
      </nav>

      <header className={styles.hero}>
        <div className={styles.heroCopy}>
          <h1>Profile & settings</h1>
          <p>Manage your profile, privacy and preferences in one place.</p>
        </div>
        <div className={styles.heroIdentity}>
          <span className={styles.heroAvatar}>
            {photoPreview ? (
              <img src={photoPreview} alt="Selected profile preview" />
            ) : profilePhoto && !photoFailed ? (
              <img src={profilePhoto} alt="" onError={() => setPhotoFailed(true)} />
            ) : (
              name.split(/\s+/).filter(Boolean).slice(0, 2)
                .map((part) => part[0]).join("").toUpperCase()
            )}
          </span>
          <div className={styles.heroPerson}>
            <strong>{name}</strong>
            <span>{email || "Student account"}</span>
            <small>STUDENT</small>
          </div>
        </div>
      </header>

      <nav className={styles.sectionNav} aria-label="Settings sections">
        <a
          href="#student-profile-panel"
          className={activeSettingsSection === "profile" ? styles.activeSection : undefined}
          onClick={() => setActiveSettingsSection("profile")}
          aria-current={activeSettingsSection === "profile" ? "location" : undefined}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
          Profile
        </a>
        <a
          href="#student-appearance-panel"
          className={activeSettingsSection === "appearance" ? styles.activeSection : undefined}
          onClick={() => setActiveSettingsSection("appearance")}
          aria-current={activeSettingsSection === "appearance" ? "location" : undefined}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5" /></svg>
          Appearance
        </a>
        <a
          href="#student-security-panel"
          className={activeSettingsSection === "security" ? styles.activeSection : undefined}
          onClick={() => setActiveSettingsSection("security")}
          aria-current={activeSettingsSection === "security" ? "location" : undefined}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m12 2 8 4v6c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-4Z" /><path d="m9 12 2 2 4-4" /></svg>
          Security
        </a>
      </nav>

      <div className={styles.settingsGrid}>
        <section className={[styles.card, styles.profileCard].join(" ")} id="student-profile-panel">
          <div className={styles.cardHeading}>
            <span className={styles.cardIcon} aria-hidden="true">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4L16.5 3.5Z" />
              </svg>
            </span>
            <div>
              <h2>Personal information</h2>
              <p>Update the details your team sees across ProjectSphere.</p>
            </div>
          </div>

          <div className={styles.profileFields}>
            <p className={styles.fieldCaption}>Profile photo</p>
            <label className={styles.uploadSurface}>
              <input
                key={photoInputKey}
                className={styles.photoInput}
                type="file"
                accept="image/*"
                aria-label="Choose profile photo"
                onChange={handlePhotoChange}
                disabled={busy}
              />
              <span className={styles.uploadAvatar} aria-hidden="true">
                {photoPreview ? (
                  <img src={photoPreview} alt="" />
                ) : profilePhoto && !photoFailed ? (
                  <img src={profilePhoto} alt="" onError={() => setPhotoFailed(true)} />
                ) : (
                  name.split(/\s+/).filter(Boolean).slice(0, 2)
                    .map((part) => part[0]).join("").toUpperCase()
                )}
              </span>
              <span className={styles.uploadCopy}>
                <strong>{selectedPhoto ? selectedPhoto.name : "Choose a new photo"}</strong>
                <small>{selectedPhoto ? "Ready to upload when you save" : "Upload an image to personalize your account."}</small>
              </span>
              <span className={styles.browseButton}>Browse</span>
            </label>
            {selectedPhoto && <p className={styles.photoHint}>Press Save changes to upload your photo.</p>}

            <form className={styles.profileForm} onSubmit={handleProfileSave}>
              <label htmlFor="student-display-name" className={styles.fieldCaption}>Display name</label>
              <input
                id="student-display-name"
                value={displayName}
                onChange={(event) => {
                  setDisplayName(event.target.value);
                  setMessage("");
                }}
                placeholder="Enter your name"
              />

              <span className={styles.fieldCaption}>Account role</span>
              <div className={styles.readonlyField}>Student <small>LOCKED</small></div>
              <p className={styles.roleHint}>Your account role cannot be changed here.</p>

              <div className={styles.profileFooter}>
                <span>Save your changes to update your profile.</span>
                <button type="submit" className={styles.primaryButton} disabled={busy}>
                  {busy ? "Saving…" : "Save changes"}
                  {!busy && <span aria-hidden="true">→</span>}
                </button>
              </div>
              {message && <p className={styles.statusMessage} role="status">{message}</p>}
            </form>
          </div>
        </section>

        <div className={styles.sideColumn}>
          <section className={styles.card} id="student-appearance-panel">
            <div className={styles.cardHeading}>
              <span className={styles.cardIcon} aria-hidden="true">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </svg>
              </span>
              <div>
                <h2>Appearance</h2>
                <p>Set a comfortable look for your workspace.</p>
              </div>
            </div>
            <div className={styles.themeChoices} role="group" aria-label="Theme preference">
              <button
                type="button"
                className={[styles.themeChoice, theme === "light" ? styles.selectedTheme : ""].join(" ")}
                onClick={() => void saveTheme("light")}
                disabled={themeBusy}
                aria-pressed={theme === "light"}
              >
                <span className={styles.themeGlyph} aria-hidden="true">☼</span>
                <strong>Light</strong>
                <small>Bright and clear</small>
                {theme === "light" && <span className={styles.themeCheck} aria-hidden="true">✓</span>}
              </button>
              <button
                type="button"
                className={[styles.themeChoice, theme === "dark" ? styles.selectedTheme : ""].join(" ")}
                onClick={() => void saveTheme("dark")}
                disabled={themeBusy}
                aria-pressed={theme === "dark"}
              >
                <span className={styles.themeGlyph} aria-hidden="true">☾</span>
                <strong>Dark</strong>
                <small>Easy on the eyes</small>
                {theme === "dark" && <span className={styles.themeCheck} aria-hidden="true">✓</span>}
              </button>
            </div>
            {themeMessage && <p className={styles.statusMessage} role="status">{themeMessage}</p>}
          </section>

          <section className={styles.card} id="student-security-panel">
            <div className={styles.cardHeading}>
              <span className={styles.cardIcon} aria-hidden="true">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>
              </span>
              <div>
                <h2>Security</h2>
                <p>Keep your account credentials up to date.</p>
              </div>
            </div>
            <button
              type="button"
              className={styles.securityToggle}
              aria-expanded={passwordOpen}
              aria-controls="student-password-form"
              onClick={() => {
                setPasswordOpen((previous) => !previous);
                setPasswordMessage("");
              }}
            >
              {passwordOpen ? "Close password form" : "Change password"}
              <span aria-hidden="true">{passwordOpen ? "⌃" : "›"}</span>
            </button>

            {passwordOpen && (
              <form id="student-password-form" className={styles.passwordForm} onSubmit={handlePasswordSave}>
                <label htmlFor="current-password">Current password</label>
                <input id="current-password" name="current-password" type="password" placeholder="Enter current password" required />

                <label htmlFor="new-password">New password</label>
                <input id="new-password" name="new-password" type="password" placeholder="Minimum 8 characters" required />

                <label htmlFor="confirm-password">Confirm new password</label>
                <input id="confirm-password" name="confirm-password" type="password" placeholder="Repeat new password" required />

                <button type="submit" className={styles.primaryButton} disabled={passwordBusy}>
                  {passwordBusy ? "Saving…" : "Save new password"}
                </button>
                {passwordMessage && <p className={styles.statusMessage} role="status">{passwordMessage}</p>}
              </form>
            )}
          </section>

          <section className={[styles.card, styles.accountCard].join(" ")}>
            <p className={styles.accountEyebrow}>ACCOUNT DETAILS</p>
            <span>Email address</span>
            <strong>{email || "Loading…"}</strong>
          </section>
        </div>
      </div>
    </section>
  );
}
