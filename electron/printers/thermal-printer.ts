import { printOrSavePdf, PrintResult } from './print-helper'

export class ThermalPrinter {
  constructor() {}

  async printReceipt(htmlContent: string): Promise<PrintResult> {
    return printOrSavePdf(htmlContent, {
      defaultPrefix: 'Receipt',
      noMargins: false,
    })
  }

  async testPrint(): Promise<PrintResult> {
    const testHtml = `
      <html>
        <body style="font-family: sans-serif; text-align: center;">
          <h2>Printer Test</h2>
          <p>If you can read this, your printer is working correctly.</p>
          <hr/>
          <p>Offline POS System</p>
        </body>
      </html>
    `
    return this.printReceipt(testHtml)
  }
}