import "../../css/reports.css"
import anime from "animejs"

class Reports {
  constructor() {
    this.reportData = {
      clients: [],
      pumps: [],
      quotations: [],
      invoices: [],
    }
    this.charts = {}
    this.init()
  }

  async init() {
    await this.loadData()
    this.render()
    this.initCharts()
    this.animateEntrance()
  }

  async loadData() {
    try {
      const [clients, pumps, quotations, invoices] = await Promise.all([
        window.api.getClients(),
        window.api.getPumps(),
        window.api.getQuotations(),
        window.api.getInvoices(),
      ])

      this.reportData = { clients, pumps, quotations, invoices }
    } catch (err) {
      console.error("Error loading report data:", err)
    }
  }

  calculatePumpStats() {
    const pumps = this.reportData.pumps
    const total = pumps.length
    const delivered = pumps.filter((p) => p.dateDelivered).length
    const pending = total - delivered
    const avgDays = this.calculateAverageDays(pumps)
    const deliveryRate = total > 0 ? ((delivered / total) * 100).toFixed(1) : 0

    return { total, delivered, pending, avgDays, deliveryRate }
  }

  calculateAverageDays(pumps) {
    const completedPumps = pumps.filter((p) => p.dateArrived && p.dateDelivered)
    if (completedPumps.length === 0) return 0

    const totalDays = completedPumps.reduce((sum, pump) => {
      const arrived = new Date(pump.dateArrived)
      const delivered = new Date(pump.dateDelivered)
      const days = Math.floor((delivered - arrived) / (1000 * 60 * 60 * 24))
      return sum + days
    }, 0)

    return Math.round(totalDays / completedPumps.length)
  }

  calculateFinancials() {
    const quotations = this.reportData.quotations
    const invoices = this.reportData.invoices

    const quotationTotal = quotations.reduce((sum, q) => sum + (q.total || 0), 0)
    const invoiceTotal = invoices.reduce((sum, i) => sum + (i.total || 0), 0)
    const vatCollected = invoices.reduce((sum, i) => sum + (i.vat || 0), 0)

    // Calculate status-based metrics
    const paidInvoices = invoices.filter((i) => i.status === "paid")
    const pendingInvoices = invoices.filter((i) => i.status === "pending")
    const overdueInvoices = invoices.filter((i) => i.status === "overdue")

    const paidAmount = paidInvoices.reduce((sum, i) => sum + (i.total || 0), 0)
    const pendingAmount = pendingInvoices.reduce((sum, i) => sum + (i.total || 0), 0)
    const overdueAmount = overdueInvoices.reduce((sum, i) => sum + (i.total || 0), 0)

    const avgInvoiceValue = invoices.length > 0 ? invoiceTotal / invoices.length : 0
    const conversionRate = quotations.length > 0 ? ((invoices.length / quotations.length) * 100).toFixed(1) : 0

    return {
      quotationTotal,
      invoiceTotal,
      vatCollected,
      paidAmount,
      pendingAmount,
      overdueAmount,
      avgInvoiceValue,
      conversionRate,
      paidCount: paidInvoices.length,
      pendingCount: pendingInvoices.length,
      overdueCount: overdueInvoices.length,
    }
  }

  calculateMonthlyRevenue() {
    const invoices = this.reportData.invoices
    const monthlyData = {}

    invoices.forEach((invoice) => {
      if (invoice.date) {
        const date = new Date(invoice.date)
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = 0
        }
        monthlyData[monthKey] += invoice.total || 0
      }
    })

