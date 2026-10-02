import styles from "./OverviewSpotlight.module.css";

type Props = {
  portal: "student" | "supervisor" | "admin";
  eyebrow: string;
  title: string;
  description: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
};

export default function OverviewSpotlight({
  portal,
  eyebrow,
  title,
  description,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
}: Props) {
  return (
    <section className={styles.spotlight} data-portal={portal} aria-label={eyebrow}>
      <div className={styles.content}>
        <p className={styles.eyebrow}><span className={styles.dot} />{eyebrow}</p>
        <h2>{title}</h2>
        <p className={styles.description}>{description}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={onPrimary}>
            {primaryLabel}<span aria-hidden="true">↗</span>
          </button>
          {secondaryLabel && onSecondary && (
            <button type="button" className={styles.secondary} onClick={onSecondary}>
              {secondaryLabel}
            </button>
          )}
        </div>
      </div>
      <div className={styles.art} aria-hidden="true"><span /><span /><span /></div>
    </section>
  );
}
