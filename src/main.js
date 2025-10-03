const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("node:path");
// Use both fs and fs/promises: fs for streams, fsp for promise-based FS calls
const fs = require("fs");
const fsp = require("fs/promises");
const Database = require("better-sqlite3");
const PDFDocument = require("pdfkit");

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (require("electron-squirrel-startup")) {
  app.quit();
}

// -------------------- PATH HELPERS -------------------- //
const getDataPath = (fileName) => {
  if (process.env.NODE_ENV !== "production") {
    return path.join(__dirname, "..", "..", "src", "data", fileName);
  }
  return path.join(app.getPath("userData"), "data", fileName);
};

const getDatabasePath = () => path.join(app.getPath("userData"), "data", "app.db");

const ensureDataFolder = async () => {
  const dataDir = path.join(app.getPath("userData"), "data");
  await fsp.mkdir(dataDir, { recursive: true });
};

// -------------------- DATABASE -------------------- //
let db;
const initDatabase = async () => {
  await ensureDataFolder();
  const dbPath = getDatabasePath();
  db = new Database(dbPath);

  db.exec(`
	CREATE TABLE IF NOT EXISTS clients (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		name TEXT NOT NULL,
		email TEXT,
		phone TEXT,
		company_name TEXT,
		company_address TEXT,
		company_tax_number TEXT,
		notes TEXT
	);

	CREATE TABLE IF NOT EXISTS quotations (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		quotation_number TEXT UNIQUE,
		client_id INTEGER,
		includeVAT INTEGER DEFAULT 1,
		subtotal REAL DEFAULT 0,
		vat REAL DEFAULT 0,
		total REAL DEFAULT 0,
		status TEXT DEFAULT 'draft',
		created_at TEXT DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY(client_id) REFERENCES clients(id)
	);

	CREATE TABLE IF NOT EXISTS quotation_items (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		quotation_id INTEGER,
		description TEXT,
		quantity REAL,
		price REAL,
		amount REAL,
		FOREIGN KEY(quotation_id) REFERENCES quotations(id)
	);

	CREATE TABLE IF NOT EXISTS invoices (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		invoice_number TEXT UNIQUE,
		client_id INTEGER,
		purchase_order TEXT,
		includeVAT INTEGER DEFAULT 1,
		subtotal REAL DEFAULT 0,
		vat REAL DEFAULT 0,
		total REAL DEFAULT 0,
		status TEXT DEFAULT 'draft',
		created_at TEXT DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY(client_id) REFERENCES clients(id)
	);

	CREATE TABLE IF NOT EXISTS invoice_items (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		invoice_id INTEGER,
		description TEXT,
		quantity REAL,
		price REAL,
		amount REAL,
		FOREIGN KEY(invoice_id) REFERENCES invoices(id)
	);

	CREATE TABLE IF NOT EXISTS pumps (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		source TEXT NOT NULL,
		dateArrived TEXT,
		dateStripped TEXT,
		datePartsOrdered TEXT,
		dateRepaired TEXT,
		dateDelivered TEXT,
		damagedParts TEXT
	);

	CREATE TABLE IF NOT EXISTS company_settings (
		id INTEGER PRIMARY KEY CHECK (id = 1),
		name TEXT,
		address TEXT,
		phone TEXT,
		email TEXT,
		taxNumber TEXT,
		letterhead_path TEXT,
		starting_invoice_number INTEGER DEFAULT 1,
		starting_quotation_number INTEGER DEFAULT 1
	);
  `);

  // Add columns if missing (safe migrations)
  const clientColumns = db.pragma("table_info(clients)");
  const hasCompanyName = clientColumns.some((col) => col.name === "company_name");
  const hasCompanyAddress = clientColumns.some((col) => col.name === "company_address");
  const hasCompanyTaxNumber = clientColumns.some((col) => col.name === "company_tax_number");
  const hasNotes = clientColumns.some((col) => col.name === "notes");

  if (!hasCompanyName) {
    db.exec(`ALTER TABLE clients ADD COLUMN company_name TEXT`);
  }
  if (!hasCompanyAddress) {
    db.exec(`ALTER TABLE clients ADD COLUMN company_address TEXT`);
  }
  if (!hasCompanyTaxNumber) {
    db.exec(`ALTER TABLE clients ADD COLUMN company_tax_number TEXT`);
  }
  if (!hasNotes) {
    db.exec(`ALTER TABLE clients ADD COLUMN notes TEXT`);
  }

  const settingsColumns = db.pragma("table_info(company_settings)");
  const hasLetterheadPath = settingsColumns.some((col) => col.name === "letterhead_path");
  const hasStartingInvoiceNumber = settingsColumns.some((col) => col.name === "starting_invoice_number");
  const hasStartingQuotationNumber = settingsColumns.some((col) => col.name === "starting_quotation_number");

  if (!hasLetterheadPath) {
    db.exec(`ALTER TABLE company_settings ADD COLUMN letterhead_path TEXT`);
  }
  if (!hasStartingInvoiceNumber) {
    // this will be a no-op if column already exists
    try {
      db.exec(`ALTER TABLE company_settings ADD COLUMN starting_invoice_number INTEGER DEFAULT 1`);
    } catch (e) {
      // SQLite older versions sometimes can't add with DEFAULT; ignore if fails
    }
  }
  if (!hasStartingQuotationNumber) {
    try {
      db.exec(`ALTER TABLE company_settings ADD COLUMN starting_quotation_number INTEGER DEFAULT 1`);
    } catch (e) {
      // ignore
    }
  }

  const invoiceColumns = db.pragma("table_info(invoices)");
  const quotationColumns = db.pragma("table_info(quotations)");

  const hasInvoiceStatus = invoiceColumns.some((col) => col.name === "status");
  const hasQuotationStatus = quotationColumns.some((col) => col.name === "status");
  const hasInvoiceNumber = invoiceColumns.some((col) => col.name === "invoice_number");
  const hasQuotationNumber = quotationColumns.some((col) => col.name === "quotation_number");

  if (!hasInvoiceStatus) {
    try {
      db.exec(`ALTER TABLE invoices ADD COLUMN status TEXT DEFAULT 'draft'`);
    } catch (e) {
      console.error("Error adding status column to invoices:", e);
    }
  }

  if (!hasQuotationStatus) {
    try {
      db.exec(`ALTER TABLE quotations ADD COLUMN status TEXT DEFAULT 'draft'`);
    } catch (e) {
      console.error("Error adding status column to quotations:", e);
    }
  }

  if (!hasInvoiceNumber) {
    try {
      db.exec(`ALTER TABLE invoices ADD COLUMN invoice_number TEXT`);
      const existingInvoices = db.prepare("SELECT id FROM invoices WHERE invoice_number IS NULL ORDER BY id").all();
      existingInvoices.forEach((invoice, index) => {
        const year = new Date().getFullYear();
        const number = (index + 1).toString().padStart(3, "0");
        const invoiceNumber = `INV-${year}-${number}`;
        db.prepare("UPDATE invoices SET invoice_number = ? WHERE id = ?").run(invoiceNumber, invoice.id);
      });
      db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_invoice_number ON invoices(invoice_number)`);
    } catch (e) {
      console.error("Error adding invoice_number column:", e);
    }
  }

  if (!hasQuotationNumber) {
    try {
      db.exec(`ALTER TABLE quotations ADD COLUMN quotation_number TEXT`);
      const existingQuotations = db.prepare("SELECT id FROM quotations WHERE quotation_number IS NULL ORDER BY id").all();
      existingQuotations.forEach((quotation, index) => {
        const year = new Date().getFullYear();
        const number = (index + 1).toString().padStart(3, "0");
        const quotationNumber = `QUO-${year}-${number}`;
        db.prepare("UPDATE quotations SET quotation_number = ? WHERE id = ?").run(quotationNumber, quotation.id);
      });
      db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_quotation_number ON quotations(quotation_number)`);
    } catch (e) {
      console.error("Error adding quotation_number column:", e);
    }
  }
};

