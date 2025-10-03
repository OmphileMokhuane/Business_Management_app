import "../../css/invoices.css"

class Invoices {
  constructor() {
    this.invoices = []
    this.clients = []
    this.filteredInvoices = []
    this.searchTerm = ""
    this.init()
  }

  async init() {
    await this.loadClients()
    await this.loadData()
    this.renderTable()
  }

  async loadData() {
    try {
      this.invoices = await window.api.getInvoices()
      this.filteredInvoices = [...this.invoices]
    } catch (err) {
      console.error("Error loading invoices:", err)
      this.invoices = []
      this.filteredInvoices = []
    }
  }

  async loadClients() {
    try {
      this.clients = await window.api.getClients()
    } catch (err) {
      console.error("Error loading clients:", err)
      this.clients = []
    }
  }

  filterInvoices() {
    const searchTerm = this.searchTerm.toLowerCase()
    this.filteredInvoices = this.invoices.filter((inv) => {
      return (
        (inv.client_name || "").toLowerCase().includes(searchTerm) ||
        (inv.purchase_order || "").toLowerCase().includes(searchTerm) ||
        (inv.total || "").toString().toLowerCase().includes(searchTerm)
      )
    })
    this.renderTable()
  }

  renderTable() {
    const container = document.getElementById("content-body")
    if (!container) return

    container.innerHTML = `
            <div class="invoices-page">
                <div class="invoices-header">
                    <div class="header-left">
                        <h2>Invoices</h2>
                        <span class="invoice-count">${this.invoices.length} Total Invoices</span>
                    </div>
                    <button id="add-invoice-btn" class="btn btn-primary">
                        <i class="fa-solid fa-file-circle-plus"></i> Add Invoice
                    </button>
                </div>

                <div class="invoices-controls">
                    <div class="search-box">
                        <i class="fa-solid fa-search"></i>
                        <input type="text" id="search-invoices" placeholder="Search by client, PO, or total..." value="${this.searchTerm}">
                    </div>
                </div>

                ${
                  this.filteredInvoices.length === 0
                    ? `
                    <div class="no-invoices">
                        <i class="fa-solid fa-file-invoice-dollar"></i>
                        <h3>No Invoices Found</h3>
                        <p>${this.invoices.length === 0 ? "Start by adding your first invoice" : "Try adjusting your search"}</p>
                    </div>
                `
                    : `
                    <div class="invoices-table-container">
                        <table class="invoices-table">
                            <thead>
                                <tr>
                                    <th>Invoice #</th>
                                    <th>Client</th>
                                    <th>PO Number</th>
                                    <th>Items</th>
                                    <th>Subtotal</th>
                                    <th>VAT (15%)</th>
                                    <th>Total</th>
                                    <th>Date</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${this.filteredInvoices
                                  .map(
                                    (inv) => `
                                    <tr>
                                        <td>#${inv.invoice_number || inv.id}</td>
                                        <td>${inv.client_name || "Unnamed Client"}</td>
                                        <td>${inv.purchase_order || "N/A"}</td>
                                        <td>${inv.items?.length || 0} Items</td>
                                        <td>R${inv.subtotal?.toFixed(2) || "0.00"}</td>
                                        <td>R${inv.vat?.toFixed(2) || "0.00"}</td>
                                        <td><strong>R${inv.total?.toFixed(2) || "0.00"}</strong></td>
                                        <td>${new Date(inv.created_at).toLocaleDateString()}</td>
                                        <td>
                                            <button class="btn btn-sm btn-secondary view-btn" data-id="${inv.id}"><i class="fa-solid fa-eye"></i></button>
                                            <button class="btn btn-sm btn-secondary edit-btn" data-id="${inv.id}"><i class="fa-solid fa-edit"></i></button>
                                            <button class="btn btn-sm btn-danger delete-btn" data-id="${inv.id}"><i class="fa-solid fa-trash"></i></button>
                                        </td>
                                    </tr>
                                `,
                                  )
                                  .join("")}
                            </tbody>
                        </table>
                    </div>
                `
                }
            </div>
        `

    this.setupTableListeners()
  }

  setupTableListeners() {
    document.getElementById("add-invoice-btn")?.addEventListener("click", () => this.openForm())
    document.getElementById("search-invoices")?.addEventListener("input", (e) => {
      this.searchTerm = e.target.value
      this.filterInvoices()
    })

    document.querySelectorAll(".view-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => this.viewInvoice(Number.parseInt(e.currentTarget.dataset.id)))
    })

