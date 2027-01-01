'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  DatabaseBackup,
  UploadCloud,
  Download,
  RotateCcw,
  ShieldAlert,
  CheckCircle2,
  FolderOpen,
  Trash2,
  AlertTriangle,
  HardDrive,
} from 'lucide-react'
import { toast } from 'sonner'
import { format } from 'date-fns'

import { PageHeader } from '@/components/shared/page-header'
import { PageLoading } from '@/components/shared/loading'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface BackupStatusState {
  lastBackupAt: string | null
  lastBackupName: string | null
  daysSinceBackup: number | null
  totalBackups: number
  secondaryBackupDir: string | null
  secondaryDirAvailable: boolean
}

export default function BackupPage() {
  const [backups, setBackups] = useState<any[]>([])
  const [backupStatus, setBackupStatus] = useState<BackupStatusState | null>(null)
  const [loading, setLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false)
  const [selectedBackupToRestore, setSelectedBackupToRestore] = useState<string | null>(null)
  const [isElectron, setIsElectron] = useState(false)
  const [mounted, setMounted] = useState(false)

  const loadBackupData = useCallback(async () => {
    if (typeof window === 'undefined' || !window.electron) {
      setLoading(false)
      return
    }
    try {
      const [list, status] = await Promise.all([
        window.electron.listBackups(),
        window.electron.getBackupStatus
          ? window.electron.getBackupStatus()
          : Promise.resolve(null),
      ])
      setBackups(list || [])
      if (status) setBackupStatus(status)
    } catch {
      console.error('Failed to load backups')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setMounted(true)
    const electronAvailable = typeof window !== 'undefined' && !!window.electron
    setIsElectron(electronAvailable)

    if (electronAvailable) {
      loadBackupData()
    } else {
      setLoading(false)
    }
  }, [loadBackupData])

  const handleCreateBackup = async () => {
    if (!isElectron) {
      toast.error('This feature is only available in the desktop app')
      return
    }
    setIsProcessing(true)
    try {
      const result = await window.electron.createBackup()
      if (result?.success) {
        if (result.secondaryCopyPath) {
          toast.success(`Backup saved locally & copied to secondary folder!`)
        } else if (result.secondaryError) {
          toast.warning(`Local backup saved, but secondary copy failed: ${result.secondaryError}`)
        } else {
          toast.success(`Backup created successfully at ${result.filePath}`)
        }
        await loadBackupData()
      } else {
        throw new Error(result?.error)
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create backup')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleChooseSecondaryDir = async () => {
    if (!isElectron || !window.electron.chooseSecondaryBackupDir) return
    try {
      const result = await window.electron.chooseSecondaryBackupDir()
      if (result?.success && result.status) {
        setBackupStatus(result.status)
        toast.success('Secondary backup folder saved')
      } else if (!result?.cancelled && result?.error) {
        toast.error(result.error)
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to select folder')
    }
  }

  const handleClearSecondaryDir = async () => {
    if (!isElectron || !window.electron.clearSecondaryBackupDir) return
    try {
      const result = await window.electron.clearSecondaryBackupDir()
      if (result?.success && result.status) {
        setBackupStatus(result.status)
        toast.success('Secondary backup folder removed')
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to clear folder')
    }
  }

  const triggerRestore = (path?: string) => {
    setSelectedBackupToRestore(path || null)
    setRestoreConfirmOpen(true)
  }

  const handleRestore = async () => {
    if (!isElectron) {
      toast.error('This feature is only available in the desktop app')
      return
    }
    setIsProcessing(true)
    try {
      const result = await window.electron.restoreBackup(selectedBackupToRestore || undefined)
      if (result?.success) {
        toast.success('Database restored successfully! The application will now reload.')
        setTimeout(() => window.location.reload(), 2000)
      } else if (result?.error !== 'Cancelled') {
        throw new Error(result?.error)
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to restore backup')
    } finally {
      setIsProcessing(false)
      setRestoreConfirmOpen(false)
      setSelectedBackupToRestore(null)
    }
  }

  if (!mounted) {
    return <PageLoading />
  }

  const lastBackupLabel =
    !backupStatus || backupStatus.daysSinceBackup === null
      ? 'No backup yet'
      : backupStatus.daysSinceBackup === 0
        ? 'Last backup: Today'
        : `Last backup: ${backupStatus.daysSinceBackup} day(s) ago`

  const isBackupOverdue =
    !backupStatus ||
    backupStatus.daysSinceBackup === null ||
    backupStatus.daysSinceBackup > 3

  return (
    <div className="flex h-full flex-col space-y-6 p-6 overflow-auto">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader
          title="Backup & Restore"
          description="Secure your business data and restore it if you move to a new computer."
        />
        {isElectron && backupStatus && (
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
              isBackupOverdue
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-emerald-300 bg-emerald-50 text-emerald-800'
            }`}
          >
            {isBackupOverdue ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>{lastBackupLabel}</span>
          </div>
        )}
      </div>

      {!isElectron && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-md">
          <p className="font-medium">Desktop App Required</p>
          <p className="text-sm mt-1">Backup and restore features are only available when running the desktop application.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <Card className="border-emerald-500/20 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center text-emerald-700">
              <DatabaseBackup className="w-5 h-5 mr-2" />
              Create Backup
            </CardTitle>
            <CardDescription>Instantly save a copy of all current sales, customers, and inventory data.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-emerald-50 text-emerald-800 p-4 rounded-md text-sm flex gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <p>Creates a compressed ZIP of your SQLite database in Desktop/OfflinePOS_Backups (and copies it to your USB / Google Drive folder if configured below).</p>
            </div>
            <Button
              className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 text-md"
              onClick={handleCreateBackup}
              disabled={isProcessing || !isElectron}
            >
              <UploadCloud className="w-5 h-5 mr-2" />
              Create Full Backup Now
            </Button>
          </CardContent>
        </Card>

        <Card className="border-amber-500/20 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center text-amber-700">
              <RotateCcw className="w-5 h-5 mr-2" />
              Restore Database
            </CardTitle>
            <CardDescription>Overwrites the current database entirely with a previous backup file.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-amber-50 text-amber-800 p-4 rounded-md text-sm flex gap-3">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <p>Warning: Restoring a backup will instantly erase all data created since the backup date. This cannot be undone.</p>
            </div>
            <Button
              variant="outline"
              className="w-full h-12 text-md border-amber-500 text-amber-700 hover:bg-amber-50"
              onClick={() => triggerRestore()}
              disabled={isProcessing || !isElectron}
            >
              <Download className="w-5 h-5 mr-2" />
              Select ZIP & Restore
            </Button>
          </CardContent>
        </Card>

        {/* Secondary Copy Path (USB Pen Drive / Google Drive Synced Folder) */}
        <Card className="md:col-span-2 border-blue-500/20 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-blue-700 text-base">
              <HardDrive className="w-5 h-5 mr-2" />
              Extra Copy Folder (USB Pen Drive / Google Drive)
            </CardTitle>
            <CardDescription>
              Automatically save a second copy of every daily and manual backup to another drive or cloud-synced folder.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              {backupStatus?.secondaryBackupDir ? (
                <div className="space-y-1">
                  <div className="font-mono text-sm truncate bg-muted/60 px-3 py-1.5 rounded border">
                    {backupStatus.secondaryBackupDir}
                  </div>
                  <div
                    className={`text-xs font-medium flex items-center gap-1.5 ${
                      backupStatus.secondaryDirAvailable ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {backupStatus.secondaryDirAvailable ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Connected — backups will also copy here automatically.
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Folder not currently accessible (plug in USB drive or check folder path).
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  No secondary folder selected. Pick a USB pen drive or Google Drive folder for extra safety.
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleChooseSecondaryDir}
                disabled={!isElectron}
              >
                <FolderOpen className="w-4 h-4 mr-1.5" />
                {backupStatus?.secondaryBackupDir ? 'Change Folder' : 'Choose Folder'}
              </Button>
              {backupStatus?.secondaryBackupDir && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={handleClearSecondaryDir}
                  disabled={!isElectron}
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Clear
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 mt-2">
          <CardHeader>
            <CardTitle>Recent Local Backups</CardTitle>
            <CardDescription>Backups automatically found in your Desktop/OfflinePOS_Backups folder</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <PageLoading /> : backups.length === 0 ? (
              <div className="text-center p-8 text-muted-foreground border-2 border-dashed rounded-lg bg-muted/20">
                No automated or manual backups found in the local folder.
              </div>
            ) : (
              <div className="rounded-md border divide-y overflow-hidden">
                {backups.map((b) => (
                  <div key={b.name} className="flex items-center justify-between p-4 bg-card hover:bg-muted/50 transition-colors">
                    <div>
                      <div className="font-semibold text-primary">{b.name}</div>
                      <div className="text-xs text-muted-foreground flex gap-3 mt-1">
                        <span>{format(new Date(b.createdAt), 'dd MMMM yyyy, hh:mm a')}</span>
                        <span>•</span>
                        <span>{(b.size / 1024 / 1024).toFixed(2)} MB</span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-amber-600 hover:text-amber-700 hover:bg-amber-100"
                      onClick={() => triggerRestore(b.path)}
                      disabled={!isElectron}
                    >
                      <RotateCcw className="w-4 h-4 mr-2" />
                      Restore
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={restoreConfirmOpen}
        onOpenChange={setRestoreConfirmOpen}
        title="DANGER: Restoring Database"
        description="Are you absolutely sure you want to restore the database? All data and sales entered AFTER the backup date will be permanently deleted and replaced by the backup. The application will reboot."
        confirmLabel="Yes, Rewrite Database"
        variant="destructive"
        onConfirm={handleRestore}
      />
    </div>
  )
}