// -------------------- IPC HANDLERS -------------------- //

// Clients
ipcMain.handle("get-clients", () => db.prepare("SELECT * FROM clients ORDER BY name").all());
ipcMain.handle("add-client", (event, client) => {
  const info = db
    .prepare(
      "INSERT INTO clients (name, email, phone, company_name, company_address, company_tax_number, notes) VALUES (?, ?, ?, ?, ?, ?, ?)"
    )
    .run(
      client.name,
      client.email,
      client.phone,
      client.company_name || null,
      client.company_address || null,
      client.company_tax_number || null,
      client.notes || null
    );
  return { id: info.lastInsertRowid, ...client };
});
ipcMain.handle("update-client", (event, client) => {
  db.prepare(
    "UPDATE clients SET name = ?, email = ?, phone = ?, company_name = ?, company_address = ?, company_tax_number = ?, notes = ? WHERE id = ?"
  ).run(
    client.name,
    client.email,
    client.phone,
    client.company_name || null,
    client.company_address || null,
    client.company_tax_number || null,
    client.notes || null,
    client.id
  );
  return { success: true };
});
ipcMain.handle("delete-client", (event, id) => {
  db.prepare("DELETE FROM clients WHERE id = ?").run(id);
  return { success: true };
});

// Quotations
ipcMain.handle("get-quotations", () => {
  const quotations = db
    .prepare(
      `
	SELECT q.*, c.name AS client_name, c.email AS client_email, c.phone AS client_phone
	FROM quotations q
	LEFT JOIN clients c ON q.client_id = c.id
	ORDER BY q.created_at DESC
  `
    )
    .all();

  quotations.forEach((q) => {
    q.items = db.prepare("SELECT * FROM quotation_items WHERE quotation_id = ?").all(q.id);
    q.client = { id: q.client_id, name: q.client_name, email: q.client_email, phone: q.client_phone };
  });
  return quotations;
});

