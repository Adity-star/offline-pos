import { app, BrowserWindow, dialog } from 'electron'
import fs from 'fs'
import os from 'os'
import path from 'path'

export interface PrintResult {
  success: boolean
  mode?: 'printed' | 'pdf'
  filePath?: string
  cancelled?: boolean
  error?: string
}

const VIRTUAL_PRINTER_PATTERN =
  /microsoft print to pdf|print to pdf|xps document writer|onenote|fax|send to onenote|adobe pdf|foxit.*pdf|cutepdf|pdfcreator|nitro pdf/i

function extractTitle(html: string): string | null {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i)
  if (!match) return null
  const cleaned = match[1]
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned || null
}

function getParentWindow(excludeWin: BrowserWindow): BrowserWindow | undefined {
  const focused = BrowserWindow.getFocusedWindow()
  if (focused && focused !== excludeWin && !focused.isDestroyed()) {
    return focused
  }
  return BrowserWindow.getAllWindows().find(
    (w) => w !== excludeWin && !w.isDestroyed()
  )
}

async function loadHtmlIntoWindow(
  win: BrowserWindow,
  htmlContent: string
): Promise<string> {
  const tempFile = path.join(
    os.tmpdir(),
    `ak-pos-print-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.html`
  )
  await fs.promises.writeFile(tempFile, htmlContent, 'utf-8')

  await new Promise<void>((resolve, reject) => {
    let settled = false
    const finish = (err?: Error) => {
      if (settled) return
      settled = true
      if (err) reject(err)
      else resolve()
    }

    win.webContents.once('did-finish-load', () => {
      // Brief pause so embedded base64 images (e.g. QR code) finish painting
      setTimeout(() => finish(), 150)
    })

    win.webContents.once('did-fail-load', (_e, code, desc) => {
      finish(new Error(`Failed to load invoice for printing (${code}): ${desc}`))
    })

    win.loadFile(tempFile).catch((err) => {
      finish(err instanceof Error ? err : new Error(String(err)))
    })
  })

  return tempFile
}

async function saveWindowAsPdf(
  win: BrowserWindow,
  htmlContent: string,
  options: {
    defaultPrefix: string
    pageSize: 'A4'
    noMargins: boolean
  }
): Promise<PrintResult> {
  const title = extractTitle(htmlContent)
  const timestamp = new Date().toISOString().slice(0, 10)
  const defaultFileName = `${title || `${options.defaultPrefix}-${timestamp}`}.pdf`
  const defaultPath = path.join(app.getPath('documents'), defaultFileName)

  const parent = getParentWindow(win)
  const dialogOptions = {
    title: 'Save Bill as PDF',
    defaultPath,
    filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
  }

  const { canceled, filePath } = parent
    ? await dialog.showSaveDialog(parent, dialogOptions)
    : await dialog.showSaveDialog(dialogOptions)

  if (canceled || !filePath) {
    return { success: false, cancelled: true }
  }

  const pdfData = await win.webContents.printToPDF({
    printBackground: true,
    pageSize: options.pageSize,
    margins: options.noMargins
      ? { top: 0, bottom: 0, left: 0, right: 0 }
      : undefined,
  })

  await fs.promises.writeFile(filePath, pdfData)
  return { success: true, mode: 'pdf', filePath }
}

async function trySilentPrint(
  win: BrowserWindow,
  deviceName: string,
  options: {
    pageSize?: 'A4'
    noMargins: boolean
  }
): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    win.webContents.print(
      {
        silent: true,
        printBackground: true,
        deviceName,
        ...(options.pageSize ? { pageSize: options.pageSize } : {}),
        ...(options.noMargins ? { margins: { marginType: 'none' } } : {}),
      },
      (success, failureReason) => {
        if (success) {
          resolve({ success: true })
        } else {
          resolve({ success: false, error: failureReason || 'Print failed' })
        }
      }
    )
  })
}

export async function printOrSavePdf(
  htmlContent: string,
  options: {
    defaultPrefix: string
    pageSize?: 'A4'
    noMargins: boolean
  }
): Promise<PrintResult> {
  const win = new BrowserWindow({
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  let tempFile: string | null = null

  try {
    tempFile = await loadHtmlIntoWindow(win, htmlContent)

    let physicalDefaultPrinter: string | null = null
    try {
      const printers = await win.webContents.getPrintersAsync()
      const defaultPrinter = printers.find((p) => p.isDefault)
      if (
        defaultPrinter &&
        !VIRTUAL_PRINTER_PATTERN.test(defaultPrinter.name)
      ) {
        physicalDefaultPrinter = defaultPrinter.name
      }
    } catch (printerErr) {
      console.warn('Could not enumerate printers:', printerErr)
    }

    // If a physical printer is configured as default, try printing directly to it.
    if (physicalDefaultPrinter) {
      const printResult = await trySilentPrint(win, physicalDefaultPrinter, {
        pageSize: options.pageSize,
        noMargins: options.noMargins,
      })

      if (printResult.success) {
        return { success: true, mode: 'printed' }
      }

      console.warn(
        `Silent print to "${physicalDefaultPrinter}" failed (${printResult.error}). Falling back to Save PDF dialog.`
      )
    }

    // No physical default printer (or silent print failed) -> open Save PDF dialog directly.
    return await saveWindowAsPdf(win, htmlContent, {
      defaultPrefix: options.defaultPrefix,
      pageSize: options.pageSize ?? 'A4',
      noMargins: options.noMargins,
    })
  } catch (error) {
    console.error('printOrSavePdf error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Print failed',
    }
  } finally {
    if (!win.isDestroyed()) {
      win.destroy()
    }
    if (tempFile) {
      fs.promises.unlink(tempFile).catch(() => {})
    }
  }
}
