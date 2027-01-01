"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/lib/prisma.ts
var prisma_exports = {};
__export(prisma_exports, {
  prisma: () => prisma
});
function getDatabasePath() {
  if (!isProduction) {
    const databaseDir = import_path4.default.join(
      process.cwd(),
      "database"
    );
    if (!import_fs4.default.existsSync(databaseDir)) {
      import_fs4.default.mkdirSync(databaseDir, {
        recursive: true
      });
    }
    return import_path4.default.join(
      databaseDir,
      "shop.db"
    );
  }
  const appData = process.env.APPDATA || import_path4.default.join(
    process.env.USERPROFILE || process.cwd(),
    "AppData",
    "Roaming"
  );
  const appDir = import_path4.default.join(
    appData,
    "ak-software"
  );
  if (!import_fs4.default.existsSync(appDir)) {
    import_fs4.default.mkdirSync(appDir, {
      recursive: true
    });
  }
  return import_path4.default.join(
    appDir,
    "shop.db"
  );
}
var import_config, import_path4, import_fs4, import_client, isProduction, dbPath, databaseUrl, globalForPrisma, prisma;
var init_prisma = __esm({
  "src/lib/prisma.ts"() {
    "use strict";
    import_config = require("dotenv/config");
    import_path4 = __toESM(require("path"));
    import_fs4 = __toESM(require("fs"));
    import_client = require("@prisma/client");
    isProduction = process.env.AK_ENV === "production" || process.env.NODE_ENV === "production";
    dbPath = getDatabasePath();
    databaseUrl = process.platform === "win32" ? `file:${dbPath.replace(/\\/g, "/")}` : `file:${dbPath}`;
    console.log("NODE_ENV:", process.env.NODE_ENV);
    console.log("AK_ENV:", process.env.AK_ENV);
    console.log("Using database:", dbPath);
    console.log("Database URL:", databaseUrl);
    globalForPrisma = globalThis;
    prisma = globalForPrisma.prisma ?? new import_client.PrismaClient({
      datasources: {
        db: {
          url: databaseUrl
        }
      },
      log: ["error"]
    });
    if (!isProduction) {
      globalForPrisma.prisma = prisma;
    }
  }
});

