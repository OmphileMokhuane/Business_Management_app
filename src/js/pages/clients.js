import "../../css/clients.css"

class Clients {
  constructor() {
    this.clients = []
    this.filteredClients = []
    this.searchTerm = ""
    this.init()
  }

  async init() {
    await this.loadData()
    this.setupEventListeners()
  }

  async loadData() {
    try {
      this.clients = await window.api.getClients() // DB
      this.filteredClients = [...this.clients]
      this.renderTable()
    } catch (err) {
      console.error("Error loading clients data:", err)
      this.clients = []
      this.filteredClients = []
      this.renderTable()
    }
  }

  setupEventListeners() {
    // Event listeners are attached after rendering
  }

  filterClients() {
    const searchTerm = this.searchTerm.toLowerCase()
    this.filteredClients = this.clients.filter((client) => {
      return (
        (client.name || "").toLowerCase().includes(searchTerm) ||
        (client.email || "").toLowerCase().includes(searchTerm) ||
        (client.phone || "").toLowerCase().includes(searchTerm) ||
        (client.company_name || "").toLowerCase().includes(searchTerm)
      )
    })
    this.renderTable()
  }

  renderTable() {
    const container = document.getElementById("content-body")
    if (!container) return

    container.innerHTML = `
            <div class="clients-page">
                <div class="clients-header">
                    <div class="header-left">
                        <h2>Clients</h2>
                        <span class="client-count">${this.clients.length} Total Clients</span>
                    </div>
                    <button id="add-client-btn" class="btn btn-primary">
                        <i class="fa-solid fa-user-plus"></i> Add Client
                    </button>
                </div>
                <div class="clients-controls">
                    <div class="search-box">
                        <i class="fa-solid fa-search"></i>
                        <input type="text" id="search-clients" placeholder="Search by name, email, phone, or company..." value="${this.searchTerm}">
                    </div>
                </div>
                ${
                  this.filteredClients.length === 0
                    ? `
                    <div class="no-clients">
                        <i class="fa-solid fa-users"></i>
                        <h3>No Clients Found</h3>
                        <p>${this.clients.length === 0 ? "Start by adding your first client" : "Try adjusting your search"}</p>
                    </div>
                `
                    : `
                    <div class="clients-grid">
                        ${this.filteredClients
                          .map(
                            (client) => `
                            <div class="client-card">
                                <div class="client-card-header">
                                    <h3>${client.name || "Unnamed Client"}</h3>
                                    ${client.company_name ? `<span class="company-badge">${client.company_name}</span>` : ""}
                                </div>
                                <div class="client-card-body">
                                    <div class="info-item"><i class="fa-solid fa-envelope"></i> ${client.email || "No email"}</div>
                                    <div class="info-item"><i class="fa-solid fa-phone"></i> ${client.phone || "No phone"}</div>
                                    ${client.company_address ? `<div class="info-item"><i class="fa-solid fa-location-dot"></i> ${client.company_address}</div>` : ""}
                                </div>
                                <div class="client-card-footer">
                                    <button class="btn btn-secondary edit-btn" data-id="${client.id}">
                                        <i class="fa-solid fa-edit"></i> Edit
                                    </button>
                                    <button class="btn btn-danger delete-btn" data-id="${client.id}">
                                        <i class="fa-solid fa-trash"></i> Delete
                                    </button>
                                </div>
                            </div>
                        `,
                          )
                          .join("")}
                    </div>
                `
                }
            </div>
        `

    this.setupTableListeners()
  }

