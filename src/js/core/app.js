import Navigation from "./navigation.js"
import Sidebar from "./sidebar.js"
import Modal from "./modal.js"
import PageManager from "./pageManager.js"
import Pumps from "../pages/pumps.js"
import Clients from "../pages/clients.js"
import Dashboard from "../pages/dashboard.js"
import Invoices from "../pages/invoices.js"
import Reports from "../pages/reports.js"
import Settings from "../pages/settings.js"

class App {
  constructor() {
    this.currentPage = "dashboard"
    this.pages = {}
    this.modules = {}
    this.init()
  }

  async init() {
    // Initialize core modules
    this.modules.navigation = new Navigation(this)
    this.modules.sidebar = new Sidebar()
    this.modules.modal = new Modal()
    this.modules.pageManager = new PageManager(this)

    console.log("[v0] Registering pages...")
    this.modules.pageManager.registerPage("dashboard", Dashboard)
    console.log("[v0] Registered dashboard")
    this.modules.pageManager.registerPage("pumps", Pumps)
    console.log("[v0] Registered pumps")
    this.modules.pageManager.registerPage("clients", Clients)
    console.log("[v0] Registered clients")
    this.modules.pageManager.registerPage("invoices", Invoices)
    console.log("[v0] Registered invoices")
    this.modules.pageManager.registerPage("reports", Reports)
    console.log("[v0] Registered reports")
    this.modules.pageManager.registerPage("settings", Settings)
    console.log("[v0] Registered settings")

    // Register quotations page
    const Quotations = (await import("../pages/quotations.js")).default
    this.modules.pageManager.registerPage("quotations", Quotations)
    console.log("[v0] Registered quotations")

    console.log("[v0] All registered pages:", this.modules.pageManager.getPageNames())

    // Setup global events
    this.setupGlobalEvents()

    // Load initial page content
    await this.loadPage("dashboard")
  }

  setupGlobalEvents() {
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.modules.modal.close()
      }
    })

    window.addEventListener("resize", () => {
      if (this.pages[this.currentPage] && this.pages[this.currentPage].refresh) {
        this.pages[this.currentPage].refresh()
      }
    })
  }

  async loadPage(pageName) {
    if (!pageName) pageName = this.currentPage

    console.log("[v0] App.loadPage called with:", pageName)

    try {
      await this.modules.pageManager.loadPage(pageName)
      this.currentPage = pageName
    } catch (error) {
      console.error(`Error loading page ${pageName}:`, error)
      this.showError(`Failed to load ${pageName} page`)
    }
  }

  showError(message) {
    this.modules.modal.showError(message)
  }

  showSuccess(message) {
    this.modules.modal.showSuccess(message)
  }

  async refreshCurrentPage() {
    if (this.pages[this.currentPage] && this.pages[this.currentPage].refresh) {
      await this.pages[this.currentPage].refresh()
    }
  }
}

export default App