// src/lib/init-db.ts
var init_db_exports = {};
__export(init_db_exports, {
  initializeDatabase: () => initializeDatabase
});
function getDatabasePath2() {
  const isProduction2 = process.env.AK_ENV === "production" || process.env.NODE_ENV === "production";
  if (!isProduction2) {
    return import_path5.default.join(
      process.cwd(),
      "database",
      "shop.db"
    );
  }
  const appData = process.env.APPDATA || import_path5.default.join(
    process.env.USERPROFILE || process.cwd(),
    "AppData",
    "Roaming"
  );
  return import_path5.default.join(
    appData,
    "ak-software",
    "shop.db"
  );
}
function getTemplateDatabasePath() {
  if (import_electron5.app.isPackaged) {
    return import_path5.default.join(
      process.resourcesPath,
      "database",
      "shop-template.db"
    );
  }
  return import_path5.default.join(
    process.cwd(),
    "database",
    "shop-template.db"
  );
}
function ensureDatabaseExists() {
  const dbPath2 = getDatabasePath2();
  const templatePath = getTemplateDatabasePath();
  const dbDir = import_path5.default.dirname(dbPath2);
  if (!import_fs5.default.existsSync(dbDir)) {
    import_fs5.default.mkdirSync(dbDir, {
      recursive: true
    });
  }
  const exists = import_fs5.default.existsSync(dbPath2);
  const isEmpty = exists && import_fs5.default.statSync(dbPath2).size === 0;
  if (!exists || isEmpty) {
    console.log(
      "Database does not exist or is empty."
    );
    console.log(
      "Looking for template:",
      templatePath
    );
    if (!import_fs5.default.existsSync(templatePath)) {
      throw new Error(
        `Database template not found:
${templatePath}`
      );
    }
    import_fs5.default.copyFileSync(
      templatePath,
      dbPath2
    );
    console.log(
      "Created database from template:",
      dbPath2
    );
  }
}
async function runMigrations() {
  console.log("Running schema migrations...");
  async function columnExists(table, column) {
    const rows = await prisma.$queryRawUnsafe(
      `PRAGMA table_info(${table})`
    );
    return rows.some((r) => r.name === column);
  }
  async function tableExists(table) {
    const rows = await prisma.$queryRawUnsafe(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='${table}'`
    );
    return rows.length > 0;
  }
  if (!await tableExists("Supplier")) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "Supplier" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "mobile" TEXT NOT NULL,
        "email" TEXT,
        "address" TEXT,
        "gstNumber" TEXT,
        "pendingAmount" DECIMAL NOT NULL DEFAULT 0,
        "notes" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL
      )
    `);
    await prisma.$executeRawUnsafe(`CREATE INDEX "Supplier_mobile_idx" ON "Supplier"("mobile")`);
    await prisma.$executeRawUnsafe(`CREATE INDEX "Supplier_name_idx" ON "Supplier"("name")`);
    console.log("Migration: created Supplier table");
  }
  if (!await tableExists("Purchase")) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "Purchase" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "purchaseNumber" TEXT NOT NULL,
        "supplierId" TEXT,
        "supplierName" TEXT NOT NULL DEFAULT '',
        "userId" TEXT NOT NULL,
        "subtotal" DECIMAL NOT NULL DEFAULT 0,
        "discountAmount" DECIMAL NOT NULL DEFAULT 0,
        "taxAmount" DECIMAL NOT NULL DEFAULT 0,
        "grandTotal" DECIMAL NOT NULL DEFAULT 0,
        "paidAmount" DECIMAL NOT NULL DEFAULT 0,
        "dueAmount" DECIMAL NOT NULL DEFAULT 0,
        "paymentMode" TEXT NOT NULL DEFAULT 'CASH',
        "paymentStatus" TEXT NOT NULL DEFAULT 'PAID',
        "invoiceNumber" TEXT,
        "notes" TEXT,
        "isDeleted" BOOLEAN NOT NULL DEFAULT false,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL
      )
    `);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX "Purchase_purchaseNumber_key" ON "Purchase"("purchaseNumber")`);
    await prisma.$executeRawUnsafe(`CREATE INDEX "Purchase_supplierId_idx" ON "Purchase"("supplierId")`);
    await prisma.$executeRawUnsafe(`CREATE INDEX "Purchase_createdAt_idx" ON "Purchase"("createdAt")`);
    await prisma.$executeRawUnsafe(`CREATE INDEX "Purchase_paymentStatus_idx" ON "Purchase"("paymentStatus")`);
    console.log("Migration: created Purchase table");
  }
  if (!await tableExists("PurchaseItem")) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "PurchaseItem" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "purchaseId" TEXT NOT NULL,
        "productId" TEXT NOT NULL,
        "productName" TEXT NOT NULL DEFAULT '',
        "sku" TEXT NOT NULL DEFAULT '',
        "quantity" INTEGER NOT NULL DEFAULT 0,
        "unitCost" DECIMAL NOT NULL DEFAULT 0,
        "totalCost" DECIMAL NOT NULL DEFAULT 0,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await prisma.$executeRawUnsafe(`CREATE INDEX "PurchaseItem_purchaseId_idx" ON "PurchaseItem"("purchaseId")`);
    await prisma.$executeRawUnsafe(`CREATE INDEX "PurchaseItem_productId_idx" ON "PurchaseItem"("productId")`);
    console.log("Migration: created PurchaseItem table");
  }
  if (!await tableExists("SupplierPayment")) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "SupplierPayment" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "purchaseId" TEXT,
        "supplierId" TEXT NOT NULL,
        "amount" DECIMAL NOT NULL DEFAULT 0,
        "paymentMode" TEXT NOT NULL DEFAULT 'CASH',
        "notes" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await prisma.$executeRawUnsafe(`CREATE INDEX "SupplierPayment_supplierId_idx" ON "SupplierPayment"("supplierId")`);
    await prisma.$executeRawUnsafe(`CREATE INDEX "SupplierPayment_purchaseId_idx" ON "SupplierPayment"("purchaseId")`);
    console.log("Migration: created SupplierPayment table");
  }
  if (!await columnExists("Product", "hsnCode")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Product ADD COLUMN hsnCode TEXT`
    );
    console.log("Migration: added Product.hsnCode");
  }
  if (!await columnExists("Product", "barcode")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Product ADD COLUMN barcode TEXT`
    );
    console.log("Migration: added Product.barcode");
  }
  if (!await columnExists("Sale", "labourCost")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Sale ADD COLUMN labourCost DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added Sale.labourCost");
  }
  if (!await columnExists("Sale", "taxAmount")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Sale ADD COLUMN taxAmount DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added Sale.taxAmount");
  }
  if (!await columnExists("Sale", "gstPercentage")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Sale ADD COLUMN gstPercentage DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added Sale.gstPercentage");
  }
  if (!await columnExists("Sale", "discountType")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Sale ADD COLUMN discountType TEXT NOT NULL DEFAULT 'FLAT'`
    );
    console.log("Migration: added Sale.discountType");
  }
  if (!await columnExists("Sale", "totalProfit")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Sale ADD COLUMN totalProfit DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added Sale.totalProfit");
  }
  if (!await columnExists("SaleItem", "costPriceAtSale")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE SaleItem ADD COLUMN costPriceAtSale DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added SaleItem.costPriceAtSale");
  }
  if (!await columnExists("SaleItem", "sellingPriceAtSale")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE SaleItem ADD COLUMN sellingPriceAtSale DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added SaleItem.sellingPriceAtSale");
  }
  if (!await columnExists("SaleItem", "discountPercent")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE SaleItem ADD COLUMN discountPercent DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added SaleItem.discountPercent");
  }
  if (!await columnExists("SaleItem", "discountAmount")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE SaleItem ADD COLUMN discountAmount DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added SaleItem.discountAmount");
  }
  if (!await columnExists("SaleItem", "totalCost")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE SaleItem ADD COLUMN totalCost DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added SaleItem.totalCost");
  }
  if (!await columnExists("SaleItem", "profit")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE SaleItem ADD COLUMN profit DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added SaleItem.profit");
  }
  if (!await columnExists("Setting", "gstNumber")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Setting ADD COLUMN gstNumber TEXT`
    );
    console.log("Migration: added Setting.gstNumber");
  }
  if (!await columnExists("Setting", "logoPath")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Setting ADD COLUMN logoPath TEXT`
    );
    console.log("Migration: added Setting.logoPath");
  }
  if (!await columnExists("Setting", "bankName")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Setting ADD COLUMN bankName TEXT`
    );
    console.log("Migration: added Setting.bankName");
  }
  if (!await columnExists("Setting", "bankAccountName")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Setting ADD COLUMN bankAccountName TEXT`
    );
    console.log("Migration: added Setting.bankAccountName");
  }
  if (!await columnExists("Setting", "bankAccountNumber")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Setting ADD COLUMN bankAccountNumber TEXT`
    );
    console.log("Migration: added Setting.bankAccountNumber");
  }
  if (!await columnExists("Setting", "bankIfsc")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Setting ADD COLUMN bankIfsc TEXT`
    );
    console.log("Migration: added Setting.bankIfsc");
  }
  if (!await columnExists("Setting", "bankBranch")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Setting ADD COLUMN bankBranch TEXT`
    );
    console.log("Migration: added Setting.bankBranch");
  }
  if (!await columnExists("Purchase", "discountAmount")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Purchase ADD COLUMN discountAmount DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added Purchase.discountAmount");
  }
  if (!await columnExists("Purchase", "taxAmount")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Purchase ADD COLUMN taxAmount DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added Purchase.taxAmount");
  }
  if (!await columnExists("Purchase", "supplierName")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Purchase ADD COLUMN supplierName TEXT NOT NULL DEFAULT ''`
    );
    console.log("Migration: added Purchase.supplierName");
  }
  if (!await columnExists("Purchase", "invoiceNumber")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Purchase ADD COLUMN invoiceNumber TEXT`
    );
    console.log("Migration: added Purchase.invoiceNumber");
  }
  if (!await columnExists("Customer", "pendingAmount")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Customer ADD COLUMN pendingAmount DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added Customer.pendingAmount");
  }
  if (!await columnExists("Supplier", "pendingAmount")) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE Supplier ADD COLUMN pendingAmount DECIMAL NOT NULL DEFAULT 0`
    );
    console.log("Migration: added Supplier.pendingAmount");
  }
  console.log("Schema migrations complete.");
}
async function initializeDatabase() {
  console.log(
    "Start database initialization..."
  );
  ensureDatabaseExists();
  await prisma.$queryRawUnsafe(`PRAGMA journal_mode = WAL;`);
  await prisma.$queryRawUnsafe(`PRAGMA synchronous = NORMAL;`);
  await prisma.$queryRawUnsafe(`PRAGMA busy_timeout = 5000;`);
  await prisma.$queryRawUnsafe(`PRAGMA foreign_keys = ON;`);
  await runMigrations();
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "Sale_paymentMode_idx" ON "Sale"("paymentMode")`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "Sale_isDeleted_createdAt_idx" ON "Sale"("isDeleted", "createdAt")`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "Product_isActive_currentStock_idx" ON "Product"("isActive", "currentStock")`);
  const existingSettings = await prisma.setting.count();
  if (existingSettings === 0) {
    await prisma.setting.create({
      data: {
        storeName: "Jai Hanuman Agency",
        storeAddress: "",
        storePhone: "+91 9876543210",
        storeEmail: "",
        invoicePrefix: "INV",
        taxPercentage: new import_client2.Prisma.Decimal(0),
        currencySymbol: "\u20B9",
        thermalPaperWidth: "80mm",
        allowNegativeStock: false
      }
    });
    console.log(
      "Created default settings"
    );
  }
  await prisma.user.upsert({
    where: {
      username: "system"
    },
    update: {
      fullName: "System User",
      role: "ADMIN",
      isActive: true
    },
    create: {
      username: "system",
      password: "offline-system-user",
      fullName: "System User",
      role: "ADMIN",
      isActive: true
    }
  });
  console.log(
    "Ensured default offline system user"
  );
  const loginPasswordHash = await import_bcryptjs.default.hash("5080", 10);
  await prisma.user.upsert({
    where: {
      username: "sagar1"
    },
    update: {},
    create: {
      username: "sagar1",
      password: loginPasswordHash,
      fullName: "Sagar",
      role: "ADMIN",
      isActive: true
    }
  });
  console.log(
    "Ensured default login user (sagar1)"
  );
  const categories = [
    "Cables",
    "Buds",
    "Neckband",
    "Charger",
    "DC Charger",
    "Car Charger",
    "Glass",
    "Power Bank",
    "Speaker Battery",
    "Battery",
    "Repairing"
  ];
  for (const name of categories) {
    await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name }
    });
  }
  console.log(
    "Created default categories"
  );
  console.log(
    "Database initialization finished."
  );
}
var import_client2, import_bcryptjs, import_electron5, import_fs5, import_path5;
var init_init_db = __esm({
  "src/lib/init-db.ts"() {
    "use strict";
    import_client2 = require("@prisma/client");
    import_bcryptjs = __toESM(require("bcryptjs"));
    import_electron5 = require("electron");
    import_fs5 = __toESM(require("fs"));
    import_path5 = __toESM(require("path"));
    init_prisma();
  }
});

