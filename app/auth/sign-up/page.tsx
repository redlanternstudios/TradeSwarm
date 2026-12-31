"use client"

import { createClient } from "@/lib/supabase/client"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { PasswordField } from "../password-field"
import styles from "../auth.module.css"
import { accountError } from "../auth-errors"

export default function SignUpPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    if (password !== confirmPassword) {
      setError("Passwords do not match")
      setIsLoading(false)
      return
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters")
      setIsLoading(false)
      return
    }

    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ||
            `${window.location.origin}/`,
        },
      })
      if (error) throw error
      router.push("/auth/sign-up-success")
    } catch (error: unknown) {
      setError(accountError(error, "signup"))
    } finally {
      setIsLoading(false)
    }
  }


  return (
    <>
      <header className={styles.formHeader}>
        <p className={styles.eyebrow}>GET STARTED</p>
        <h1 id="auth-title">Create account</h1>
        <p>Set up your TradeSwarm account.</p>
      </header>
      <form className={styles.form} onSubmit={handleSignUp} aria-busy={isLoading}>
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
        <PasswordField id="password" label="Password" value={password} onChange={setPassword} autoComplete="new-password" hint="At least 6 characters." invalid={error === "Password must be at least 6 characters"} />
        <PasswordField id="confirm-password" label="Confirm password" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" invalid={error === "Passwords do not match"} />
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <button type="submit" className={styles.primary} disabled={isLoading}>
          {isLoading ? "Creating account…" : "Create account"} <span aria-hidden="true">→</span>
        </button>
      </form>
      <p className={styles.alternate}>Already have an account? <Link href="/auth/login">Sign in</Link></p>
    </>
  )
}
