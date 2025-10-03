class PageManager {
  constructor(app) {
    this.app = app
    this.pages = {}
    this.currentPage = null
  }

  // Register a page class
  registerPage(pageName, PageClass) {
    console.log("[v0] PageManager.registerPage called with:", pageName, PageClass)
    this.pages[pageName] = {
      name: pageName,
      PageClass: PageClass,
      instance: null,
    }
  }

  // Load and render a page
  async loadPage(pageName) {
    console.log("[v0] PageManager.loadPage called with:", pageName)
    console.log("[v0] Available pages:", Object.keys(this.pages))

    const pageConfig = this.pages[pageName]

    if (!pageConfig) {
      console.error(`Page "${pageName}" not found`)
      return
    }

    try {
      // Destroy previous page instance if exists
      if (this.currentPage && this.currentPage.destroy) {
        this.currentPage.destroy()
      }

      // Create new instance of the page
      pageConfig.instance = new pageConfig.PageClass()
      this.currentPage = pageConfig.instance

      // If page has an init method, call it
      if (this.currentPage.init && typeof this.currentPage.init === "function") {
        await this.currentPage.init()
      }
    } catch (error) {
      console.error(`Error loading page "${pageName}":`, error)
      throw error
    }
  }

  // Get current page instance
  getCurrentPage() {
    return this.currentPage
  }

  // Check if page is registered
  hasPage(pageName) {
    return this.pages.hasOwnProperty(pageName)
  }

  // Get all registered page names
  getPageNames() {
    return Object.keys(this.pages)
  }
}

export default PageManager
