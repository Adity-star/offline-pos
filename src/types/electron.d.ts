export { };

interface ElectronPrintResult {
  success: boolean
  mode?: 'printed' | 'pdf'
  filePath?: string
  cancelled?: boolean
  error?: string
}

interface BackupStatus {
  lastBackupAt: string | null
  lastBackupName: string | null
  daysSinceBackup: number | null
  totalBackups: number
  secondaryBackupDir: string | null
  secondaryDirAvailable: boolean
}

declare global {
  interface Window {
    electron: {
      printThermal: (html: string) => Promise<ElectronPrintResult>
      printA4: (html: string) => Promise<ElectronPrintResult>
      createBackup: () => Promise<{
        success: boolean
        filePath?: string
        secondaryCopyPath?: string
        secondaryError?: string
        error?: string
      }>
      listBackups: () => Promise<Array<{ name: string, path: string, size: number, createdAt: Date }>>
      getBackupStatus: () => Promise<BackupStatus>
      chooseSecondaryBackupDir: () => Promise<{ success: boolean, cancelled?: boolean, status?: BackupStatus, error?: string }>
      clearSecondaryBackupDir: () => Promise<{ success: boolean, status?: BackupStatus, error?: string }>
      restoreBackup: (filePath?: string) => Promise<{ success: boolean, error?: string }>
      getAppPath: () => Promise<string>
    }
  }
}