ipcMain.handle("add-quotation", (event, quotation) => {
  const quotationNumber = generateQuotationNumber();
  const info = db
    .prepare(
      `
	INSERT INTO quotations (quotation_number, client_id, includeVAT, subtotal, vat, total, status)
	VALUES (?, ?, ?, ?, ?, ?, ?)
  `
    )
    .run(quotationNumber, quotation.client_id, quotation.includeVAT ? 1 : 0, quotation.subtotal, quotation.vat, quotation.total, quotation.status || "draft");
  const quotationId = info.lastInsertRowid;

  const insertItem = db.prepare(
    `
	INSERT INTO quotation_items (quotation_id, description, quantity, price, amount)
	VALUES (?, ?, ?, ?, ?)
  `
  );
  if (Array.isArray(quotation.items)) {
    quotation.items.forEach((item) => insertItem.run(quotationId, item.description, item.quantity, item.price, item.amount));
  }
  return { id: quotationId, quotation_number: quotationNumber };
});

ipcMain.handle("update-quotation", (event, quotation) => {
  db
    .prepare(`
	UPDATE quotations
	SET client_id = ?, includeVAT = ?, subtotal = ?, vat = ?, total = ?, status = ?
	WHERE id = ?
  `)
    .run(quotation.client_id, quotation.includeVAT ? 1 : 0, quotation.subtotal, quotation.vat, quotation.total, quotation.status || "draft", quotation.id);

  db.prepare("DELETE FROM quotation_items WHERE quotation_id = ?").run(quotation.id);
  const insertItem = db.prepare(`
	INSERT INTO quotation_items (quotation_id, description, quantity, price, amount)
	VALUES (?, ?, ?, ?, ?)
  `);
  if (Array.isArray(quotation.items)) {
    quotation.items.forEach((item) => insertItem.run(quotation.id, item.description, item.quantity, item.price, item.amount));
  }
  return { success: true };
});

ipcMain.handle("delete-quotation", (event, id) => {
  db.prepare("DELETE FROM quotation_items WHERE quotation_id = ?").run(id);
  db.prepare("DELETE FROM quotations WHERE id = ?").run(id);
  return { success: true };
});

// Invoices
ipcMain.handle("get-invoices", () => {
  const invoices = db
    .prepare(
      `
	SELECT i.*, c.name AS client_name, c.email AS client_email, c.phone AS client_phone
	FROM invoices i
	LEFT JOIN clients c ON i.client_id = c.id
	ORDER BY i.created_at DESC
  `
    )
    .all();

  invoices.forEach((inv) => {
    inv.items = db.prepare("SELECT * FROM invoice_items WHERE invoice_id = ?").all(inv.id);
  });
  return invoices;
});

