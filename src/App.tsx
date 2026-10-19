import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { getProfile, login } from "./lib/auth";
import type { UserProfile } from "./lib/auth";
import styles from "./App.module.css";
import RegisterForm from "./RegisterForm";
import ForgotPasswordForm from "./ForgotPasswordForm";
import ResetPasswordForm from "./ResetPasswordForm";
import LoginSuccessDialog from "./LoginSuccessDialog";
import StudentDashboard from "./StudentDashboard";
import SupervisorDashboard from "./SupervisorDashboard";
import AdminDashboard from "./AdminDashboard";
type Theme = "light" | "dark";

function App() {
  const [showRegister, setShowRegister] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [showReset, setShowReset] = useState(
    () => window.location.pathname === "/auth/reset-password",
  );

  const [resetToken, setResetToken] = useState(
    () => new URLSearchParams(window.location.search).get("token") ?? "",
  );

  function leaveReset(openForgot: boolean) {
    window.history.replaceState(null, "", "/");
    setResetToken("");
    setShowReset(false);
    setShowRegister(false);
    setShowForgot(openForgot);
    setError("");
    setAccessToken("");
  }
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailValue, setEmailValue] = useState("");
  const [passwordValue, setPasswordValue] = useState("");
  const [selectedRole, setSelectedRole] = useState<
    "student" | "supervisor" | "admin"
  >("student");
  const [error, setError] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [showLoginSuccess, setShowLoginSuccess] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);

  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return localStorage.getItem("projectsphere-theme") === "light"
        ? "light"
        : "dark";
    } catch {
      return "dark";
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem("projectsphere-theme", theme);
    } catch {
      // Theme switching works even when storage is unavailable.
    }
  }, [theme]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    setError("");
    setAccessToken("");
    setProfile(null);
    setShowLoginSuccess(false);
    setIsSubmitting(true);

    try {
      const result = await login(email, password);
      const userProfile = await getProfile(result.access_token);

      if (userProfile.role !== selectedRole) {
        setError(
          `This account is registered as ${userProfile.role}. Please select the correct role.`,
        );
        return;
      }

      setProfile(userProfile);
      setAccessToken(result.access_token);
      setShowLoginSuccess(true);
    } catch (err) {
      if (err instanceof TypeError) {
        setError("Could not connect to the server. Please try again.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to sign in. Please try again.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const nextTheme = theme === "dark" ? "light" : "dark";
  // Development-only UI previews. These do not grant role access.
  if (
    import.meta.env.DEV &&
    window.location.pathname === "/supervisor-preview"
  ) {
    return (
      <SupervisorDashboard
        name="Supervisor Preview"
        accessToken=""
        theme={theme}
        onToggleTheme={() =>
          setTheme((previous) => (previous === "dark" ? "light" : "dark"))
        }
        onSignOut={() => window.location.assign("/")}
      />
    );
  }

  if (import.meta.env.DEV && window.location.pathname === "/admin-preview") {
    return (
      <AdminDashboard
        name="Admin Preview"
        theme={theme}
        accessToken={accessToken}
        onToggleTheme={() =>
          setTheme((previous) => (previous === "dark" ? "light" : "dark"))
        }
        onSignOut={() => window.location.assign("/")}
      />
    );
  }
  if (showDashboard && accessToken && profile) {
    const signOut = () => {
      setShowDashboard(false);
      setShowLoginSuccess(false);
      setAccessToken("");
      setProfile(null);
      setError("");
      setShowRegister(false);
      setShowForgot(false);
      setShowReset(false);
      setResetToken("");
      window.history.replaceState(null, "", "/");
    };

    if (profile.role === "student") {
      return (
        <StudentDashboard
          name={profile.name}
          photoUrl={profile.photo_url}
          accessToken={accessToken}
          theme={theme}
          onToggleTheme={() =>
            setTheme((previous) => (previous === "dark" ? "light" : "dark"))
          }
          onSignOut={signOut}
          onProfileNameChange={(updatedName) =>
            setProfile((previous) =>
              previous ? { ...previous, name: updatedName } : previous,
            )
          }
        />
      );
    }

    if (profile.role === "supervisor") {
      return (
        <SupervisorDashboard
          name={profile.name}
          accessToken={accessToken}
          theme={theme}
          onToggleTheme={() =>
            setTheme((previous) => (previous === "dark" ? "light" : "dark"))
          }
          onSignOut={signOut}
        />
      );
    }

    if (profile.role === "admin") {
      return (
        <AdminDashboard
          name={profile.name}
          accessToken={accessToken}
          theme={theme}
          onToggleTheme={() =>
            setTheme((previous) => (previous === "dark" ? "light" : "dark"))
          }
          onSignOut={signOut}
        />
      );
    }
  }
  return (
    <main className={styles.page}>
      <button
        type="button"
        className={styles.themeButton}
        onClick={() => setTheme(nextTheme)}
        aria-label={`Switch to ${nextTheme} mode`}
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
          {theme === "dark" ? (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
            </>
          ) : (
            <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
          )}
        </svg>
      </button>

      {showRegister && <RegisterForm onBack={() => setShowRegister(false)} />}
      {showForgot && <ForgotPasswordForm onBack={() => setShowForgot(false)} />}
      {showReset && (
        <ResetPasswordForm
          token={resetToken}
          onBack={() => leaveReset(false)}
          onRequestNewLink={() => leaveReset(true)}
        />
      )}

      <section
        className={styles.card}
        aria-labelledby="login-title"
        hidden={showRegister || showForgot || showReset}
      >
        <p className={styles.brand}>ProjectSphere</p>

        <h1 id="login-title" className={styles.title}>
          Welcome back
        </h1>

        <p className={styles.description}>
          Sign in to manage your capstone and thesis.
        </p>

        <form className={styles.loginFields} onSubmit={handleLogin}>
          <div className={styles.field}>
            <label htmlFor="login-role" className={styles.floatingLabel}>
              Sign in as
            </label>

            <select
              id="login-role"
              name="role"
              className={styles.input}
              value={selectedRole}
              onChange={(event) => {
                setSelectedRole(
                  event.target.value as "student" | "supervisor" | "admin",
                );
                setError("");
              }}
              disabled={isSubmitting}
            >
              <option value="student">Student</option>
              <option value="supervisor">Supervisor</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className={styles.floatingField}>
            <svg
              className={styles.fieldIcon}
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
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>

            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="Enter your email"
              className={styles.input}
              value={emailValue}
              onChange={(event) => setEmailValue(event.target.value)}
              disabled={isSubmitting}
              required
            />

            <label htmlFor="login-email" className={styles.floatingLabel}>
              Email
            </label>
          </div>

          <div className={styles.field}>
            <div className={styles.floatingField}>
              <svg
                className={styles.fieldIcon}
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
                <rect x="4" y="10" width="16" height="11" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
              </svg>

              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                className={`${styles.input} ${styles.passwordInput}`}
                value={passwordValue}
                onChange={(event) => setPasswordValue(event.target.value)}
                disabled={isSubmitting}
                required
              />

              <label htmlFor="login-password" className={styles.floatingLabel}>
                Password
              </label>

              <button
                type="button"
                className={styles.passwordToggle}
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-controls="login-password"
                disabled={isSubmitting}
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
                  {showPassword ? (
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
          <div className={styles.rememberRow}>
            <label className={styles.rememberLabel}>
              <input type="checkbox" />
              <span>Remember me</span>
            </label>

            <button
              type="button"
              className={styles.forgotButton}
              onClick={() => {
                setError("");
                setShowForgot(true);
              }}
              disabled={isSubmitting}
            >
              Forgot password?
            </button>
          </div>
          {error && (
            <p className={styles.errorMessage} role="alert">
              {error}
            </p>
          )}

          {showLoginSuccess && accessToken && profile ? (
            <LoginSuccessDialog
              name={profile.name}
              role={profile.role}
              onClose={() => {
                setShowLoginSuccess(false);

                setShowDashboard(true);
              }}
            />
          ) : null}
          <button
            type="submit"
            className={styles.signInButton}
            disabled={isSubmitting}
          >
            <span>{isSubmitting ? "Signing in…" : "Sign in"}</span>
            <span aria-hidden="true">→</span>
          </button>
        </form>
        <div className={styles.orDivider}>
          <span>OR</span>
        </div>
        {selectedRole === "student" ? (
          <button
            type="button"
            className={styles.authSwitch}
            onClick={() => setShowRegister(true)}
            disabled={isSubmitting}
          >
            New student? Create an account
          </button>
        ) : (
          <p className={styles.description}>
            {selectedRole === "supervisor"
              ? "Supervisor accounts must be created by an authorized administrator."
              : "Admin accounts are provisioned securely; public registration is disabled."}
          </p>
        )}
      </section>
    </main>
  );
}

export default App;
