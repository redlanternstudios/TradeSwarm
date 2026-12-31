import Link from "next/link"
import styles from "../auth.module.css"

export default function SignUpSuccessPage() {
  return (
    <>
      <header className={styles.formHeader}>
        <p className={styles.eyebrow}>NEXT STEP</p>
        <h1 id="auth-title">Check your email</h1>
        <p>Look for the confirmation link in your inbox. Verify your email before signing in.</p>
      </header>
      <div className={styles.notice}>
        <p>Once your email is verified, return to TradeSwarm to sign in.</p>
      </div>
      <Link href="/auth/login" className={styles.primary}>
        Back to sign in <span aria-hidden="true">→</span>
      </Link>
    </>
  )
}