  setupTableListeners() {
    const addBtn = document.getElementById("add-client-btn")
    if (addBtn) addBtn.addEventListener("click", () => this.openForm())

    const searchInput = document.getElementById("search-clients")
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        this.searchTerm = e.target.value
        this.filterClients()
      })
    }

    document.querySelectorAll(".edit-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const id = Number.parseInt(e.currentTarget.dataset.id)
        this.openForm(id)
      })
    })

    document.querySelectorAll(".delete-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const id = Number.parseInt(e.currentTarget.dataset.id)
        this.deleteClient(id)
      })
    })
  }

  async openForm(id = null) {
    const client = id !== null ? this.clients.find((c) => c.id === id) : {}
    const isEdit = id !== null

    const modalOverlay = document.createElement("div")
    modalOverlay.className = "modal-overlay"
    modalOverlay.innerHTML = `
            <div class="modal-content client-modal" style="max-width: 700px;">
                <div class="modal-header">
                    <h2><i class="fa-solid fa-${isEdit ? "user-edit" : "user-plus"}"></i> ${isEdit ? "Edit Client" : "Add Client"}</h2>
                    <button class="modal-close" id="close-modal">&times;</button>
                </div>
                <form id="client-form" class="client-form">
                    <div class="form-section">
                        <h4 style="margin-bottom: 15px; color: #333;"><i class="fa-solid fa-user"></i> Personal Information</h4>
                        <div class="form-group">
                            <label>Name *</label>
                            <input type="text" name="name" value="${client.name || ""}" required>
                        </div>
                        <div class="form-group">
                            <label>Email</label>
                            <input type="email" name="email" value="${client.email || ""}">
                        </div>
                        <div class="form-group">
                            <label>Phone</label>
                            <input type="text" name="phone" value="${client.phone || ""}">
                        </div>
                    </div>
                    
                    <div class="form-section" style="margin-top: 20px;">
                        <h4 style="margin-bottom: 15px; color: #333;"><i class="fa-solid fa-building"></i> Company Information</h4>
                        <div class="form-group">
                            <label>Company Name</label>
                            <input type="text" name="company_name" value="${client.company_name || ""}">
                        </div>
                        <div class="form-group">
                            <label>Company Address</label>
                            <textarea name="company_address" rows="3">${client.company_address || ""}</textarea>
                        </div>
                        <div class="form-group">
                            <label>Company Tax Number</label>
                            <input type="text" name="company_tax_number" value="${client.company_tax_number || ""}">
                        </div>
                    </div>
                    
                    <div class="form-section" style="margin-top: 20px;">
                        <h4 style="margin-bottom: 15px; color: #333;"><i class="fa-solid fa-note-sticky"></i> Additional Notes</h4>
                        <div class="form-group">
                            <label>Notes</label>
                            <textarea name="notes" rows="4" placeholder="Any additional information about this client...">${client.notes || ""}</textarea>
                        </div>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" id="cancel-btn">Cancel</button>
                        <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Add Client"}</button>
                    </div>
                </form>
            </div>
        `
    document.body.appendChild(modalOverlay)

    const closeModal = () => modalOverlay.remove()
    document.getElementById("close-modal").addEventListener("click", closeModal)
    document.getElementById("cancel-btn").addEventListener("click", closeModal)
    modalOverlay.addEventListener("click", (e) => e.target === modalOverlay && closeModal())

    const form = document.getElementById("client-form")
    form.addEventListener("submit", async (e) => {
      e.preventDefault()
      const formData = new FormData(form)
      const newClient = {
        name: formData.get("name").trim(),
        email: formData.get("email").trim(),
        phone: formData.get("phone").trim(),
        company_name: formData.get("company_name").trim(),
        company_address: formData.get("company_address").trim(),
        company_tax_number: formData.get("company_tax_number").trim(),
        notes: formData.get("notes").trim(),
      }

      try {
        if (isEdit) {
          newClient.id = id
          await window.api.updateClient(newClient)
          this.clients = this.clients.map((c) => (c.id === id ? newClient : c))
        } else {
          const createdClient = await window.api.addClient(newClient)
          this.clients.push(createdClient)
        }
        this.filteredClients = [...this.clients]
        this.filterClients()
        closeModal()
        this.showNotification(isEdit ? "Client updated!" : "Client added!", "success")
      } catch (err) {
        console.error(err)
        this.showNotification("Failed to save client", "error")
      }
    })
  }

  async deleteClient(id) {
    if (!confirm("Are you sure you want to delete this client?")) return
    try {
      await window.api.deleteClient(id)
      this.clients = this.clients.filter((c) => c.id !== id)
      this.filteredClients = [...this.clients]
      this.renderTable()
      this.showNotification("Client deleted!", "success")
    } catch (err) {
      console.error(err)
      this.showNotification("Failed to delete client", "error")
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

export default Clients
