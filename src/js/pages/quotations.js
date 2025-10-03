import "../../css/quotations.css"

class Quotations {
  constructor() {
    this.quotations = []
    this.clients = []
    this.filteredQuotations = []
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
      this.quotations = await window.api.getQuotations()
      this.filteredQuotations = [...this.quotations]
    } catch (err) {
      console.error("Error loading quotations:", err)
      this.quotations = []
      this.filteredQuotations = []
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

  filterQuotations() {
    const searchTerm = this.searchTerm.toLowerCase()
    this.filteredQuotations = this.quotations.filter((q) => {
      return (
        (q.client?.name || "").toLowerCase().includes(searchTerm) ||
        (q.items?.map((i) => i.description).join(" ") || "").toLowerCase().includes(searchTerm) ||
        (q.total || "").toString().toLowerCase().includes(searchTerm)
      )
    })
    this.renderTable()
  }

  renderTable() {
    const container = document.getElementById("content-body")
    if (!container) return

    container.innerHTML = `
            <div class="quotations-page">
                <div class="quotations-header">
                    <div class="header-left">
                        <h2>Quotations</h2>
                        <span class="quotation-count">${this.quotations.length} Total Quotations</span>
                    </div>
                    <button id="add-quotation-btn" class="btn btn-primary">
                        <i class="fa-solid fa-file-circle-plus"></i> Add Quotation
                    </button>
                </div>

                <div class="quotations-controls">
                    <div class="search-box">
                        <i class="fa-solid fa-search"></i>
                        <input type="text" id="search-quotations" placeholder="Search by client, items, or total..." value="${this.searchTerm}">
                    </div>
                </div>

                ${
                  this.filteredQuotations.length === 0
                    ? `
                    <div class="no-quotations">
                        <i class="fa-solid fa-file-invoice"></i>
                        <h3>No Quotations Found</h3>
                        <p>${this.quotations.length === 0 ? "Start by adding your first quotation" : "Try adjusting your search"}</p>
                    </div>
                `
                    : `
                    <div class="quotations-table-container">
                        <table class="quotations-table">
                            <thead>
                                <tr>
                                    <th>Quotation #</th>
                                    <th>Client</th>
                                    <th>Items</th>
                                    <th>Subtotal</th>
                                    <th>VAT (15%)</th>
                                    <th>Total</th>
                                    <th>VAT Included</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${this.filteredQuotations
                                  .map(
                                    (q) => `
                                    <tr>
                                        <td>#${q.quotation_number || q.id}</td>
                                        <td>${q.client?.name || "Unnamed Client"}</td>
                                        <td>${q.items.length} Items</td>
                                        <td>R${q.subtotal?.toFixed(2) || "0.00"}</td>
                                        <td>R${q.vat?.toFixed(2) || "0.00"}</td>
                                        <td>R${q.total?.toFixed(2) || "0.00"}</td>
                                        <td>${q.includeVAT ? "Yes" : "No"}</td>
                                        <td>
                                            <button class="btn btn-secondary edit-btn" data-id="${q.id}"><i class="fa-solid fa-edit"></i></button>
                                            <button class="btn btn-danger delete-btn" data-id="${q.id}"><i class="fa-solid fa-trash"></i></button>
                                            <button class="btn btn-info view-btn" data-id="${q.id}"><i class="fa-solid fa-eye"></i> View</button>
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
    document.getElementById("add-quotation-btn")?.addEventListener("click", () => this.openForm())
    document.getElementById("search-quotations")?.addEventListener("input", (e) => {
      this.searchTerm = e.target.value
      this.filterQuotations()
    })

    document.querySelectorAll(".edit-btn").forEach((btn) =>{
      btn.addEventListener("click", (e) => this.openForm(Number.parseInt(e.currentTarget.dataset.id)))
    })

    document.querySelectorAll(".delete-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => this.deleteQuotation(Number.parseInt(e.currentTarget.dataset.id)))
    })

    document.querySelectorAll(".view-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => this.viewQuotation(Number.parseInt(e.currentTarget.dataset.id)))
    })
  }

  viewQuotation(id) {
    const quotation = this.quotations.find((q) => q.id === id)
    if (!quotation) return

    const modalOverlay = document.createElement("div")
    modalOverlay.className = "modal-overlay"
    modalOverlay.innerHTML = `
            <div class="modal-content quotation-view-modal">
                <div class="modal-header">
                    <h2>Quotation #${quotation.quotation_number || quotation.id}</h2>
                    <button class="modal-close" id="close-modal">&times;</button>
                </div>
                <div class="quotation-view">
                    <div class="quotation-info">
                        <div class="info-row">
                            <label>Client:</label>
                            <span>${quotation.client?.name || "Unnamed Client"}</span>
                        </div>
                        <div class="info-row">
                            <label>Date:</label>
                            <span>${new Date(quotation.created_at).toLocaleDateString()}</span>
                        </div>
                    </div>
                    <div class="quotation-items">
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
                                ${quotation.items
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
                    <div class="quotation-totals">
                        <div class="total-row">
                            <label>Subtotal:</label>
                            <span>R${quotation.subtotal.toFixed(2)}</span>
                        </div>
                        ${
                          quotation.includeVAT
                            ? `
                            <div class="total-row">
                                <label>VAT (15%):</label>
                                <span>R${quotation.vat.toFixed(2)}</span>
                            </div>
                        `
                            : ""
                        }
                        <div class="total-row grand-total">
                            <label>Total:</label>
                            <span>R${quotation.total.toFixed(2)}</span>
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
        const result = await window.api.generateQuotationPDF(quotation)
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
    const quotation = id !== null ? this.quotations.find((q) => q.id === id) : { items: [], includeVAT: true }
    const isEdit = id !== null

    const modalOverlay = document.createElement("div")
    modalOverlay.className = "modal-overlay"
    modalOverlay.innerHTML = `
            <div class="modal-content quotation-modal">
                <div class="modal-header">
                    <h2>${isEdit ? "Edit" : "Create"} Quotation</h2>
                    <button class="modal-close" id="close-modal">&times;</button>
                </div>
                <form id="quotation-form">
                    <div class="form-row">
                        <div class="form-group">
                            <label>Client *</label>
                            <select name="client_id" required>
                                <option value="">Select Client</option>
                                ${this.clients
                                  .map(
                                    (c) => `
                                    <option value="${c.id}" ${quotation.client?.id === c.id ? "selected" : ""}>${c.name}</option>
                                `,
                                  )
                                  .join("")}
                            </select>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>
                            <input type="checkbox" name="includeVAT" ${quotation.includeVAT ? "checked" : ""}>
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
                            ${quotation.items.map((item, idx) => this.renderItemRow(item, idx)).join("")}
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
                        <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Create Quotation"}</button>
                    </div>
                </form>
            </div>
        `
    document.body.appendChild(modalOverlay)

    const closeModal = () => modalOverlay.remove()
    document.getElementById("close-modal").addEventListener("click", closeModal)
    document.getElementById("cancel-btn").addEventListener("click", closeModal)
    modalOverlay.addEventListener("click", (e) => e.target === modalOverlay && closeModal())

    this.setupFormListeners(quotation, isEdit, closeModal)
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

  setupFormListeners(quotation, isEdit, closeModal) {
    const form = document.getElementById("quotation-form")
    const itemsContainer = document.getElementById("items-container")
    const addItemBtn = document.getElementById("add-item-btn")
    let itemIndex = quotation.items?.length || 0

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

    if (quotation.items?.length === 0) {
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

      const newQuotation = {
        client_id: Number.parseInt(formData.get("client_id")),
        includeVAT,
        items,
        subtotal,
        vat,
        total,
      }

      try {
        if (isEdit) {
          newQuotation.id = quotation.id
          await window.api.updateQuotation(newQuotation)
        } else {
          await window.api.addQuotation(newQuotation)
        }
        await this.loadData()
        this.filterQuotations()
        closeModal()
        this.showNotification(isEdit ? "Quotation updated!" : "Quotation created!", "success")
      } catch (err) {
        console.error(err)
        this.showNotification("Failed to save quotation", "error")
      }
    })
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

  async deleteQuotation(id) {
    if (!confirm("Are you sure you want to delete this quotation?")) return
    try {
      await window.api.deleteQuotation(id)
      this.quotations = this.quotations.filter((q) => q.id !== id)
      this.filteredQuotations = [...this.quotations]
      this.renderTable()
      this.showNotification("Quotation deleted!", "success")
    } catch (err) {
      console.error(err)
      this.showNotification("Failed to delete quotation", "error")
    }
  }
}

export default Quotations