// electron/main.ts
var import_electron6 = require("electron");
var import_path6 = __toESM(require("path"));
var import_child_process = require("child_process");
var import_fs6 = __toESM(require("fs"));

// electron/ipc/printer.ipc.ts
var import_electron2 = require("electron");

// electron/printers/print-helper.ts
var import_electron = require("electron");
var import_fs = __toESM(require("fs"));
var import_os = __toESM(require("os"));
var import_path = __toESM(require("path"));
var VIRTUAL_PRINTER_PATTERN = /microsoft print to pdf|print to pdf|xps document writer|onenote|fax|send to onenote|adobe pdf|foxit.*pdf|cutepdf|pdfcreator|nitro pdf/i;
function extractTitle(html) {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (!match) return null;
  const cleaned = match[1].replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").replace(/\s+/g, " ").trim();
  return cleaned || null;
}
function getParentWindow(excludeWin) {
  const focused = import_electron.BrowserWindow.getFocusedWindow();
  if (focused && focused !== excludeWin && !focused.isDestroyed()) {
    return focused;
  }
  return import_electron.BrowserWindow.getAllWindows().find(
    (w) => w !== excludeWin && !w.isDestroyed()
  );
}
async function loadHtmlIntoWindow(win, htmlContent) {
  const tempFile = import_path.default.join(
    import_os.default.tmpdir(),
    `ak-pos-print-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.html`
  );
  await import_fs.default.promises.writeFile(tempFile, htmlContent, "utf-8");
  await new Promise((resolve, reject) => {
    let settled = false;
    const finish = (err) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve();
    };
    win.webContents.once("did-finish-load", () => {
      setTimeout(() => finish(), 150);
    });
    win.webContents.once("did-fail-load", (_e, code, desc) => {
      finish(new Error(`Failed to load invoice for printing (${code}): ${desc}`));
    });
    win.loadFile(tempFile).catch((err) => {
      finish(err instanceof Error ? err : new Error(String(err)));
    });
  });
  return tempFile;
}
async function saveWindowAsPdf(win, htmlContent, options) {
  const title = extractTitle(htmlContent);
  const timestamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const defaultFileName = `${title || `${options.defaultPrefix}-${timestamp}`}.pdf`;
  const defaultPath = import_path.default.join(import_electron.app.getPath("documents"), defaultFileName);
  const parent = getParentWindow(win);
  const dialogOptions = {
    title: "Save Bill as PDF",
    defaultPath,
    filters: [{ name: "PDF Document", extensions: ["pdf"] }]
  };
  const { canceled, filePath } = parent ? await import_electron.dialog.showSaveDialog(parent, dialogOptions) : await import_electron.dialog.showSaveDialog(dialogOptions);
  if (canceled || !filePath) {
    return { success: false, cancelled: true };
  }
  const pdfData = await win.webContents.printToPDF({
    printBackground: true,
    pageSize: options.pageSize,
    margins: options.noMargins ? { top: 0, bottom: 0, left: 0, right: 0 } : void 0
  });
  await import_fs.default.promises.writeFile(filePath, pdfData);
  return { success: true, mode: "pdf", filePath };
}
async function trySilentPrint(win, deviceName, options) {
  return new Promise((resolve) => {
    win.webContents.print(
      {
        silent: true,
        printBackground: true,
        deviceName,
        ...options.pageSize ? { pageSize: options.pageSize } : {},
        ...options.noMargins ? { margins: { marginType: "none" } } : {}
      },
      (success, failureReason) => {
        if (success) {
          resolve({ success: true });
        } else {
          resolve({ success: false, error: failureReason || "Print failed" });
        }
      }
    );
  });
}
async function printOrSavePdf(htmlContent, options) {
  const win = new import_electron.BrowserWindow({
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  let tempFile = null;
  try {
    tempFile = await loadHtmlIntoWindow(win, htmlContent);
    let physicalDefaultPrinter = null;
    try {
      const printers = await win.webContents.getPrintersAsync();
      const defaultPrinter = printers.find((p) => p.isDefault);
      if (defaultPrinter && !VIRTUAL_PRINTER_PATTERN.test(defaultPrinter.name)) {
        physicalDefaultPrinter = defaultPrinter.name;
      }
    } catch (printerErr) {
      console.warn("Could not enumerate printers:", printerErr);
    }
    if (physicalDefaultPrinter) {
      const printResult = await trySilentPrint(win, physicalDefaultPrinter, {
        pageSize: options.pageSize,
        noMargins: options.noMargins
      });
      if (printResult.success) {
        return { success: true, mode: "printed" };
      }
      console.warn(
        `Silent print to "${physicalDefaultPrinter}" failed (${printResult.error}). Falling back to Save PDF dialog.`
      );
    }
    return await saveWindowAsPdf(win, htmlContent, {
      defaultPrefix: options.defaultPrefix,
      pageSize: options.pageSize ?? "A4",
      noMargins: options.noMargins
    });
  } catch (error) {
    console.error("printOrSavePdf error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Print failed"
    };
  } finally {
    if (!win.isDestroyed()) {
      win.destroy();
    }
    if (tempFile) {
      import_fs.default.promises.unlink(tempFile).catch(() => {
      });
    }
  }
}

// electron/printers/thermal-printer.ts
var ThermalPrinter = class {
  constructor() {
  }
  async printReceipt(htmlContent) {
    return printOrSavePdf(htmlContent, {
      defaultPrefix: "Receipt",
      noMargins: false
    });
  }
  async testPrint() {
    const testHtml = `
      <html>
        <body style="font-family: sans-serif; text-align: center;">
          <h2>Printer Test</h2>
          <p>If you can read this, your printer is working correctly.</p>
          <hr/>
          <p>Offline POS System</p>
        </body>
      </html>
    `;
    return this.printReceipt(testHtml);
  }
};

// electron/printers/a4-printer.ts
var A4Printer = class {
  constructor() {
  }
  async printInvoice(htmlContent) {
    return printOrSavePdf(htmlContent, {
      defaultPrefix: "Invoice",
      pageSize: "A4",
      noMargins: true
    });
  }
};

// electron/ipc/printer.ipc.ts
function setupPrinterIpc() {
  const thermalPrinter = new ThermalPrinter();
  import_electron2.ipcMain.handle("print:thermal", async (event, payload) => {
    try {
      const result = await thermalPrinter.printReceipt(payload.html);
      return result;
    } catch (error) {
      console.error("Thermal print error:", error);
      return { success: false, error: error.message };
    }
  });
  const a4Printer = new A4Printer();
  import_electron2.ipcMain.handle("print:a4", async (event, payload) => {
    try {
      const result = await a4Printer.printInvoice(payload.html);
      return result;
    } catch (error) {
      console.error("A4 print error:", error);
      return { success: false, error: error.message };
    }
  });
  import_electron2.ipcMain.handle("print:test", async () => {
    try {
      const result = await thermalPrinter.testPrint();
      return result;
    } catch (error) {
      console.error("Test print error:", error);
      return { success: false, error: error.message };
    }
  });
}

// electron/ipc/backup.ipc.ts
var import_electron4 = require("electron");

// electron/backup/backup-manager.ts
var import_fs2 = __toESM(require("fs"));
var import_path2 = __toESM(require("path"));
var import_os2 = __toESM(require("os"));
var import_electron3 = require("electron");
var AdmZip = require("adm-zip");
var MAX_AUTO_BACKUPS = 30;
function resolveActiveDatabasePath() {
  const isProduction2 = import_electron3.app.isPackaged || process.env.AK_ENV === "production" || process.env.NODE_ENV === "production";
  if (!isProduction2) {
    return import_path2.default.join(process.cwd(), "database", "shop.db");
  }
  const appData = process.env.APPDATA || import_path2.default.join(process.env.USERPROFILE || process.cwd(), "AppData", "Roaming");
  return import_path2.default.join(appData, "ak-software", "shop.db");
}
var BackupManager = class {
  constructor() {
    this.dbPath = resolveActiveDatabasePath();
    this.backupDir = import_path2.default.join(
      import_os2.default.homedir(),
      "Desktop",
      "OfflinePOS_Backups"
    );
    this.configPath = import_path2.default.join(import_electron3.app.getPath("userData"), "backup-config.json");
    if (!import_fs2.default.existsSync(this.backupDir)) {
      import_fs2.default.mkdirSync(this.backupDir, {
        recursive: true
      });
    }
    console.log("Database path:", this.dbPath);
    console.log("Backup directory:", this.backupDir);
  }
  getConfig() {
    try {
      if (import_fs2.default.existsSync(this.configPath)) {
        const raw = import_fs2.default.readFileSync(this.configPath, "utf-8");
        const parsed = JSON.parse(raw);
        return {
          secondaryBackupDir: typeof parsed?.secondaryBackupDir === "string" && parsed.secondaryBackupDir.trim() ? parsed.secondaryBackupDir.trim() : null
        };
      }
    } catch (err) {
      console.warn("Could not read backup config:", err);
    }
    return { secondaryBackupDir: null };
  }
  setSecondaryDir(dir) {
    const config = {
      secondaryBackupDir: dir && dir.trim() ? dir.trim() : null
    };
    try {
      import_fs2.default.mkdirSync(import_path2.default.dirname(this.configPath), { recursive: true });
      import_fs2.default.writeFileSync(this.configPath, JSON.stringify(config, null, 2), "utf-8");
    } catch (err) {
      console.error("Could not save backup config:", err);
      throw err;
    }
    return config;
  }
  copyToSecondary(sourceFilePath, fileName) {
    const { secondaryBackupDir } = this.getConfig();
    if (!secondaryBackupDir) return {};
    try {
      if (!import_fs2.default.existsSync(secondaryBackupDir)) {
        return { secondaryError: `Secondary folder not accessible: ${secondaryBackupDir}` };
      }
      const destPath = import_path2.default.join(secondaryBackupDir, fileName);
      import_fs2.default.copyFileSync(sourceFilePath, destPath);
      console.log("Secondary backup copied:", destPath);
      return { secondaryCopyPath: destPath };
    } catch (err) {
      console.warn("Secondary backup copy failed:", err);
      return { secondaryError: err?.message || "Failed to copy to secondary folder" };
    }
  }
  pruneOldBackups() {
    try {
      const autoBackups = import_fs2.default.readdirSync(this.backupDir).filter((f) => f.startsWith("pos_auto_backup_") && f.endsWith(".zip")).map((f) => {
        const fullPath = import_path2.default.join(this.backupDir, f);
        return { fullPath, mtime: import_fs2.default.statSync(fullPath).mtimeMs };
      }).sort((a, b) => b.mtime - a.mtime);
      for (const old of autoBackups.slice(MAX_AUTO_BACKUPS)) {
        import_fs2.default.unlinkSync(old.fullPath);
      }
    } catch (err) {
      console.warn("Could not prune old auto-backups:", err);
    }
  }
  async createDailyAutoBackup() {
    try {
      if (!import_fs2.default.existsSync(this.dbPath)) return;
      const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const autoFileName = `pos_auto_backup_${today}.zip`;
      const autoFilePath = import_path2.default.join(this.backupDir, autoFileName);
      if (import_fs2.default.existsSync(autoFilePath)) {
        return;
      }
      const zip = new AdmZip();
      zip.addLocalFile(this.dbPath);
      zip.writeZip(autoFilePath);
      console.log("Daily auto-backup created:", autoFilePath);
      this.copyToSecondary(autoFilePath, autoFileName);
      this.pruneOldBackups();
    } catch (err) {
      console.error("Daily auto-backup failed:", err);
    }
  }
  async createBackup() {
    try {
      if (!import_fs2.default.existsSync(this.dbPath)) {
        console.error("Database not found:", this.dbPath);
        return {
          success: false,
          error: "Database file not found."
        };
      }
      const dateStr = (/* @__PURE__ */ new Date()).toISOString().replace(/[:T]/g, "-").split(".")[0];
      const backupFileName = `pos_backup_${dateStr}.zip`;
      const backupFilePath = import_path2.default.join(this.backupDir, backupFileName);
      const zip = new AdmZip();
      zip.addLocalFile(this.dbPath);
      zip.writeZip(backupFilePath);
      console.log("Backup created:", backupFilePath);
      const { secondaryCopyPath, secondaryError } = this.copyToSecondary(
        backupFilePath,
        backupFileName
      );
      return {
        success: true,
        filePath: backupFilePath,
        secondaryCopyPath,
        secondaryError
      };
    } catch (error) {
      console.error("Backup failed:", error);
      return {
        success: false,
        error: error?.message || "Backup failed"
      };
    }
  }
  async getBackupStatus() {
    const backups = await this.listBackups();
    const { secondaryBackupDir } = this.getConfig();
    const secondaryDirAvailable = Boolean(
      secondaryBackupDir && import_fs2.default.existsSync(secondaryBackupDir)
    );
    if (backups.length === 0) {
      return {
        lastBackupAt: null,
        lastBackupName: null,
        daysSinceBackup: null,
        totalBackups: 0,
        secondaryBackupDir,
        secondaryDirAvailable
      };
    }
    const latest = backups[0];
    const lastDate = new Date(latest.createdAt);
    const diffMs = Math.max(0, Date.now() - lastDate.getTime());
    const daysSinceBackup = Math.floor(diffMs / (1e3 * 60 * 60 * 24));
    return {
      lastBackupAt: lastDate.toISOString(),
      lastBackupName: latest.name,
      daysSinceBackup,
      totalBackups: backups.length,
      secondaryBackupDir,
      secondaryDirAvailable
    };
  }
  async listBackups() {
    try {
      if (!import_fs2.default.existsSync(this.backupDir)) {
        return [];
      }
      const files = import_fs2.default.readdirSync(this.backupDir);
      return files.filter((file) => file.endsWith(".zip")).map((file) => {
        const fullPath = import_path2.default.join(this.backupDir, file);
        const stats = import_fs2.default.statSync(fullPath);
        return {
          name: file,
          path: fullPath,
          size: stats.size,
          createdAt: stats.birthtime
        };
      }).sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
      );
    } catch (error) {
      console.error("List backup error:", error);
      return [];
    }
  }
};

// electron/backup/restore-manager.ts
var import_fs3 = __toESM(require("fs"));
var import_path3 = __toESM(require("path"));
var import_os3 = __toESM(require("os"));
var AdmZip2 = require("adm-zip");
var SQLITE_HEADER = Buffer.from("SQLite format 3\0", "utf8");
function isValidSqliteFile(filePath) {
  try {
    const fd = import_fs3.default.openSync(filePath, "r");
    const header = Buffer.alloc(16);
    const bytesRead = import_fs3.default.readSync(fd, header, 0, 16, 0);
    import_fs3.default.closeSync(fd);
    return bytesRead === 16 && header.equals(SQLITE_HEADER);
  } catch {
    return false;
  }
}
var RestoreManager = class {
  constructor() {
    this.dbPath = resolveActiveDatabasePath();
    console.log("Restore DB path:", this.dbPath);
  }
  async restoreBackup(zipPath) {
    let tempDir = null;
    try {
      if (!import_fs3.default.existsSync(zipPath)) {
        return {
          success: false,
          error: "Backup file not found."
        };
      }
      tempDir = import_path3.default.join(import_os3.default.tmpdir(), `pos_restore_${Date.now()}`);
      import_fs3.default.mkdirSync(tempDir, { recursive: true });
      const zip = new AdmZip2(zipPath);
      zip.extractAllTo(tempDir, true);
      const extractedDbPath = import_path3.default.join(tempDir, "shop.db");
      if (!import_fs3.default.existsSync(extractedDbPath) || !isValidSqliteFile(extractedDbPath)) {
        return {
          success: false,
          error: "Invalid or corrupted backup file."
        };
      }
      if (import_fs3.default.existsSync(this.dbPath)) {
        import_fs3.default.copyFileSync(this.dbPath, this.dbPath + ".bak");
      }
      for (const suffix of ["-wal", "-shm"]) {
        const sidecar = this.dbPath + suffix;
        if (import_fs3.default.existsSync(sidecar)) {
          import_fs3.default.unlinkSync(sidecar);
        }
      }
      import_fs3.default.mkdirSync(import_path3.default.dirname(this.dbPath), { recursive: true });
      import_fs3.default.copyFileSync(extractedDbPath, this.dbPath);
      console.log("Database restored successfully");
      return { success: true };
    } catch (error) {
      console.error("Restore failed:", error);
      return {
        success: false,
        error: error?.message || "Restore failed"
      };
    } finally {
      if (tempDir && import_fs3.default.existsSync(tempDir)) {
        import_fs3.default.rmSync(tempDir, { recursive: true, force: true });
      }
    }
  }
};

// electron/ipc/backup.ipc.ts
async function checkpointDatabase() {
  try {
    const { prisma: prisma2 } = await Promise.resolve().then(() => (init_prisma(), prisma_exports));
    await prisma2.$queryRawUnsafe("PRAGMA wal_checkpoint(FULL);");
  } catch (err) {
    console.warn("WAL checkpoint skipped:", err);
  }
}
function setupBackupIpc() {
  const backupManager = new BackupManager();
  const restoreManager = new RestoreManager();
  import_electron4.ipcMain.handle("backup:create", async () => {
    try {
      await checkpointDatabase();
      const result = await backupManager.createBackup();
      return result;
    } catch (error) {
      console.error("Backup create error:", error);
      return { success: false, error: error.message };
    }
  });
  import_electron4.ipcMain.handle("backup:list", async () => {
    try {
      return await backupManager.listBackups();
    } catch (error) {
      console.error("Backup list error:", error);
      return [];
    }
  });
  import_electron4.ipcMain.handle("backup:status", async () => {
    try {
      return await backupManager.getBackupStatus();
    } catch (error) {
      console.error("Backup status error:", error);
      return {
        lastBackupAt: null,
        lastBackupName: null,
        daysSinceBackup: null,
        totalBackups: 0,
        secondaryBackupDir: null,
        secondaryDirAvailable: false
      };
    }
  });
  import_electron4.ipcMain.handle("backup:choose-secondary-dir", async () => {
    try {
      const { canceled, filePaths } = await import_electron4.dialog.showOpenDialog({
        title: "Choose Secondary Backup Folder (USB / Google Drive)",
        properties: ["openDirectory", "createDirectory"]
      });
      if (canceled || filePaths.length === 0) {
        return { success: false, cancelled: true };
      }
      backupManager.setSecondaryDir(filePaths[0]);
      const status = await backupManager.getBackupStatus();
      return { success: true, status };
    } catch (error) {
      console.error("Choose secondary dir error:", error);
      return { success: false, error: error.message };
    }
  });
  import_electron4.ipcMain.handle("backup:clear-secondary-dir", async () => {
    try {
      backupManager.setSecondaryDir(null);
      const status = await backupManager.getBackupStatus();
      return { success: true, status };
    } catch (error) {
      console.error("Clear secondary dir error:", error);
      return { success: false, error: error.message };
    }
  });
  import_electron4.ipcMain.handle("backup:restore", async (event, filePath) => {
    try {
      let pathToRestore = filePath;
      if (!pathToRestore) {
        const { canceled, filePaths } = await import_electron4.dialog.showOpenDialog({
          properties: ["openFile"],
          filters: [{ name: "ZIP Archives", extensions: ["zip"] }]
        });
        if (canceled || filePaths.length === 0) {
          return { success: false, error: "Cancelled" };
        }
        pathToRestore = filePaths[0];
      }
      const result = await restoreManager.restoreBackup(pathToRestore);
      return result;
    } catch (error) {
      console.error("Restore error:", error);
      return { success: false, error: error.message };
    }
  });
}

// electron/main.ts
var isDev = !import_electron6.app.isPackaged;
var mainWindow = null;
var nextServer = null;
var NEXT_PORT = 3e3;
import_electron6.app.disableHardwareAcceleration();
import_electron6.app.commandLine.appendSwitch("disable-gpu");
import_electron6.app.commandLine.appendSwitch(
  "js-flags",
  "--max-old-space-size=4096"
);
function waitForServer(url, timeout = 3e4) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const check = () => {
      fetch(url).then(() => {
        console.log(
          `Next.js server is ready at ${url}`
        );
        resolve();
      }).catch(() => {
        if (Date.now() - start > timeout) {
          reject(
            new Error(
              `Next.js server did not start within ${timeout}ms`
            )
          );
          return;
        }
        setTimeout(check, 300);
      });
    };
    check();
  });
}
async function startNextServer() {
  if (isDev) {
    return;
  }
  const serverDir = import_path6.default.join(
    process.resourcesPath,
    "next-app"
  );
  const serverPath = import_path6.default.join(
    serverDir,
    "server.js"
  );
  console.log(
    "Next.js server directory:",
    serverDir
  );
  console.log(
    "Next.js server path:",
    serverPath
  );
  if (!import_fs6.default.existsSync(serverPath)) {
    throw new Error(
      `Next.js standalone server not found:
${serverPath}`
    );
  }
  nextServer = (0, import_child_process.spawn)(
    process.execPath,
    [serverPath],
    {
      cwd: serverDir,
      env: {
        ...process.env,
        NODE_ENV: "production",
        PORT: String(NEXT_PORT),
        HOSTNAME: "127.0.0.1",
        ELECTRON_RUN_AS_NODE: "1"
      },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true
    }
  );
  nextServer.stdout?.on(
    "data",
    (data) => {
      console.log(
        `[Next] ${data.toString().trim()}`
      );
    }
  );
  nextServer.stderr?.on(
    "data",
    (data) => {
      console.error(
        `[Next ERROR] ${data.toString().trim()}`
      );
    }
  );
  nextServer.on(
    "error",
    (error) => {
      console.error(
        "Next.js process error:",
        error
      );
    }
  );
  nextServer.on(
    "exit",
    (code, signal) => {
      console.log(
        `Next.js server exited. Code: ${code}, Signal: ${signal}`
      );
      nextServer = null;
    }
  );
  await waitForServer(
    `http://127.0.0.1:${NEXT_PORT}`
  );
}
function createWindow() {
  mainWindow = new import_electron6.BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    autoHideMenuBar: true,
    backgroundColor: "#ffffff",
    webPreferences: {
      preload: import_path6.default.join(
        __dirname,
        "preload.js"
      ),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  mainWindow.webContents.on(
    "did-fail-load",
    (_, code, desc) => {
      console.error(
        "Renderer failed:",
        code,
        desc
      );
    }
  );
  mainWindow.webContents.on(
    "console-message",
    (_, level, message) => {
      console.log(
        `Renderer [${level}]`,
        message
      );
    }
  );
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }
  if (isDev) {
    mainWindow.loadURL(
      "http://localhost:3000"
    );
  } else {
    mainWindow.loadURL(
      `http://127.0.0.1:${NEXT_PORT}`
    );
  }
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}
import_electron6.app.whenReady().then(async () => {
  setupPrinterIpc();
  setupBackupIpc();
  import_electron6.ipcMain.handle(
    "get-app-path",
    () => {
      return import_electron6.app.getAppPath();
    }
  );
  process.env.AK_ENV = isDev ? "development" : "production";
  const {
    initializeDatabase: initializeDatabase2
  } = await Promise.resolve().then(() => (init_init_db(), init_db_exports));
  await initializeDatabase2();
  await checkpointDatabase();
  await new BackupManager().createDailyAutoBackup();
  await startNextServer();
  createWindow();
  import_electron6.app.on("activate", () => {
    if (import_electron6.BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
}).catch((err) => {
  console.error(
    "Electron startup failed:",
    err
  );
});
import_electron6.app.on("before-quit", () => {
  checkpointDatabase().catch(() => {
  });
  if (nextServer && !nextServer.killed) {
    console.log(
      "Stopping Next.js server..."
    );
    nextServer.kill();
    nextServer = null;
  }
});
import_electron6.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    import_electron6.app.quit();
  }
});
//# sourceMappingURL=main.js.map