ipcMain.handle("add-invoice", (event, invoice) => {
  const invoiceNumber = generateInvoiceNumber();
  const info = db
    .prepare(
      `
	INSERT INTO invoices (invoice_number, client_id, purchase_order, includeVAT, subtotal, vat, total, status)
	VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `
    )
    .run(
      invoiceNumber,
      invoice.client_id,
      invoice.purchase_order || "",
      invoice.includeVAT ? 1 : 0,
      invoice.subtotal,
      invoice.vat,
      invoice.total,
      invoice.status || "draft"
    );
  const invoiceId = info.lastInsertRowid;

  const insertItem = db.prepare(`
	INSERT INTO invoice_items (invoice_id, description, quantity, price, amount)
	VALUES (?, ?, ?, ?, ?)
  `);
  if (Array.isArray(invoice.items)) {
    invoice.items.forEach((item) => insertItem.run(invoiceId, item.description, item.quantity, item.price, item.amount));
  }
  return { id: invoiceId, invoice_number: invoiceNumber };
});

ipcMain.handle("update-invoice", (event, invoice) => {
  db
    .prepare(`
	UPDATE invoices
	SET client_id = ?, purchase_order = ?, includeVAT = ?, subtotal = ?, vat = ?, total = ?, status = ?
	WHERE id = ?
  `)
    .run(invoice.client_id, invoice.purchase_order || "", invoice.includeVAT ? 1 : 0, invoice.subtotal, invoice.vat, invoice.total, invoice.status || "draft", invoice.id);

  db.prepare("DELETE FROM invoice_items WHERE invoice_id = ?").run(invoice.id);
  const insertItem = db.prepare(`
	INSERT INTO invoice_items (invoice_id, description, quantity, price, amount)
	VALUES (?, ?, ?, ?, ?)
  `);
  if (Array.isArray(invoice.items)) {
    invoice.items.forEach((item) => insertItem.run(invoice.id, item.description, item.quantity, item.price, item.amount));
  }
  return { success: true };
});

ipcMain.handle("delete-invoice", (event, id) => {
  db.prepare("DELETE FROM invoice_items WHERE invoice_id = ?").run(id);
  db.prepare("DELETE FROM invoices WHERE id = ?").run(id);
  return { success: true };
});

// Pumps
ipcMain.handle("get-pumps", () => {
  return db.prepare("SELECT * FROM pumps ORDER BY id DESC").all();
});

ipcMain.handle("add-pump", (event, pump) => {
  const info = db
    .prepare(
      `
	INSERT INTO pumps (source, dateArrived, dateStripped, datePartsOrdered, dateRepaired, dateDelivered, damagedParts)
	VALUES (?, ?, ?, ?, ?, ?, ?)
  `
    )
    .run(
      pump.source,
      pump.dateArrived || null,
      pump.dateStripped || null,
      pump.datePartsOrdered || null,
      pump.dateRepaired || null,
      pump.dateDelivered || null,
      pump.damagedParts ? JSON.stringify(pump.damagedParts) : null
    );
  return { id: info.lastInsertRowid };
});

ipcMain.handle("update-pump", (event, pump) => {
  db
    .prepare(`
	UPDATE pumps
	SET source = ?, dateArrived = ?, dateStripped = ?, datePartsOrdered = ?, dateRepaired = ?, dateDelivered = ?, damagedParts = ?
	WHERE id = ?
  `)
    .run(
      pump.source,
      pump.dateArrived || null,
      pump.dateStripped || null,
      pump.datePartsOrdered || null,
      pump.dateRepaired || null,
      pump.dateDelivered || null,
      pump.damagedParts ? JSON.stringify(pump.damagedParts) : null,
      pump.id
    );
  return { success: true };
});

ipcMain.handle("delete-pump", (event, id) => {
  db.prepare("DELETE FROM pumps WHERE id = ?").run(id);
  return { success: true };
});