    document.querySelectorAll(".edit-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => this.openForm(Number.parseInt(e.currentTarget.dataset.id)))
    })

    document.querySelectorAll(".delete-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => this.deleteInvoice(Number.parseInt(e.currentTarget.dataset.id)))
    })
  }

  viewInvoice(id) {
    const invoice = this.invoices.find((inv) => inv.id === id)
    if (!invoice) return

    const modalOverlay = document.createElement("div")
    modalOverlay.className = "modal-overlay"
    modalOverlay.innerHTML = `
            <div class="modal-content invoice-view-modal">
                <div class="modal-header">
                    <h2>Invoice #${invoice.invoice_number || invoice.id}</h2>
                    <button class="modal-close" id="close-modal">&times;</button>
                </div>
                <div class="invoice-view">
                    <div class="invoice-info">
                        <div class="info-row">
                            <label>Client:</label>
                            <span>${invoice.client_name}</span>
                        </div>
                        <div class="info-row">
                            <label>PO Number:</label>
                            <span>${invoice.purchase_order || "N/A"}</span>
                        </div>
                        <div class="info-row">
                            <label>Date:</label>
                            <span>${new Date(invoice.created_at).toLocaleDateString()}</span>
                        </div>
                    </div>
                    <div class="invoice-items">
                        <h3>Items</h3>
                        <table>
                            <thead>
                                <tr>
                                    <th>Description</th>
                                    <th>Quantity</th>
                                    <th>Price</th>
                                    <th>Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${invoice.items
                                  .map(
                                    (item) => `
                                    <tr>
                                        <td>${item.description}</td>
                                        <td>${item.quantity}</td>
                                        <td>R${item.price.toFixed(2)}</td>
                                        <td>R${item.amount.toFixed(2)}</td>
                                    </tr>
                                `,
                                  )
                                  .join("")}
                            </tbody>
                        </table>
                    </div>
                    <div class="invoice-totals">
                        <div class="total-row">
                            <label>Subtotal:</label>
                            <span>R${invoice.subtotal.toFixed(2)}</span>
                        </div>
                        ${
                          invoice.includeVAT
                            ? `
                            <div class="total-row">
                                <label>VAT (15%):</label>
                                <span>R${invoice.vat.toFixed(2)}</span>
                            </div>
                        `
                            : ""
                        }
                        <div class="total-row grand-total">
                            <label>Total:</label>
                            <span>R${invoice.total.toFixed(2)}</span>
                        </div>
                    </div>
                </div>
                <div class="modal-actions">
                    <button class="btn btn-primary" id="generate-pdf-btn">
                        <i class="fa-solid fa-file-pdf"></i> Generate PDF
                    </button>
                </div>
            </div>
        `
    document.body.appendChild(modalOverlay)

    const closeModal = () => modalOverlay.remove()
    document.getElementById("close-modal").addEventListener("click", closeModal)
    modalOverlay.addEventListener("click", (e) => e.target === modalOverlay && closeModal())

    document.getElementById("generate-pdf-btn").addEventListener("click", async () => {
      try {
        const result = await window.api.generateInvoicePDF(invoice)
        if (result.success) {
          this.showNotification("PDF generated successfully!", "success")
          closeModal()
        } else {
          this.showNotification("Failed to generate PDF: " + (result.message || "Unknown error"), "error")
        }
      } catch (err) {
        console.error("Error generating PDF:", err)
        this.showNotification("Error generating PDF", "error")
      }
    })
  }

  async openForm(id = null) {
    const invoice = id !== null ? this.invoices.find((inv) => inv.id === id) : { items: [], includeVAT: true }
    const isEdit = id !== null

    const modalOverlay = document.createElement("div")
    modalOverlay.className = "modal-overlay"
    modalOverlay.innerHTML = `
            <div class="modal-content invoice-modal">
                <div class="modal-header">
                    <h2>${isEdit ? "Edit" : "Add"} Invoice</h2>
                    <button class="modal-close" id="close-modal">&times;</button>
                </div>
                <form id="invoice-form">
                    <div class="form-row">
                        <div class="form-group">
                            <label>Client *</label>
                            <select name="client_id" required>
                                <option value="">Select Client</option>
                                ${this.clients
                                  .map(
                                    (c) => `
                                    <option value="${c.id}" ${invoice.client_id === c.id ? "selected" : ""}>${c.name}</option>
                                `,
                                  )
                                  .join("")}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Purchase Order Number</label>
                            <input type="text" name="purchase_order" value="${invoice.purchase_order || ""}">
                        </div>
                    </div>
                    <div class="form-group">
                        <label>
                            <input type="checkbox" name="includeVAT" ${invoice.includeVAT ? "checked" : ""}>
                            Include VAT (15%)
                        </label>
                    </div>
                    <div class="items-section">
                        <div class="items-header">
                            <h3>Items</h3>
                            <button type="button" class="btn btn-sm btn-secondary" id="add-item-btn">
                                <i class="fa-solid fa-plus"></i> Add Item
                            </button>
                        </div>
                        <div id="items-container">
                            ${invoice.items.map((item, idx) => this.renderItemRow(item, idx)).join("")}
                        </div>
                    </div>
                    <div class="totals-section">
                        <div class="total-row">
                            <label>Subtotal:</label>
                            <span id="subtotal-display">R0.00</span>
                        </div>
                        <div class="total-row">
                            <label>VAT (15%):</label>
                            <span id="vat-display">R0.00</span>
                        </div>
                        <div class="total-row grand-total">
                            <label>Total:</label>
                            <span id="total-display">R0.00</span>
                        </div>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" id="cancel-btn">Cancel</button>
                        <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Create Invoice"}</button>
                    </div>
                </form>
            </div>
        `
    document.body.appendChild(modalOverlay)

    const closeModal = () => modalOverlay.remove()
    document.getElementById("close-modal").addEventListener("click", closeModal)
    document.getElementById("cancel-btn").addEventListener("click", closeModal)
    modalOverlay.addEventListener("click", (e) => e.target === modalOverlay && closeModal())

    this.setupFormListeners(invoice, isEdit, closeModal)
  }

  renderItemRow(item = {}, index = 0) {
    return `
            <div class="item-row" data-index="${index}">
                <input type="text" name="item_description_${index}" placeholder="Description" value="${item.description || ""}" required>
                <input type="number" name="item_quantity_${index}" placeholder="Qty" value="${item.quantity || 1}" min="0.01" step="0.01" required>
                <input type="number" name="item_price_${index}" placeholder="Price" value="${item.price || 0}" min="0" step="0.01" required>
                <span class="item-amount">R0.00</span>
                <button type="button" class="btn btn-sm btn-danger remove-item-btn"><i class="fa-solid fa-trash"></i></button>
            </div>
        `
  }

  setupFormListeners(invoice, isEdit, closeModal) {
    const form = document.getElementById("invoice-form")
    const itemsContainer = document.getElementById("items-container")
    const addItemBtn = document.getElementById("add-item-btn")
    let itemIndex = invoice.items?.length || 0

    const calculateTotals = () => {
      const includeVAT = form.querySelector('[name="includeVAT"]').checked
      let subtotal = 0

      document.querySelectorAll(".item-row").forEach((row) => {
        const qty = Number.parseFloat(row.querySelector('[name^="item_quantity"]').value) || 0
        const price = Number.parseFloat(row.querySelector('[name^="item_price"]').value) || 0
        const amount = qty * price
        row.querySelector(".item-amount").textContent = `R${amount.toFixed(2)}`
        subtotal += amount
      })

      const vat = includeVAT ? subtotal * 0.15 : 0
      const total = subtotal + vat

      document.getElementById("subtotal-display").textContent = `R${subtotal.toFixed(2)}`
      document.getElementById("vat-display").textContent = `R${vat.toFixed(2)}`
      document.getElementById("total-display").textContent = `R${total.toFixed(2)}`
    }

    addItemBtn.addEventListener("click", () => {
      itemsContainer.insertAdjacentHTML("beforeend", this.renderItemRow({}, itemIndex++))
      calculateTotals()
    })

    itemsContainer.addEventListener("click", (e) => {
      if (e.target.closest(".remove-item-btn")) {
        e.target.closest(".item-row").remove()
        calculateTotals()
      }
    })

    itemsContainer.addEventListener("input", calculateTotals)
    form.querySelector('[name="includeVAT"]').addEventListener("change", calculateTotals)

    if (invoice.items?.length === 0) {
      addItemBtn.click()
    } else {
      calculateTotals()
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault()
      const formData = new FormData(form)

      const items = []
      document.querySelectorAll(".item-row").forEach((row) => {
        const idx = row.dataset.index
        const description = formData.get(`item_description_${idx}`)
        const quantity = Number.parseFloat(formData.get(`item_quantity_${idx}`))
        const price = Number.parseFloat(formData.get(`item_price_${idx}`))
        if (description && quantity && price) {
          items.push({ description, quantity, price, amount: quantity * price })
        }
      })

      if (items.length === 0) {
        alert("Please add at least one item")
        return
      }

      const includeVAT = formData.get("includeVAT") === "on"
      const subtotal = items.reduce((sum, item) => sum + item.amount, 0)
      const vat = includeVAT ? subtotal * 0.15 : 0
      const total = subtotal + vat

      const newInvoice = {
        client_id: Number.parseInt(formData.get("client_id")),
        purchase_order: formData.get("purchase_order").trim(),
        includeVAT,
        items,
        subtotal,
        vat,
        total,
      }

      try {
        if (isEdit) {
          newInvoice.id = invoice.id
          await window.api.updateInvoice(newInvoice)
        } else {
          await window.api.addInvoice(newInvoice)
        }
        await this.loadData()
        this.filterInvoices()
        closeModal()
        this.showNotification(isEdit ? "Invoice updated!" : "Invoice created!", "success")
      } catch (err) {
        console.error(err)
        this.showNotification("Failed to save invoice", "error")
      }
    })
  }

  async deleteInvoice(id) {
    if (!confirm("Are you sure you want to delete this invoice?")) return
    try {
      await window.api.deleteInvoice(id)
      await this.loadData()
      this.filterInvoices()
      this.showNotification("Invoice deleted!", "success")
    } catch (err) {
      console.error(err)
      this.showNotification("Failed to delete invoice", "error")
    }
  }

  showNotification(message, type = "info") {
    const notification = document.createElement("div")
    notification.className = `notification notification-${type}`
    notification.innerHTML = `<span>${message}</span>`
    document.body.appendChild(notification)
    setTimeout(() => notification.classList.add("show"), 10)
    setTimeout(() => {
      notification.classList.remove("show")
      setTimeout(() => notification.remove(), 300)
    }, 3000)
  }
}

export default Invoices