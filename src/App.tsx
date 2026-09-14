import { useEffect, useState } from "react";
import styles from "./App.module.css";

type Theme = "light" | "dark";

function App() {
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
      // Theme switching still works if browser storage is unavailable.
    }
  }, [theme]);

  const nextTheme = theme === "dark" ? "light" : "dark";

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
        <span>{nextTheme === "light" ? "Light mode" : "Dark mode"}</span>
      </button>

      <section className={styles.card} aria-labelledby="login-title">
        <p className={styles.brand}>ProjectSphere</p>
        <h1 id="login-title" className={styles.title}>
          Welcome back
        </h1>
        <p className={styles.description}>
          Sign in to manage your capstone and thesis.
        </p>
        <div className={styles.loginFields}>
          <div className={styles.field}>
            <label htmlFor="login-email" className={styles.label}>
              Email
            </label>

            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="Enter your email"
              className={styles.input}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="login-password" className={styles.label}>
              Password
            </label>

            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              className={styles.input}
              required
            />
          </div>

          <button type="button" className={styles.signInButton}>
            Sign in
          </button>
        </div>
      </section>
    </main>
  );
}

export default App;
