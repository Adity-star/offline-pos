'use client'

import { useEffect, useState, useCallback } from 'react'
import { toast } from 'sonner'
import { Sidebar } from './sidebar'
import { LoginScreen, type AuthUser } from '@/components/auth/login-screen'
import { Loader2 } from 'lucide-react'

export function AppShell({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json()
          if (data.authenticated && data.user) {
            setUser(data.user)
            return
          }
        }
        setUser(null)
      })
      .catch(() => setUser(null))
      .finally(() => setChecking(false))
  }, [])

  const handleLogout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      setUser(null)
      toast.success('Logged out successfully')
    } catch {
      toast.error('Failed to log out')
    }
  }, [])

  if (checking) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!user) {
    return <LoginScreen onSuccess={(loggedInUser) => setUser(loggedInUser)} />
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar onLogout={handleLogout} username={user.username} />

      <main className="flex flex-1 flex-col overflow-auto">
        {children}
      </main>
    </div>
  )
}