    // Get last 6 months
    const months = Object.keys(monthlyData).sort().slice(-6)
    return months.map((month) => ({
      month: new Date(month + "-01").toLocaleDateString("en-US", { month: "short", year: "numeric" }),
      revenue: monthlyData[month],
    }))
  }

  getTopClients() {
    const clientRevenue = {}

    this.reportData.invoices.forEach((invoice) => {
      const clientName = invoice.clientName || "Unknown"
      if (!clientRevenue[clientName]) {
        clientRevenue[clientName] = 0
      }
      clientRevenue[clientName] += invoice.total || 0
    })

    return Object.entries(clientRevenue)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, revenue]) => ({ name, revenue }))
  }

  render() {
    const container = document.getElementById("content-body")
    if (!container) return

    const pumpStats = this.calculatePumpStats()
    const financials = this.calculateFinancials()

    container.innerHTML = `
            <div class="reports-page">
                <div class="reports-header">
                    <div>
                        <h2><i class="fa-solid fa-chart-line"></i> Business Analytics & Reports</h2>
                        <p class="reports-subtitle">Comprehensive insights into your business performance</p>
                    </div>
                    <div class="header-actions">
                        <button class="btn btn-secondary" id="refresh-report-btn">
                            <i class="fa-solid fa-rotate"></i> Refresh
                        </button>
                        <button class="btn btn-primary" id="export-report-btn">
                            <i class="fa-solid fa-download"></i> Export Report
                        </button>
                    </div>
                </div>

                 Key Metrics Overview 
                <div class="metrics-grid">
                    <div class="metric-card revenue-card" data-animate="metric">
                        <div class="metric-icon">
                            <i class="fa-solid fa-dollar-sign"></i>
                        </div>
                        <div class="metric-content">
                            <label>Total Revenue</label>
                            <div class="metric-value" data-value="${financials.invoiceTotal}">R0.00</div>
                            <div class="metric-change positive">
                                <i class="fa-solid fa-arrow-up"></i> ${financials.conversionRate}% conversion
                            </div>
                        </div>
                    </div>

                    <div class="metric-card paid-card" data-animate="metric">
                        <div class="metric-icon">
                            <i class="fa-solid fa-check-circle"></i>
                        </div>
                        <div class="metric-content">
                            <label>Paid Invoices</label>
                            <div class="metric-value" data-value="${financials.paidAmount}">R0.00</div>
                            <div class="metric-subtext">${financials.paidCount} invoices paid</div>
                        </div>
                    </div>

                    <div class="metric-card pending-card" data-animate="metric">
                        <div class="metric-icon">
                            <i class="fa-solid fa-clock"></i>
                        </div>
                        <div class="metric-content">
                            <label>Pending Amount</label>
                            <div class="metric-value" data-value="${financials.pendingAmount}">R0.00</div>
                            <div class="metric-subtext">${financials.pendingCount} invoices pending</div>
                        </div>
                    </div>

                    <div class="metric-card overdue-card" data-animate="metric">
                        <div class="metric-icon">
                            <i class="fa-solid fa-exclamation-triangle"></i>
                        </div>
                        <div class="metric-content">
                            <label>Overdue Amount</label>
                            <div class="metric-value" data-value="${financials.overdueAmount}">R0.00</div>
                            <div class="metric-subtext">${financials.overdueCount} invoices overdue</div>
                        </div>
                    </div>
                </div>

                 Charts Section 
                <div class="charts-grid">
                    <div class="chart-card" data-animate="chart">
                        <div class="chart-header">
                            <h3><i class="fa-solid fa-chart-area"></i> Revenue Trend</h3>
                            <span class="chart-period">Last 6 Months</span>
                        </div>
                        <div class="chart-container">
                            <canvas id="revenue-chart"></canvas>
                        </div>
                    </div>

                    <div class="chart-card" data-animate="chart">
                        <div class="chart-header">
                            <h3><i class="fa-solid fa-chart-pie"></i> Invoice Status</h3>
                            <span class="chart-period">Current</span>
                        </div>
                        <div class="chart-container">
                            <canvas id="status-chart"></canvas>
                        </div>
                    </div>
                </div>

                <div class="charts-grid">
                    <div class="chart-card" data-animate="chart">
                        <div class="chart-header">
                            <h3><i class="fa-solid fa-chart-bar"></i> Top Clients</h3>
                            <span class="chart-period">By Revenue</span>
                        </div>
                        <div class="chart-container">
                            <canvas id="clients-chart"></canvas>
                        </div>
                    </div>

                    <div class="chart-card" data-animate="chart">
                        <div class="chart-header">
                            <h3><i class="fa-solid fa-chart-line"></i> Pump Performance</h3>
                            <span class="chart-period">Delivery Stats</span>
                        </div>
                        <div class="chart-container">
                            <canvas id="pumps-chart"></canvas>
                        </div>
                    </div>
                </div>

                 Detailed Statistics 
                <div class="report-section" data-animate="section">
                    <h3><i class="fa-solid fa-pump"></i> Pump Operations</h3>
                    <div class="stats-grid">
                        <div class="stat-item">
                            <i class="fa-solid fa-boxes-stacked"></i>
                            <div>
                                <label>Total Pumps</label>
                                <strong>${pumpStats.total}</strong>
                            </div>
                        </div>
                        <div class="stat-item">
                            <i class="fa-solid fa-truck"></i>
                            <div>
                                <label>Delivered</label>
                                <strong class="success">${pumpStats.delivered}</strong>
                            </div>
                        </div>
                        <div class="stat-item">
                            <i class="fa-solid fa-hourglass-half"></i>
                            <div>
                                <label>Pending</label>
                                <strong class="warning">${pumpStats.pending}</strong>
                            </div>
                        </div>
                        <div class="stat-item">
                            <i class="fa-solid fa-gauge-high"></i>
                            <div>
                                <label>Avg. Turnaround</label>
                                <strong>${pumpStats.avgDays} days</strong>
                            </div>
                        </div>
                        <div class="stat-item">
                            <i class="fa-solid fa-percent"></i>
                            <div>
                                <label>Delivery Rate</label>
                                <strong class="success">${pumpStats.deliveryRate}%</strong>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="report-section" data-animate="section">
                    <h3><i class="fa-solid fa-file-invoice-dollar"></i> Financial Overview</h3>
                    <div class="stats-grid">
                        <div class="stat-item">
                            <i class="fa-solid fa-file-invoice"></i>
                            <div>
                                <label>Total Quotations</label>
                                <strong>R${financials.quotationTotal.toFixed(2)}</strong>
                            </div>
                        </div>
                        <div class="stat-item">
                            <i class="fa-solid fa-receipt"></i>
                            <div>
                                <label>Avg. Invoice Value</label>
                                <strong>R${financials.avgInvoiceValue.toFixed(2)}</strong>
                            </div>
                        </div>
                        <div class="stat-item">
                            <i class="fa-solid fa-percent"></i>
                            <div>
                                <label>VAT Collected</label>
                                <strong>R${financials.vatCollected.toFixed(2)}</strong>
                            </div>
                        </div>
                        <div class="stat-item">
                            <i class="fa-solid fa-chart-line"></i>
                            <div>
                                <label>Conversion Rate</label>
                                <strong class="success">${financials.conversionRate}%</strong>
                            </div>
                        </div>
                        <div class="stat-item">
                            <i class="fa-solid fa-users"></i>
                            <div>
                                <label>Active Clients</label>
                                <strong>${this.reportData.clients.length}</strong>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `

    this.setupEventListeners()
  }

  initCharts() {
    Object.values(this.charts).forEach((chart) => {
      if (chart) {
        chart.destroy()
      }
    })
    this.charts = {}

    // Dynamically import Chart.js
    import("chart.js/auto").then((ChartModule) => {
      const Chart = ChartModule.default

      // Revenue Trend Chart
      const revenueData = this.calculateMonthlyRevenue()
      const revenueCtx = document.getElementById("revenue-chart")
      if (revenueCtx) {
        this.charts.revenue = new Chart(revenueCtx, {
          type: "line",
          data: {
            labels: revenueData.map((d) => d.month),
            datasets: [
              {
                label: "Revenue",
                data: revenueData.map((d) => d.revenue),
                borderColor: "#3b82f6",
                backgroundColor: "rgba(59, 130, 246, 0.1)",
                fill: true,
                tension: 0.4,
                borderWidth: 3,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: (context) => `Revenue: R${context.parsed.y.toFixed(2)}`,
                },
              },
            },
            scales: {
              y: {
                beginAtZero: true,
                ticks: {
                  callback: (value) => `R${value}`,
                },
              },
            },
          },
        })
      }

      // Invoice Status Chart
      const financials = this.calculateFinancials()
      const statusCtx = document.getElementById("status-chart")
      if (statusCtx) {
        this.charts.status = new Chart(statusCtx, {
          type: "doughnut",
          data: {
            labels: ["Paid", "Pending", "Overdue"],
            datasets: [
              {
                data: [financials.paidAmount, financials.pendingAmount, financials.overdueAmount],
                backgroundColor: ["#10b981", "#f59e0b", "#ef4444"],
                borderWidth: 0,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: "bottom" },
              tooltip: {
                callbacks: {
                  label: (context) => `${context.label}: R${context.parsed.toFixed(2)}`,
                },
              },
            },
          },
        })
      }

      // Top Clients Chart
      const topClients = this.getTopClients()
      const clientsCtx = document.getElementById("clients-chart")
      if (clientsCtx) {
        this.charts.clients = new Chart(clientsCtx, {
          type: "bar",
          data: {
            labels: topClients.map((c) => c.name),
            datasets: [
              {
                label: "Revenue",
                data: topClients.map((c) => c.revenue),
                backgroundColor: "#3b82f6",
                borderRadius: 8,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: (context) => `Revenue: R${context.parsed.y.toFixed(2)}`,
                },
              },
            },
            scales: {
              y: {
                beginAtZero: true,
                ticks: {
                  callback: (value) => `R${value}`,
                },
              },
            },
          },
        })
      }

      // Pumps Performance Chart
      const pumpStats = this.calculatePumpStats()
      const pumpsCtx = document.getElementById("pumps-chart")
      if (pumpsCtx) {
        this.charts.pumps = new Chart(pumpsCtx, {
          type: "bar",
          data: {
            labels: ["Delivered", "Pending"],
            datasets: [
              {
                label: "Pumps",
                data: [pumpStats.delivered, pumpStats.pending],
                backgroundColor: ["#10b981", "#f59e0b"],
                borderRadius: 8,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
            },
            scales: {
              y: {
                beginAtZero: true,
                ticks: {
                  stepSize: 1,
                },
              },
            },
          },
        })
      }
    })
  }

  animateEntrance() {
    // Animate metric cards
    anime({
      targets: "[data-animate='metric']",
      translateY: [40, 0],
      opacity: [0, 1],
      delay: anime.stagger(100),
      duration: 800,
      easing: "easeOutExpo",
    })

    // Animate numbers counting up
    const metricValues = document.querySelectorAll(".metric-value[data-value]")
    metricValues.forEach((el) => {
      const targetValue = Number.parseFloat(el.dataset.value)
      const obj = { value: 0 }
      anime({
        targets: obj,
        value: targetValue,
        duration: 2000,
        delay: 400,
        easing: "easeOutExpo",
        update: () => {
          el.textContent = `R${obj.value.toFixed(2)}`
        },
      })
    })

    // Animate chart cards
    anime({
      targets: "[data-animate='chart']",
      translateY: [60, 0],
      opacity: [0, 1],
      delay: anime.stagger(150, { start: 400 }),
      duration: 1000,
      easing: "easeOutExpo",
    })

    // Animate sections
    anime({
      targets: "[data-animate='section']",
      translateY: [40, 0],
      opacity: [0, 1],
      delay: anime.stagger(100, { start: 800 }),
      duration: 800,
      easing: "easeOutExpo",
    })
  }

  setupEventListeners() {
    const exportBtn = document.getElementById("export-report-btn")
    if (exportBtn) {
      exportBtn.addEventListener("click", () => this.exportReport())
    }

    const refreshBtn = document.getElementById("refresh-report-btn")
    if (refreshBtn) {
      refreshBtn.addEventListener("click", () => this.refreshReport())
    }
  }

  async refreshReport() {
    // Animate out
    anime({
      targets: ".reports-page > *",
      opacity: [1, 0],
      translateY: [0, -20],
      duration: 400,
      easing: "easeInExpo",
      complete: async () => {
        await this.loadData()
        this.render()
        this.initCharts()
        this.animateEntrance()
        this.showNotification("Report refreshed successfully!", "success")
      },
    })
  }

  exportReport() {
    const financials = this.calculateFinancials()
    const pumpStats = this.calculatePumpStats()

    const reportText = `
BUSINESS MANAGEMENT REPORT
Generated: ${new Date().toLocaleString()}

═══════════════════════════════════════════════════════════════

FINANCIAL SUMMARY
═══════════════════════════════════════════════════════════════
Total Revenue:           R${financials.invoiceTotal.toFixed(2)}
Paid Amount:             R${financials.paidAmount.toFixed(2)} (${financials.paidCount} invoices)
Pending Amount:          R${financials.pendingAmount.toFixed(2)} (${financials.pendingCount} invoices)
Overdue Amount:          R${financials.overdueAmount.toFixed(2)} (${financials.overdueCount} invoices)
Average Invoice Value:   R${financials.avgInvoiceValue.toFixed(2)}
VAT Collected:           R${financials.vatCollected.toFixed(2)}
Quotation Total:         R${financials.quotationTotal.toFixed(2)}
Conversion Rate:         ${financials.conversionRate}%

PUMP OPERATIONS
═══════════════════════════════════════════════════════════════
Total Pumps:             ${pumpStats.total}
Delivered:               ${pumpStats.delivered}
Pending:                 ${pumpStats.pending}
Average Turnaround:      ${pumpStats.avgDays} days
Delivery Rate:           ${pumpStats.deliveryRate}%

CLIENT INFORMATION
═══════════════════════════════════════════════════════════════
Total Clients:           ${this.reportData.clients.length}
Total Quotations:        ${this.reportData.quotations.length}
Total Invoices:          ${this.reportData.invoices.length}

TOP CLIENTS BY REVENUE
═══════════════════════════════════════════════════════════════
${this.getTopClients()
  .map((c, i) => `${i + 1}. ${c.name.padEnd(30)} R${c.revenue.toFixed(2)}`)
  .join("\n")}

═══════════════════════════════════════════════════════════════
End of Report
        `

    const blob = new Blob([reportText], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `business-report-${new Date().toISOString().split("T")[0]}.txt`
    a.click()
    URL.revokeObjectURL(url)

    this.showNotification("Report exported successfully!", "success")
  }

  showNotification(message, type = "info") {
    const notification = document.createElement("div")
    notification.className = `notification notification-${type}`
    notification.innerHTML = `
            <i class="fa-solid fa-${type === "success" ? "check-circle" : type === "error" ? "exclamation-circle" : "info-circle"}"></i>
            <span>${message}</span>
        `
    document.body.appendChild(notification)

    anime({
      targets: notification,
      translateX: [400, 0],
      opacity: [0, 1],
      duration: 500,
      easing: "easeOutExpo",
    })

    setTimeout(() => {
      anime({
        targets: notification,
        translateX: [0, 400],
        opacity: [1, 0],
        duration: 400,
        easing: "easeInExpo",
        complete: () => notification.remove(),
      })
    }, 3000)
  }
}

export default Reports