// -------------------- PDF GENERATION -------------------- //
const generatePDF = async (type, data, saveDialogTitle, defaultFileName) => {
  try {
    const companyDetails = db.prepare("SELECT * FROM company_settings WHERE id = 1").get() || {};

    const result = await dialog.showSaveDialog({
      title: saveDialogTitle,
      defaultPath: defaultFileName,
      filters: [{ name: "PDF Files", extensions: ["pdf"] }]
    });

    if (result.canceled) return { success: false, message: "Cancelled" };

    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const stream = fs.createWriteStream(result.filePath);
    doc.pipe(stream);

    // Letterhead
    if (companyDetails.letterhead_path) {
      try {
        doc.image(companyDetails.letterhead_path, 50, 20, { fit: [500, 80], align: "center" });
        doc.moveDown(3);
      } catch (err) {
        console.warn("Could not load letterhead image:", err);
        doc.moveDown(1);
      }
    }

    // Company Header
    doc.fontSize(24).fillColor("#2c3e50").font("Helvetica-Bold").text(companyDetails.name || "Company Name", { align: "center" });
    doc.fontSize(10).fillColor("#666").font("Helvetica").text(companyDetails.address || "", { align: "center" });
    doc.text(`${companyDetails.phone || ""} | ${companyDetails.email || ""}`, { align: "center" });
    if (companyDetails.taxNumber) {
      doc.text(`Tax Number: ${companyDetails.taxNumber}`, { align: "center" });
    }
    doc.moveDown(2);

    // Document Title Banner
    const titleY = doc.y;
    doc.rect(50, titleY, 495, 35).fill("#3498db");
    doc.fontSize(18).fillColor("#ffffff").font("Helvetica-Bold").text(type.toUpperCase(), 50, titleY + 10, { align: "center" });
    doc.moveDown(2);

    // Document Details
    const isInvoice = type === "invoice";
    doc.fontSize(11).fillColor("#333").font("Helvetica");
    const detailsY = doc.y;
    doc.text(`${type.charAt(0).toUpperCase() + type.slice(1)} Number:`, 50, detailsY);
    doc.font("Helvetica-Bold").text(`#${data[`${type}_number`]}`, 180, detailsY);
    doc.font("Helvetica").text("Date:", 350, detailsY);
    doc.font("Helvetica-Bold").text(new Date(data.created_at).toLocaleDateString(), 400, detailsY);
    doc.moveDown(1.5);

    // Client Details Section
    let client = null;
    if (data.client_id) {
      try {
        client = db.prepare("SELECT * FROM clients WHERE id = ?").get(data.client_id);
      } catch (e) {
        console.warn("Could not fetch client:", e);
      }
    }

    doc.fontSize(12).fillColor("#2c3e50").font("Helvetica-Bold").text(isInvoice ? "Bill To:" : "Prepared For:", 50, doc.y);
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#333").font("Helvetica");

    if (client) {
      doc.text(client.name);
      if (client.company_name) doc.text(client.company_name);
      if (client.email) doc.text(`Email: ${client.email}`);
      if (client.phone) doc.text(`Phone: ${client.phone}`);
      if (client.company_address) doc.text(`Address: ${client.company_address}`);
      if (client.company_tax_number) doc.text(`Tax #: ${client.company_tax_number}`);
    } else {
      doc.text(data.client_name || "N/A");
      if (data.client_email) doc.text(data.client_email);
      if (data.client_phone) doc.text(data.client_phone);
    }

    if (isInvoice && data.purchase_order) {
      doc.moveDown(0.5);
      doc.font("Helvetica-Bold").text("PO Number: ", { continued: true }).font("Helvetica").text(data.purchase_order);
    }

    doc.moveDown(2);

    // Items Table Header
    const tableTop = doc.y;
    doc.rect(50, tableTop, 495, 25).fillAndStroke("#f8f9fa", "#dee2e6");
    doc.fontSize(10).fillColor("#2c3e50").font("Helvetica-Bold");
    doc.text("Description", 60, tableTop + 8, { width: 200 });
    doc.text("Qty", 270, tableTop + 8, { width: 50, align: "right" });
    doc.text("Unit Price", 330, tableTop + 8, { width: 80, align: "right" });
    doc.text("Amount", 420, tableTop + 8, { width: 115, align: "right" });

    // Items Rows
    let yPosition = tableTop + 30;
    const lineHeight = 25;

    if (Array.isArray(data.items)) {
      data.items.forEach((item, index) => {
        // Check for page break
        if (yPosition > 700) {
          doc.addPage({ margin: 50 });
          yPosition = 50;
        }

        // Alternate row colors
        if (index % 2 === 0) {
          doc.rect(50, yPosition - 5, 495, lineHeight).fill("#ffffff");
        } else {
          doc.rect(50, yPosition - 5, 495, lineHeight).fill("#f8f9fa");
        }

        doc.fontSize(9).fillColor("#333").font("Helvetica");
        doc.text(item.description, 60, yPosition, { width: 200, lineBreak: false, ellipsis: true });
        doc.text(String(item.quantity), 270, yPosition, { width: 50, align: "right" });
        doc.text(`R${Number(item.price || 0).toFixed(2)}`, 330, yPosition, { width: 80, align: "right" });
        doc.font("Helvetica-Bold").text(`R${Number(item.amount || 0).toFixed(2)}`, 420, yPosition, { width: 115, align: "right" });

        yPosition += lineHeight;
      });
    }

    // Bottom border
    doc.moveTo(50, yPosition).lineTo(545, yPosition).stroke("#dee2e6");
    yPosition += 15;

    // Totals Section
    const totalsX = 370;
    doc.fontSize(10).fillColor("#333").font("Helvetica");

    doc.text("Subtotal:", totalsX, yPosition);
    doc.font("Helvetica-Bold").text(`R${Number(data.subtotal || 0).toFixed(2)}`, totalsX + 90, yPosition, { width: 85, align: "right" });
    yPosition += 20;

    if (data.includeVAT) {
      doc.font("Helvetica").text("VAT (15%):", totalsX, yPosition);
      doc.font("Helvetica-Bold").text(`R${Number(data.vat || 0).toFixed(2)}`, totalsX + 90, yPosition, { width: 85, align: "right" });
      yPosition += 20;
    }

    // Grand Total with highlight
    doc.rect(totalsX - 10, yPosition - 5, 185, 25).fillAndStroke("#e8f5e9", "#4caf50");
    doc.fontSize(12).fillColor("#2c3e50").font("Helvetica-Bold").text("TOTAL:", totalsX, yPosition + 3);
    doc.fontSize(14).fillColor("#1b5e20").text(`R${Number(data.total || 0).toFixed(2)}`, totalsX + 90, yPosition + 2, { width: 85, align: "right" });

    // Footer
    doc.moveDown(4);
    const footerY = doc.page.height - 80;
    doc.fontSize(9).fillColor("#999").font("Helvetica-Oblique");

    if (isInvoice) {
      doc.text("Thank you for your business!", 50, footerY, { align: "center" });
    } else {
      doc.text("This quotation is valid for 30 days from the date of issue.", 50, footerY, { align: "center" });
    }

    doc.fontSize(8).text(`${companyDetails.name || ""} | ${companyDetails.address || ""} | ${companyDetails.phone || ""} | ${companyDetails.email || ""}`, 50, footerY + 15, { align: "center" });

    doc.end();

    return await new Promise((resolve) => {
      stream.on("finish", () => {
        resolve({ success: true, filePath: result.filePath });
      });
      stream.on("error", (err) => {
        resolve({ success: false, message: err.message });
      });
    });
  } catch (error) {
    console.error("PDF generation error:", error);
    return { success: false, message: error.message };
  }
};

