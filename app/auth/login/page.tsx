"use client"

import { createClient } from "@/lib/supabase/client"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { PasswordField } from "../password-field"
import styles from "../auth.module.css"
import { accountError } from "../auth-errors"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  // Cosmetic only. The independent server-side owner-preview gate is authoritative.
  const ownerPreview = process.env.NEXT_PUBLIC_TRADEROOM_OWNER_PREVIEW === "true"

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (error) throw error
      router.push("/")
    } catch (error: unknown) {
      setError(accountError(error, "signin"))
    } finally {
      setIsLoading(false)
    }
  }


  return (
    <>
      <header className={styles.formHeader}>
        <p className={styles.eyebrow}>WELCOME BACK</p>
        <h1 id="auth-title">Sign in</h1>
        <p>Use your TradeSwarm account to continue.</p>
      </header>
      <form className={styles.form} onSubmit={handleLogin} aria-busy={isLoading}>
        <div className={styles.field}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>
        <PasswordField id="password" label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <button type="submit" className={styles.primary} disabled={isLoading}>
          {isLoading ? "Signing in…" : "Sign in"} <span aria-hidden="true">→</span>
        </button>
      </form>
      {ownerPreview
        ? <p className={styles.ownerNotice}>Owner preview &middot; registration is not available here.</p>
        : <p className={styles.alternate}>New to TradeSwarm? <Link href="/auth/sign-up">Create an account</Link></p>}
    </>
  )
}
