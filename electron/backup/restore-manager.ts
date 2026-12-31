import fs from 'fs'
import path from 'path'
import os from 'os'

import { resolveActiveDatabasePath } from './backup-manager'

const AdmZip = require('adm-zip')

const SQLITE_HEADER = Buffer.from('SQLite format 3\0', 'utf8')

function isValidSqliteFile(filePath: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r')
    const header = Buffer.alloc(16)
    const bytesRead = fs.readSync(fd, header, 0, 16, 0)
    fs.closeSync(fd)
    return bytesRead === 16 && header.equals(SQLITE_HEADER)
  } catch {
    return false
  }
}

export class RestoreManager {
  private dbPath: string

  constructor() {
    // Match exact SQLite database location used by Prisma & init-db
    this.dbPath = resolveActiveDatabasePath()
    console.log('Restore DB path:', this.dbPath)
  }

  async restoreBackup(zipPath: string): Promise<{
    success: boolean
    error?: string
  }> {
    let tempDir: string | null = null
    try {
      // CHECK ZIP EXISTS
      if (!fs.existsSync(zipPath)) {
        return {
          success: false,
          error: 'Backup file not found.',
        }
      }

      // TEMP DIRECTORY
      tempDir = path.join(os.tmpdir(), `pos_restore_${Date.now()}`)
      fs.mkdirSync(tempDir, { recursive: true })

      // OPEN & EXTRACT ZIP
      const zip = new AdmZip(zipPath)
      zip.extractAllTo(tempDir, true)

      // EXTRACTED SQLITE FILE
      const extractedDbPath = path.join(tempDir, 'shop.db')

      // VALIDATE FILE EXISTS & IS A REAL SQLITE DATABASE
      if (!fs.existsSync(extractedDbPath) || !isValidSqliteFile(extractedDbPath)) {
        return {
          success: false,
          error: 'Invalid or corrupted backup file.',
        }
      }

      // SAFETY BACKUP OF CURRENT DB
      if (fs.existsSync(this.dbPath)) {
        fs.copyFileSync(this.dbPath, this.dbPath + '.bak')
      }

      // REMOVE STALE WAL/SHM FILES SO OLD FRAMES DO NOT CORRUPT RESTORED DB
      for (const suffix of ['-wal', '-shm']) {
        const sidecar = this.dbPath + suffix
        if (fs.existsSync(sidecar)) {
          fs.unlinkSync(sidecar)
        }
      }

      // ENSURE TARGET DIR EXISTS & REPLACE CURRENT DB
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true })
      fs.copyFileSync(extractedDbPath, this.dbPath)

      console.log('Database restored successfully')

      return { success: true }
    } catch (error: any) {
      console.error('Restore failed:', error)
      return {
        success: false,
        error: error?.message || 'Restore failed',
      }
    } finally {
      if (tempDir && fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true })
      }
    }
  }
}