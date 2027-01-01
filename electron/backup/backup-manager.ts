import fs from 'fs'
import path from 'path'
import os from 'os'

import { app } from 'electron'

const AdmZip = require('adm-zip')

const MAX_AUTO_BACKUPS = 30

export function resolveActiveDatabasePath(): string {
  const isProduction =
    app.isPackaged ||
    process.env.AK_ENV === 'production' ||
    process.env.NODE_ENV === 'production'

  if (!isProduction) {
    return path.join(process.cwd(), 'database', 'shop.db')
  }

  const appData =
    process.env.APPDATA ||
    path.join(process.env.USERPROFILE || process.cwd(), 'AppData', 'Roaming')

  return path.join(appData, 'ak-software', 'shop.db')
}

export interface BackupConfig {
  secondaryBackupDir: string | null
}

export interface BackupStatus {
  lastBackupAt: string | null
  lastBackupName: string | null
  daysSinceBackup: number | null
  totalBackups: number
  secondaryBackupDir: string | null
  secondaryDirAvailable: boolean
}

export class BackupManager {
  private dbPath: string

  private backupDir: string

  private configPath: string

  constructor() {
    // Match exact SQLite database location used by Prisma & init-db
    this.dbPath = resolveActiveDatabasePath()

    // BACKUP DIRECTORY
    this.backupDir = path.join(
      os.homedir(),
      'Desktop',
      'OfflinePOS_Backups'
    )

    // CONFIG FILE FOR OPTIONAL SECONDARY (USB / GOOGLE DRIVE) FOLDER
    this.configPath = path.join(app.getPath('userData'), 'backup-config.json')

    // CREATE BACKUP DIRECTORY
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, {
        recursive: true,
      })
    }

    console.log('Database path:', this.dbPath)
    console.log('Backup directory:', this.backupDir)
  }

  getConfig(): BackupConfig {
    try {
      if (fs.existsSync(this.configPath)) {
        const raw = fs.readFileSync(this.configPath, 'utf-8')
        const parsed = JSON.parse(raw)
        return {
          secondaryBackupDir:
            typeof parsed?.secondaryBackupDir === 'string' && parsed.secondaryBackupDir.trim()
              ? parsed.secondaryBackupDir.trim()
              : null,
        }
      }
    } catch (err) {
      console.warn('Could not read backup config:', err)
    }
    return { secondaryBackupDir: null }
  }

  setSecondaryDir(dir: string | null): BackupConfig {
    const config: BackupConfig = {
      secondaryBackupDir: dir && dir.trim() ? dir.trim() : null,
    }
    try {
      fs.mkdirSync(path.dirname(this.configPath), { recursive: true })
      fs.writeFileSync(this.configPath, JSON.stringify(config, null, 2), 'utf-8')
    } catch (err) {
      console.error('Could not save backup config:', err)
      throw err
    }
    return config
  }

  private copyToSecondary(sourceFilePath: string, fileName: string): {
    secondaryCopyPath?: string
    secondaryError?: string
  } {
    const { secondaryBackupDir } = this.getConfig()
    if (!secondaryBackupDir) return {}

    try {
      if (!fs.existsSync(secondaryBackupDir)) {
        return { secondaryError: `Secondary folder not accessible: ${secondaryBackupDir}` }
      }
      const destPath = path.join(secondaryBackupDir, fileName)
      fs.copyFileSync(sourceFilePath, destPath)
      console.log('Secondary backup copied:', destPath)
      return { secondaryCopyPath: destPath }
    } catch (err: any) {
      console.warn('Secondary backup copy failed:', err)
      return { secondaryError: err?.message || 'Failed to copy to secondary folder' }
    }
  }

  private pruneOldBackups() {
    try {
      const autoBackups = fs
        .readdirSync(this.backupDir)
        .filter((f) => f.startsWith('pos_auto_backup_') && f.endsWith('.zip'))
        .map((f) => {
          const fullPath = path.join(this.backupDir, f)
          return { fullPath, mtime: fs.statSync(fullPath).mtimeMs }
        })
        .sort((a, b) => b.mtime - a.mtime)

      for (const old of autoBackups.slice(MAX_AUTO_BACKUPS)) {
        fs.unlinkSync(old.fullPath)
      }
    } catch (err) {
      console.warn('Could not prune old auto-backups:', err)
    }
  }

  async createDailyAutoBackup(): Promise<void> {
    try {
      if (!fs.existsSync(this.dbPath)) return
      const today = new Date().toISOString().slice(0, 10)
      const autoFileName = `pos_auto_backup_${today}.zip`
      const autoFilePath = path.join(this.backupDir, autoFileName)

      if (fs.existsSync(autoFilePath)) {
        return // Already backed up today
      }

      const zip = new AdmZip()
      zip.addLocalFile(this.dbPath)
      zip.writeZip(autoFilePath)
      console.log('Daily auto-backup created:', autoFilePath)

      this.copyToSecondary(autoFilePath, autoFileName)
      this.pruneOldBackups()
    } catch (err) {
      console.error('Daily auto-backup failed:', err)
    }
  }

  async createBackup(): Promise<{
    success: boolean
    filePath?: string
    secondaryCopyPath?: string
    secondaryError?: string
    error?: string
  }> {
    try {
      // CHECK DATABASE EXISTS
      if (!fs.existsSync(this.dbPath)) {
        console.error('Database not found:', this.dbPath)
        return {
          success: false,
          error: 'Database file not found.',
        }
      }

      // TIMESTAMP
      const dateStr = new Date()
        .toISOString()
        .replace(/[:T]/g, '-')
        .split('.')[0]

      // ZIP NAME
      const backupFileName = `pos_backup_${dateStr}.zip`
      const backupFilePath = path.join(this.backupDir, backupFileName)

      // CREATE ZIP
      const zip = new AdmZip()

      // ADD SQLITE FILE
      zip.addLocalFile(this.dbPath)

      // WRITE ZIP
      zip.writeZip(backupFilePath)

      console.log('Backup created:', backupFilePath)

      const { secondaryCopyPath, secondaryError } = this.copyToSecondary(
        backupFilePath,
        backupFileName
      )

      return {
        success: true,
        filePath: backupFilePath,
        secondaryCopyPath,
        secondaryError,
      }
    } catch (error: any) {
      console.error('Backup failed:', error)
      return {
        success: false,
        error: error?.message || 'Backup failed',
      }
    }
  }

  async getBackupStatus(): Promise<BackupStatus> {
    const backups = await this.listBackups()
    const { secondaryBackupDir } = this.getConfig()
    const secondaryDirAvailable = Boolean(
      secondaryBackupDir && fs.existsSync(secondaryBackupDir)
    )

    if (backups.length === 0) {
      return {
        lastBackupAt: null,
        lastBackupName: null,
        daysSinceBackup: null,
        totalBackups: 0,
        secondaryBackupDir,
        secondaryDirAvailable,
      }
    }

    const latest = backups[0]
    const lastDate = new Date(latest.createdAt)
    const diffMs = Math.max(0, Date.now() - lastDate.getTime())
    const daysSinceBackup = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    return {
      lastBackupAt: lastDate.toISOString(),
      lastBackupName: latest.name,
      daysSinceBackup,
      totalBackups: backups.length,
      secondaryBackupDir,
      secondaryDirAvailable,
    }
  }

  async listBackups() {
    try {
      if (!fs.existsSync(this.backupDir)) {
        return []
      }

      const files = fs.readdirSync(this.backupDir)

      return files
        .filter((file) => file.endsWith('.zip'))
        .map((file) => {
          const fullPath = path.join(this.backupDir, file)
          const stats = fs.statSync(fullPath)

          return {
            name: file,
            path: fullPath,
            size: stats.size,
            createdAt: stats.birthtime,
          }
        })
        .sort(
          (a, b) =>
            b.createdAt.getTime() - a.createdAt.getTime()
        )
    } catch (error) {
      console.error('List backup error:', error)
      return []
    }
  }
}