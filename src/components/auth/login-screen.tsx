'use client'

import { useState } from 'react'
import {
  Lock,
  User,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Zap,
  Boxes,
  ArrowRight,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

export interface AuthUser {
  id: string
  username: string
  fullName: string
  role: string
}

interface LoginScreenProps {
  onSuccess: (user: AuthUser) => void
}

const FEATURES = [
  {
    icon: Zap,
    title: 'Fast Offline Billing',
    description: 'Instant invoices, thermal receipts & A4 GST printing without internet.',
  },
  {
    icon: Boxes,
    title: 'Smart Inventory & Dues',
    description: 'Track stock, supplier purchases, customer ledgers & low-stock alerts.',
  },
  {
    icon: ShieldCheck,
    title: '24-Hour Secure Session',
    description: 'Sign in once a day and keep billing seamlessly with local data safety.',
  },
]

export function LoginScreen({ onSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!username.trim() || !password) {
      setError('Please enter both username and password.')
      return
    }

    try {
      setIsSubmitting(true)
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      })

      const data = await res.json()
      if (!res.ok || !data.authenticated) {
        setError(data.error || 'Invalid username or password.')
        return
      }

      onSuccess(data.user)
    } catch {
      setError('Unable to sign in. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen w-full lg:grid-cols-12 bg-slate-50 dark:bg-slate-950">
      {/* Left Brand Panel */}
      <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between overflow-hidden bg-slate-900 p-10 text-white">
        {/* Subtle decorative gradient glows */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-primary/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-orange-500/20 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-base font-bold text-primary-foreground shadow-lg shadow-primary/30">
            SM
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight">AK Software</div>
            <div className="text-xs text-slate-400">Offline POS & Inventory Suite</div>
          </div>
        </div>

        {/* Value Props */}
        <div className="relative z-10 space-y-8 my-auto py-8">
          <div className="space-y-3">
            <h1 className="text-3xl font-bold leading-tight tracking-tight">
              Manage billing, stock & sales from one fast workspace.
            </h1>
            <p className="text-sm leading-relaxed text-slate-400 max-w-sm">
              Built for reliable daily retail billing—your store data stays safely on this computer.
            </p>
          </div>

          <div className="space-y-4">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-orange-400 ring-1 ring-white/10">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{title}</div>
                  <div className="text-xs leading-relaxed text-slate-400">{description}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-500 border-t border-white/10 pt-5">
          <span>Offline-First Desktop POS</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Local DB Ready
          </span>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="flex lg:col-span-7 flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[400px] space-y-8">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center gap-3 justify-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-sm">
              SM
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight leading-none">AK Software</div>
              <div className="text-xs text-muted-foreground mt-0.5">Offline POS System</div>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-8 shadow-xl shadow-slate-200/50 dark:shadow-none space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight">Welcome back</h2>
              <p className="text-sm text-muted-foreground">
                Sign in with your account to open the billing desk.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive">
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="login-username" className="text-sm font-medium">
                  Username
                </Label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    autoFocus
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="h-11 pl-10 rounded-lg bg-slate-50/70 dark:bg-slate-900/50"
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="login-password" className="text-sm font-medium">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 pl-10 pr-11 rounded-lg bg-slate-50/70 dark:bg-slate-900/50"
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-11 rounded-lg text-sm font-semibold shadow-sm"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </div>

          <p className="text-center text-xs text-muted-foreground">
            Your login session stays active for <span className="font-medium text-foreground">24 hours</span> on this computer.
          </p>
        </div>
      </div>
    </div>
  )
}
