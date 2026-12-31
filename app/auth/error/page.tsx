import Link from "next/link"
import styles from "../auth.module.css"

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams
  return (
    <>
      <header className={styles.formHeader}>
        <p className={styles.eyebrow}>ACCOUNT ACCESS</p>
        <h1 id="auth-title">Unable to continue</h1>
        <p>Return to sign in and try again.</p>
      </header>
      <p className={styles.error} role="alert">
        {params?.error || "An unexpected error occurred during authentication."}
      </p>
      <Link href="/auth/login" className={styles.primary}>
        Back to sign in <span aria-hidden="true">→</span>
      </Link>
    </>
  )
}
