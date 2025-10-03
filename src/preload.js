const { contextBridge, ipcRenderer } = require("electron")

contextBridge.exposeInMainWorld("api", {
  // --- Legacy JSON file methods (optional) ---
  readDataFile: async (fileName) => ipcRenderer.invoke("read-data-file", fileName),
  writeDataFile: async (fileName, data) => ipcRenderer.invoke("write-data-file", fileName, data),
  deleteDataFile: async (fileName) => ipcRenderer.invoke("delete-data-file", fileName),
  
  // --- Database methods ---
  // Clients
  getClients: async () => ipcRenderer.invoke("get-clients"),
  addClient: async (client) => ipcRenderer.invoke("add-client", client),
  updateClient: async (client) => ipcRenderer.invoke("update-client", client),
  deleteClient: async (id) => ipcRenderer.invoke("delete-client", id),
  
  // Quotations
  getQuotations: async () => ipcRenderer.invoke("get-quotations"),
  addQuotation: async (quotation) => ipcRenderer.invoke("add-quotation", quotation),
  updateQuotation: async (quotation) => ipcRenderer.invoke("update-quotation", quotation),
  deleteQuotation: async (id) => ipcRenderer.invoke("delete-quotation", id),
  
  // Invoices
  getInvoices: async () => ipcRenderer.invoke("get-invoices"),
  addInvoice: async (invoice) => ipcRenderer.invoke("add-invoice", invoice),
  updateInvoice: async (invoice) => ipcRenderer.invoke("update-invoice", invoice),
  deleteInvoice: async (id) => ipcRenderer.invoke("delete-invoice", id),
  
  // Pumps
  getPumps: async () => ipcRenderer.invoke("get-pumps"),
  addPump: async (pump) => ipcRenderer.invoke("add-pump", pump),
  updatePump: async (pump) => ipcRenderer.invoke("update-pump", pump),
  deletePump: async (id) => ipcRenderer.invoke("delete-pump", id),
  
  // PDF generation methods (updated - no companyDetails parameter needed)
  generateInvoicePDF: async (invoice) =>
    ipcRenderer.invoke("generate-invoice-pdf", { invoice }),
  generateQuotationPDF: async (quotation) =>
    ipcRenderer.invoke("generate-quotation-pdf", { quotation }),
  
  getCompanySettings: async () => ipcRenderer.invoke("get-company-settings"),
  saveCompanySettings: async (settings) => ipcRenderer.invoke("save-company-settings", settings),
  selectLetterhead: async () => ipcRenderer.invoke("select-letterhead"),
  convertQuotationToInvoice: async (quotationId) => ipcRenderer.invoke("convert-quotation-to-invoice", quotationId),
})