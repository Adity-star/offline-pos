'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  ShoppingCart,
  Clock,
  Package,
  Boxes,
  Truck,
  Users,
  BarChart3,
  Settings,
  LogOut,
  DatabaseBackup,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/billing', icon: ShoppingCart, label: 'Billing' },
  { href: '/sales', icon: Clock, label: 'Sales History' },
  { href: '/products', icon: Package, label: 'Products' },
  { href: '/inventory', icon: Boxes, label: 'Inventory' },
  { href: '/purchases', icon: Truck, label: 'Purchases & Stock In' },
  { href: '/customers', icon: Users, label: 'Customers' },
  { href: '/dashboard', icon: BarChart3, label: 'Dashboard' },
  { href: '/backup', icon: DatabaseBackup, label: 'Backup' },
  { href: '/settings', icon: Settings, label: 'Settings' },
]

interface SidebarProps {
  onLogout?: () => void
  username?: string
}

export function Sidebar({ onLogout, username }: SidebarProps) {
  const pathname = usePathname()
  const [backupTooltip, setBackupTooltip] = useState<string | null>(null)
  const [backupNeedsAttention, setBackupNeedsAttention] = useState(false)
  const [hasBackupStatus, setHasBackupStatus] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.electron?.getBackupStatus) {
      return
    }
    window.electron
      .getBackupStatus()
      .then((status) => {
        setHasBackupStatus(true)
        if (status.daysSinceBackup === null) {
          setBackupNeedsAttention(true)
          setBackupTooltip('Backup (No backup yet!)')
        } else if (status.daysSinceBackup === 0) {
          setBackupNeedsAttention(false)
          setBackupTooltip('Backup (Last: Today)')
        } else if (status.daysSinceBackup <= 3) {
          setBackupNeedsAttention(false)
          setBackupTooltip(`Backup (Last: ${status.daysSinceBackup}d ago)`)
        } else {
          setBackupNeedsAttention(true)
          setBackupTooltip(`Backup (Last: ${status.daysSinceBackup}d ago - Recommended)`)
        }
      })
      .catch(() => {})
  }, [pathname])

  return (
    <aside className="flex h-screen w-[68px] flex-col items-center border-r border-sidebar-border bg-sidebar py-4">
      {/* Store Logo / Initials */}
      <div className="mb-6 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
        SM
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col items-center gap-1">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + '/')
          const Icon = item.icon
          const isBackupItem = item.href === '/backup'
          const tooltipText = isBackupItem && backupTooltip ? backupTooltip : item.label

          return (
            <Link
              key={item.href}
              href={item.href}
              title={tooltipText}
              className={cn(
                'group relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 2} />

              {/* Last backup status dot */}
              {isBackupItem && hasBackupStatus && (
                <span
                  className={cn(
                    'absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-sidebar',
                    backupNeedsAttention ? 'bg-amber-500' : 'bg-emerald-500'
                  )}
                />
              )}

              {/* Tooltip */}
              <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-md bg-foreground px-2.5 py-1.5 text-xs font-medium text-background opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                {tooltipText}
              </span>
            </Link>
          )
        })}
      </nav>

      {/* Bottom: Logout */}
      <button
        type="button"
        onClick={onLogout}
        title={username ? `Logout (${username})` : 'Logout'}
        aria-label="Logout"
        className="flex h-11 w-11 items-center justify-center rounded-xl text-sidebar-foreground transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
      >
        <LogOut className="h-5 w-5" />
      </button>
    </aside>
  )
}
