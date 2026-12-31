import type { ReactNode } from "react"
import localFont from "next/font/local"
import styles from "./auth.module.css"

// Next emits exact existing locked font files under /_next/static, so authentication
// middleware need not be changed to make them available before sign-in.
const orbitron = localFont({ src: "../../public/traderoom-ui/fonts/Orbitron.ttf", weight: "400 900", variable: "--auth-orbitron", display: "swap" })
const inter = localFont({ src: "../../public/traderoom-ui/fonts/Inter.ttf", weight: "100 900", variable: "--auth-inter", display: "swap" })

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className={`${styles.shell} ${orbitron.variable} ${inter.variable}`}>
      <div className={styles.frame}>
        <section className={styles.brandPanel} aria-label="TradeSwarm">
          <div className={styles.brandTop}>
            <span className={styles.eyebrow}>REDLANTERN STUDIOS</span>
            <span className={styles.brandRule} aria-hidden="true" />
            <span className={styles.eyebrow}>ACCOUNT ACCESS</span>
          </div>
          <div className={styles.brandCore}>
            {/* Exact locked repository artwork, neither redrawn nor cropped. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.logo} src="/images/tradeswarm-logo.jpg" width={1945} height={1111} alt="TradeSwarm" />
            <p className={styles.brandTagline}>Discipline.<br />Transparency.<br />Execution.</p>
            <p className={styles.brandDescription}>
              A single place to follow market research, risk review and paper-trading decisions.
            </p>
          </div>
          <div className={styles.brandFoot}>
            <span className={styles.simulationLabel}>PAPER SIMULATION</span>
            <span>Research &middot; Risk review &middot; Decisions</span>
          </div>
        </section>
        <section className={styles.accessPanel} aria-labelledby="auth-title">
          <div className={styles.accessInner}>{children}</div>
          <footer className={styles.accessFoot}>A RedLantern Studios product</footer>
        </section>
      </div>
    </main>
  )
}
