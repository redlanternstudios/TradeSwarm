"use client"

import { useState } from "react"
import styles from "./auth.module.css"

export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint,
  invalid = false,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: "current-password" | "new-password"
  hint?: string
  invalid?: boolean
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.passwordControl}>
        <input
          id={id}
          type={visible ? "text" : "password"}
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          aria-describedby={hint ? `${id}-hint` : undefined}
          aria-invalid={invalid || undefined}
          spellCheck={false}
          autoCapitalize="none"
        />
        <button
          type="button"
          className={styles.reveal}
          onClick={() => setVisible((previous) => !previous)}
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {hint && <p className={styles.hint} id={`${id}-hint`}>{hint}</p>}
    </div>
  )
}
