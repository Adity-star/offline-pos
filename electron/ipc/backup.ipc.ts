import { ipcMain, dialog } from 'electron'
import { BackupManager } from '../backup/backup-manager'
import { RestoreManager } from '../backup/restore-manager'

export async function checkpointDatabase() {
  try {
    const { prisma } = await import('../../src/lib/prisma')
    await prisma.$queryRawUnsafe('PRAGMA wal_checkpoint(FULL);')
  } catch (err) {
    console.warn('WAL checkpoint skipped:', err)
  }
}

export function setupBackupIpc() {
  const backupManager = new BackupManager()
  const restoreManager = new RestoreManager()

  ipcMain.handle('backup:create', async () => {
    try {
      await checkpointDatabase()
      const result = await backupManager.createBackup()
      return result
    } catch (error: any) {
      console.error('Backup create error:', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('backup:list', async () => {
    try {
      return await backupManager.listBackups()
    } catch (error) {
      console.error('Backup list error:', error)
      return []
    }
  })

  ipcMain.handle('backup:status', async () => {
    try {
      return await backupManager.getBackupStatus()
    } catch (error) {
      console.error('Backup status error:', error)
      return {
        lastBackupAt: null,
        lastBackupName: null,
        daysSinceBackup: null,
        totalBackups: 0,
        secondaryBackupDir: null,
        secondaryDirAvailable: false,
      }
    }
  })

  ipcMain.handle('backup:choose-secondary-dir', async () => {
    try {
      const { canceled, filePaths } = await dialog.showOpenDialog({
        title: 'Choose Secondary Backup Folder (USB / Google Drive)',
        properties: ['openDirectory', 'createDirectory'],
      })
      if (canceled || filePaths.length === 0) {
        return { success: false, cancelled: true }
      }
      backupManager.setSecondaryDir(filePaths[0])
      const status = await backupManager.getBackupStatus()
      return { success: true, status }
    } catch (error: any) {
      console.error('Choose secondary dir error:', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('backup:clear-secondary-dir', async () => {
    try {
      backupManager.setSecondaryDir(null)
      const status = await backupManager.getBackupStatus()
      return { success: true, status }
    } catch (error: any) {
      console.error('Clear secondary dir error:', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('backup:restore', async (event, filePath?: string) => {
    try {
      let pathToRestore = filePath

      if (!pathToRestore) {
        // Open native file dialog if path not provided
        const { canceled, filePaths } = await dialog.showOpenDialog({
          properties: ['openFile'],
          filters: [{ name: 'ZIP Archives', extensions: ['zip'] }],
        })

        if (canceled || filePaths.length === 0) {
          return { success: false, error: 'Cancelled' }
        }
        pathToRestore = filePaths[0]
      }

      const result = await restoreManager.restoreBackup(pathToRestore)
      return result
    } catch (error: any) {
      console.error('Restore error:', error)
      return { success: false, error: error.message }
    }
  })
}
