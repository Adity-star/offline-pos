export { };

interface ElectronPrintResult {
  success: boolean
  mode?: 'printed' | 'pdf'
  filePath?: string
  cancelled?: boolean
  error?: string
}

declare global {
  interface Window {
    electron: {
      printThermal: (html: string) => Promise<ElectronPrintResult>
      printA4: (html: string) => Promise<ElectronPrintResult>
      createBackup: () => Promise<{ success: boolean, filePath?: string, error?: string }>
      listBackups: () => Promise<Array<{ name: string, path: string, size: number, createdAt: Date }>>
      restoreBackup: (filePath?: string) => Promise<{ success: boolean, error?: string }>
      getAppPath: () => Promise<string>
    }
  }
}