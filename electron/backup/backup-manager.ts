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

export class BackupManager {
  private dbPath: string

  private backupDir: string

  constructor() {
    // Match exact SQLite database location used by Prisma & init-db
    this.dbPath = resolveActiveDatabasePath()

    // BACKUP DIRECTORY
    this.backupDir = path.join(
      os.homedir(),
      'Desktop',
      'OfflinePOS_Backups'
    )

    // CREATE BACKUP DIRECTORY
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, {
        recursive: true,
      })
    }

    console.log('Database path:', this.dbPath)
    console.log('Backup directory:', this.backupDir)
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

      this.pruneOldBackups()
    } catch (err) {
      console.error('Daily auto-backup failed:', err)
    }
  }

  async createBackup(): Promise<{
    success: boolean
    filePath?: string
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

      return {
        success: true,
        filePath: backupFilePath,
      }
    } catch (error: any) {
      console.error('Backup failed:', error)
      return {
        success: false,
        error: error?.message || 'Backup failed',
      }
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