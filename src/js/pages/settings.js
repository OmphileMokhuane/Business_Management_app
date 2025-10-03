import "../../css/settings.css"

class Settings {
  constructor() {
    this.settings = {
      name: "",
      address: "",
      phone: "",
      email: "",
      taxNumber: "",
      letterhead_path: "",
      starting_invoice_number: 1,
      starting_quotation_number: 1,
    }
    this.init()
  }

  async init() {
    await this.loadSettings()
    this.render()
  }

  async loadSettings() {
    try {
      const dbSettings = await window.api.getCompanySettings()
      if (dbSettings) {
        this.settings = { ...this.settings, ...dbSettings }
      }
    } catch (err) {
      console.error("Error loading settings:", err)
    }
  }

  async saveSettings() {
    try {
      await window.api.saveCompanySettings(this.settings)
      this.showNotification("Settings saved successfully!", "success")
    } catch (err) {
      console.error("Error saving settings:", err)
      this.showNotification("Failed to save settings", "error")
    }
  }

  render() {
    const container = document.getElementById("content-body")
    if (!container) return

    container.innerHTML = `
            <div class="settings-page">
                <div class="settings-header">
                    <h2>Settings</h2>
                    <p class="settings-subtitle">Manage your application preferences</p>
                </div>

                <div class="settings-content">
                    <div class="settings-section">
                        <h3><i class="fa-solid fa-building"></i> Company Information</h3>
                        <form id="company-form" class="settings-form">
                            <div class="form-group">
                                <label>Company Name</label>
                                <input type="text" name="name" value="${this.settings.name || ""}" required>
                            </div>
                            <div class="form-group">
                                <label>Email</label>
                                <input type="email" name="email" value="${this.settings.email || ""}">
                            </div>
                            <div class="form-group">
                                <label>Phone</label>
                                <input type="text" name="phone" value="${this.settings.phone || ""}">
                            </div>
                            <div class="form-group">
                                <label>Address</label>
                                <textarea name="address" rows="3">${this.settings.address || ""}</textarea>
                            </div>
                            <div class="form-group">
                                <label>Tax Number</label>
                                <input type="text" name="taxNumber" value="${this.settings.taxNumber || ""}">
                            </div>
                            <div class="form-group">
                                <label>Company Letterhead</label>
                                <div style="display: flex; gap: 10px; align-items: center;">
                                    <button type="button" id="select-letterhead-btn" class="btn btn-secondary">
                                        <i class="fa-solid fa-image"></i> Select Image
                                    </button>
                                    <span id="letterhead-path">${this.settings.letterhead_path ? this.settings.letterhead_path.split("/").pop() : "No letterhead selected"}</span>
                                </div>
                                <small style="color: #666; display: block; margin-top: 5px;">Upload your company letterhead for PDF documents (PNG, JPG)</small>
                            </div>
                            <div class="form-group">
                                <label>Starting Invoice Number</label>
                                <input type="number" name="starting_invoice_number" value="${this.settings.starting_invoice_number || 1}" min="1">
                                <small style="color: #666; display: block; margin-top: 5px;">The number to start from for new invoices</small>
                            </div>
                            <div class="form-group">
                                <label>Starting Quotation Number</label>
                                <input type="number" name="starting_quotation_number" value="${this.settings.starting_quotation_number || 1}" min="1">
                                <small style="color: #666; display: block; margin-top: 5px;">The number to start from for new quotations</small>
                            </div>
                            <button type="submit" class="btn btn-primary">
                                <i class="fa-solid fa-save"></i> Save Settings
                            </button>
                        </form>
                    </div>

                    <div class="settings-section">
                        <h3><i class="fa-solid fa-info-circle"></i> Application Info</h3>
                        <div class="info-grid">
                            <div class="info-item">
                                <label>Version</label>
                                <span>1.0.0</span>
                            </div>
                            <div class="info-item">
                                <label>Database</label>
                                <span>SQLite (better-sqlite3)</span>
                            </div>
                            <div class="info-item">
                                <label>Framework</label>
                                <span>Electron</span>
                            </div>
                        </div>
                    </div>

                    <div class="settings-section">
                        <h3><i class="fa-solid fa-palette"></i> Appearance</h3>
                        <p class="section-description">Theme customization coming soon...</p>
                    </div>
                </div>
            </div>
        `

    this.setupEventListeners()
  }

  setupEventListeners() {
    const form = document.getElementById("company-form")
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault()
        const formData = new FormData(form)
        this.settings = {
          ...this.settings,
          name: formData.get("name"),
          email: formData.get("email"),
          phone: formData.get("phone"),
          address: formData.get("address"),
          taxNumber: formData.get("taxNumber"),
          starting_invoice_number: Number.parseInt(formData.get("starting_invoice_number")),
          starting_quotation_number: Number.parseInt(formData.get("starting_quotation_number")),
        }
        this.saveSettings()
      })
    }

    const selectLetterheadBtn = document.getElementById("select-letterhead-btn")
    if (selectLetterheadBtn) {
      selectLetterheadBtn.addEventListener("click", async () => {
        const result = await window.api.selectLetterhead()
        if (result.success) {
          this.settings.letterhead_path = result.filePath
          document.getElementById("letterhead-path").textContent = result.filePath.split("/").pop()
        }
      })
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

export default Settings
