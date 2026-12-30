import Link from "next/link";
import styles from "./site-shell.module.css";

// Add a page here on the day it ships, so the menu never links to a missing page.
const MENU = [{ label: "GitHub", href: "https://github.com/DiarteJM" }];

/** The parts every page shares. The skip link has to come first. */
export function SiteShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <a className={styles.skip} href="#main">
        Skip to main content
      </a>
      <header className={styles.header}>
        <div className={styles.bar}>
          <Link className={styles.brand} href="/" aria-label="DiarteJM home">
            {/* next/image would add inline styles, which a strict content security policy blocks. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/seal.svg" alt="" width={44} height={44} />
            DiarteJM
          </Link>
          <nav aria-label="Main">
            <ul className={styles.links}>
              {MENU.map(({ label, href }) => (
                <li key={href}>
                  <Link href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <footer className={styles.footer}>
        <div className={styles.bar}>
          <div>
            <p className={styles.name}>Diarte Jeffcoat-McLeod</p>
            <p className={styles.role}>AI Engineer</p>
          </div>
          <ul className={styles.links}>
            <li>
              <a href="https://github.com/DiarteJM/diartejmdev">
                This site’s source code
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </>
  );
}
