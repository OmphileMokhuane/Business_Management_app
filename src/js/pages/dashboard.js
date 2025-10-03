import "../../css/dashboard.css"

class Dashboard {
  constructor() {
    this.stats = {
      clients: 0,
      pumps: 0,
      quotations: 0,
      invoices: 0,
      totalRevenue: 0,
      pendingPumps: 0,
    }
    this.init()
  }

  async init() {
    await this.loadStats()
    this.render()
  }

  async loadStats() {
    try {
      const [clients, pumps, quotations, invoices] = await Promise.all([
        window.api.getClients(),
        window.api.getPumps(),
        window.api.getQuotations(),
        window.api.getInvoices(),
      ])

      this.stats.clients = clients.length
      this.stats.pumps = pumps.length
      this.stats.quotations = quotations.length
      this.stats.invoices = invoices.length
      this.stats.totalRevenue = invoices.reduce((sum, inv) => sum + (inv.total || 0), 0)
      this.stats.pendingPumps = pumps.filter((p) => !p.dateDelivered).length
    } catch (err) {
      console.error("Error loading dashboard stats:", err)
    }
  }

  render() {
    const container = document.getElementById("content-body")
    if (!container) return

    container.innerHTML = `
            <div class="dashboard-page">
                <div class="dashboard-header">
                    <h2>Dashboard</h2>
                    <p class="dashboard-subtitle">Welcome to your Business Management System</p>
                </div>

                <div class="stats-grid">
                    <div class="stat-card stat-primary">
                        <div class="stat-icon">
                            <i class="fa-solid fa-users"></i>
                        </div>
                        <div class="stat-content">
                            <h3>${this.stats.clients}</h3>
                            <p>Total Clients</p>
                        </div>
                    </div>

                    <div class="stat-card stat-success">
                        <div class="stat-icon">
                            <i class="fa-solid fa-pump"></i>
                        </div>
                        <div class="stat-content">
                            <h3>${this.stats.pumps}</h3>
                            <p>Total Pumps</p>
                        </div>
                    </div>

                    <div class="stat-card stat-warning">
                        <div class="stat-icon">
                            <i class="fa-solid fa-clock"></i>
                        </div>
                        <div class="stat-content">
                            <h3>${this.stats.pendingPumps}</h3>
                            <p>Pending Pumps</p>
                        </div>
                    </div>

                    <div class="stat-card stat-info">
                        <div class="stat-icon">
                            <i class="fa-solid fa-file-invoice"></i>
                        </div>
                        <div class="stat-content">
                            <h3>${this.stats.quotations}</h3>
                            <p>Quotations</p>
                        </div>
                    </div>

                    <div class="stat-card stat-secondary">
                        <div class="stat-icon">
                            <i class="fa-solid fa-file-invoice-dollar"></i>
                        </div>
                        <div class="stat-content">
                            <h3>${this.stats.invoices}</h3>
                            <p>Invoices</p>
                        </div>
                    </div>

                    <div class="stat-card stat-revenue">
                        <div class="stat-icon">
                            <i class="fa-solid fa-dollar-sign"></i>
                        </div>
                        <div class="stat-content">
                            <h3>R${this.stats.totalRevenue.toFixed(2)}</h3>
                            <p>Total Revenue</p>
                        </div>
                    </div>
                </div>

                <div class="quick-actions">
                    <h3>Quick Actions</h3>
                    <div class="actions-grid">
                        <button class="action-btn" data-page="clients">
                            <i class="fa-solid fa-user-plus"></i>
                            <span>Add Client</span>
                        </button>
                        <button class="action-btn" data-page="pumps">
                            <i class="fa-solid fa-plus"></i>
                            <span>Add Pump</span>
                        </button>
                        <button class="action-btn" data-page="quotations">
                            <i class="fa-solid fa-file-circle-plus"></i>
                            <span>Create Quotation</span>
                        </button>
                        <button class="action-btn" data-page="invoices">
                            <i class="fa-solid fa-file-invoice-dollar"></i>
                            <span>Create Invoice</span>
                        </button>
                    </div>
                </div>
            </div>
        `

    this.setupEventListeners()
  }

  setupEventListeners() {
    document.querySelectorAll(".action-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const page = e.currentTarget.dataset.page
        const navLink = document.querySelector(`[data-page="${page}"]`)
        if (navLink) navLink.click()
      })
    })
  }
}

export default Dashboard
