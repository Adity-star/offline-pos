import { printOrSavePdf, PrintResult } from './print-helper'

export class A4Printer {
  constructor() {}

  async printInvoice(htmlContent: string): Promise<PrintResult> {
    return printOrSavePdf(htmlContent, {
      defaultPrefix: 'Invoice',
      pageSize: 'A4',
      noMargins: true,
    })
  }
}
