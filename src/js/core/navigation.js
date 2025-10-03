class Navigation {
    constructor(app) {
        this.app = app;
        this.currentPage = null;
        this.init();
    }

    init() {
        this.setupNavLinks();
        this.setupActiveStates();
    }

    setupNavLinks() {
        const navLinks = document.querySelectorAll(".nav-link");
        navLinks.forEach(link => {
            link.addEventListener("click", async (e) => {
                e.preventDefault();
                
                const page = link.dataset.page;
                if (page) {
                    await this.navigateTo(page, link);
                } else {
                    this.handleSpecialLink(link);
                }
            });
        });
    }

    async navigateTo(page, linkElement) {
        // Prevent navigating to the same page
        if (page === this.currentPage) {
            this.closeMobileMenu();
            return;
        }

        try {
            // Close mobile menu if open
            this.closeMobileMenu();
            
            // Update active state
            this.setActiveLink(linkElement);
            
            // Update page title
            this.updatePageTitle(linkElement);
            
            // Load page content
            await this.app.loadPage(page);
            
            // Update current page after successful load
            this.currentPage = page;
        } catch (error) {
            console.error(`Failed to navigate to ${page}:`, error);
            // Optionally show error notification
            if (this.app.showError) {
                this.app.showError(`Failed to load ${page} page`);
            }
        }
    }

    closeMobileMenu() {
        if (window.innerWidth <= 768) {
            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('sidebar-overlay');
            sidebar?.classList.remove('mobile-open');
            overlay?.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    setActiveLink(activeLink) {
        // Remove active class from all nav items
        document.querySelectorAll('.nav-menu li, .account-menu li').forEach(item => {
            item.classList.remove('active');
        });
        
        // Add active class to clicked item
        const listItem = activeLink.closest('li');
        if (listItem) {
            listItem.classList.add('active');
        }
    }

    updatePageTitle(link) {
        const pageTitle = document.getElementById('page-title');
        if (!pageTitle) return;

        const titleText = link.querySelector('.nav-text')?.textContent.trim() || 'Dashboard';
        pageTitle.textContent = titleText;
    }

    handleSpecialLink(link) {
        const text = link.querySelector('.nav-text')?.textContent.trim().toLowerCase();
        
        switch (text) {
            case 'log out':
                this.handleLogout();
                break;
            default:
                console.log('Unhandled special link:', text);
        }
    }

    handleLogout() {
        if (confirm('Are you sure you want to log out?')) {
            // Handle logout logic here
            console.log('Logging out...');
            
            // Close the application or redirect
            if (window.api && window.api.quit) {
                window.api.quit();
            } else {
                // For web version, you might redirect to login page
                window.location.href = '/login';
            }
        }
    }

    setupActiveStates() {
        // Set initial active state based on app's current page
        const currentPageLink = document.querySelector(`[data-page="${this.app.currentPage}"]`);
        if (currentPageLink) {
            this.setActiveLink(currentPageLink);
            this.currentPage = this.app.currentPage;
        } else {
            // Default to dashboard if no match found
            const dashboardLink = document.querySelector('[data-page="dashboard"]');
            if (dashboardLink) {
                this.setActiveLink(dashboardLink);
                this.currentPage = 'dashboard';
            }
        }
    }

    // Public method to programmatically navigate to a page
    async goToPage(pageName) {
        const targetLink = document.querySelector(`[data-page="${pageName}"]`);
        if (targetLink) {
            await this.navigateTo(pageName, targetLink);
        } else {
            console.warn(`No navigation link found for page: ${pageName}`);
        }
    }
}

export default Navigation;