ipcMain.handle("generate-invoice-pdf", async (event, { invoice }) => {
  return generatePDF("invoice", invoice, "Save Invoice PDF", `Invoice-${invoice.invoice_number}-${Date.now()}.pdf`);
});

ipcMain.handle("generate-quotation-pdf", async (event, { quotation }) => {
  return generatePDF("quotation", quotation, "Save Quotation PDF", `Quotation-${quotation.quotation_number}-${Date.now()}.pdf`);
});

const generateInvoiceNumber = () => {
  const settings = db.prepare("SELECT * FROM company_settings WHERE id = 1").get();
  const startingNumber = settings?.starting_invoice_number || 1;
  const year = new Date().getFullYear();
  const lastInvoice = db
    .prepare("SELECT invoice_number FROM invoices WHERE invoice_number LIKE ? ORDER BY id DESC LIMIT 1")
    .get(`INV-${year}-%`);

  if (!lastInvoice) {
    return `INV-${year}-${startingNumber.toString().padStart(3, "0")}`;
  }

  const parts = lastInvoice.invoice_number.split("-");
  const lastNumber = Number.parseInt(parts[2], 10) || startingNumber;
  const nextNumber = (lastNumber + 1).toString().padStart(3, "0");
  return `INV-${year}-${nextNumber}`;
};

const generateQuotationNumber = () => {
  const settings = db.prepare("SELECT * FROM company_settings WHERE id = 1").get();
  const startingNumber = settings?.starting_quotation_number || 1;
  const year = new Date().getFullYear();
  const lastQuotation = db
    .prepare("SELECT quotation_number FROM quotations WHERE quotation_number LIKE ? ORDER BY id DESC LIMIT 1")
    .get(`QUO-${year}-%`);

  if (!lastQuotation) {
    return `QUO-${year}-${startingNumber.toString().padStart(3, "0")}`;
  }

  const parts = lastQuotation.quotation_number.split("-");
  const lastNumber = Number.parseInt(parts[2], 10) || startingNumber;
  const nextNumber = (lastNumber + 1).toString().padStart(3, "0");
  return `QUO-${year}-${nextNumber}`;
};

