class App{
    constructor() {
        this.currentPage = "dashboard"
        this.pages = {}
        this.init()
    }

    async init() {
        //Initilaise navigation
        this.setupNavigation()

        // Load initial page content
        await this.loadPage("dashboard")

        
    }

    setupNavigation() {
        const navLinks = document.querySelectorAll(".nav-link")
        navLinks.forEach(link => {
            link.addEventListener("click", (e) => {
                e.preventDefault()
                this.currentPage = link.dataset.page
                this.loadPage()
            })
        })
    }

    setupGlobalEvents() {
        // Handle keyboard shortcuts
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                this.closeModal()
            }
        })

        // Handle window resize
        window.addEventListener("resize", () => {
            //Refresh current page if needed
            if(this.pages[this.currentPage] && this.pages[this.currentPage].refresh) {
                this.pages[this.currentPage].refresh()
            }
        }) 
    }

    closeModal() {
        const modal = document.querySelector(".modal-overlay")
        if (modal) {
            modal.remove()
        }
    }

    // Utility method to refresh the current page
    async refreshCurrentPage() {
        if (this.pages[this.currentPage] && this.pages[this.currentPage].refresh) {
            await this.pages[this.currentPage].refresh()
        }
    }
}