// Company settings handlers
ipcMain.handle("get-company-settings", () => {
  const settings = db.prepare("SELECT * FROM company_settings WHERE id = 1").get();
  return settings || null;
});

ipcMain.handle("save-company-settings", (event, settings) => {
  const existing = db.prepare("SELECT * FROM company_settings WHERE id = 1").get();
  if (existing) {
    db
      .prepare(`
	  UPDATE company_settings
	  SET name = ?, address = ?, phone = ?, email = ?, taxNumber = ?, letterhead_path = ?, starting_invoice_number = ?, starting_quotation_number = ?
	  WHERE id = 1
	`)
      .run(settings.name, settings.address, settings.phone, settings.email, settings.taxNumber || "", settings.letterhead_path || null, settings.starting_invoice_number || 1, settings.starting_quotation_number || 1);
  } else {
    db
      .prepare(`
	  INSERT INTO company_settings (id, name, address, phone, email, taxNumber, letterhead_path, starting_invoice_number, starting_quotation_number)
	  VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
	`)
      .run(settings.name, settings.address, settings.phone, settings.email, settings.taxNumber || "", settings.letterhead_path || null, settings.starting_invoice_number || 1, settings.starting_quotation_number || 1);
  }
  return { success: true };
});

ipcMain.handle("select-letterhead", async () => {
  const result = await dialog.showOpenDialog({
    title: "Select Company Letterhead",
    filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg"] }],
    properties: ["openFile"]
  });

  if (result.canceled) return { success: false };

  return { success: true, filePath: result.filePaths[0] };
});

// Convert quotation to invoice handler
ipcMain.handle("convert-quotation-to-invoice", (event, quotationId) => {
  const quotation = db
    .prepare(
      `SELECT q.*, c.name AS client_name, c.email AS client_email, c.phone AS client_phone
	 FROM quotations q
	 LEFT JOIN clients c ON q.client_id = c.id
	 WHERE q.id = ?`
    )
    .get(quotationId);

  if (!quotation) {
    return { success: false, message: "Quotation not found" };
  }

  const items = db.prepare("SELECT * FROM quotation_items WHERE quotation_id = ?").all(quotationId);
  const invoiceNumber = generateInvoiceNumber();

  const info = db
    .prepare(
      `INSERT INTO invoices (invoice_number, client_id, purchase_order, includeVAT, subtotal, vat, total, status)
	   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(invoiceNumber, quotation.client_id, `From ${quotation.quotation_number}`, quotation.includeVAT ? 1 : 0, quotation.subtotal, quotation.vat, quotation.total, "draft");

  const invoiceId = info.lastInsertRowid;
  const insertItem = db.prepare(`INSERT INTO invoice_items (invoice_id, description, quantity, price, amount) VALUES (?, ?, ?, ?, ?)`);

  if (Array.isArray(items)) {
    items.forEach((item) => {
      insertItem.run(invoiceId, item.description, item.quantity, item.price, item.amount);
    });
  }

  // Update quotation status to accepted
  db.prepare("UPDATE quotations SET status = ? WHERE id = ?").run("accepted", quotationId);

  return { success: true, invoiceId, invoiceNumber };
});

// -------------------- ELECTRON WINDOW -------------------- //
const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: process.env.MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY
    }
  });

  mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        "Content-Security-Policy": [
          "default-src 'self'; " +
            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://kit.fontawesome.com; " +
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://ka-f.fontawesome.com; " +
            "font-src 'self' data: https://ka-f.fontawesome.com; " +
            "img-src 'self' data:; " +
            "connect-src 'self' https://ka-f.fontawesome.com;"
        ]
      }
    });
  });

  mainWindow.loadURL(process.env.MAIN_WINDOW_WEBPACK_ENTRY);
  // Optionally open devtools in development
  if (process.env.NODE_ENV !== "production") {
    mainWindow.webContents.openDevTools();
  }
};

// -------------------- APP EVENTS -------------------- //
app.whenReady().then(async () => {
  await initDatabase();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
