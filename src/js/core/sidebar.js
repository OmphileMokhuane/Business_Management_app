class Sidebar {
    constructor() {
        this.isCollapsed = false;
        this.isMobile = window.innerWidth <= 768;
        this.init();
    }

    init() {
        this.setupToggle();
        this.setupMobileMenu();
        this.setupResponsive();
    }

    setupToggle() {
        const toggleBtn = document.getElementById('sidebar-toggle');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                this.toggle();
            });
        }
    }

    setupMobileMenu() {
        const overlay = document.getElementById('sidebar-overlay');
        const sidebar = document.getElementById('sidebar');

        // Close on overlay click
        if (overlay) {
            overlay.addEventListener('click', () => {
                this.closeMobileMenu();
            });
        }

        // Close on escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isMobile) {
                this.closeMobileMenu();
            }
        });

        // Add mobile menu button to header if needed
        this.addMobileMenuButton();
    }

    addMobileMenuButton() {
        const header = document.querySelector('.content-header');
        if (!header || !this.isMobile) return;

        // Check if button already exists
        if (document.getElementById('mobile-menu-btn')) return;

        const menuBtn = document.createElement('button');
        menuBtn.id = 'mobile-menu-btn';
        menuBtn.className = 'btn btn-secondary mobile-menu-btn';
        menuBtn.innerHTML = '<i class="fa-solid fa-bars"></i>';
        menuBtn.addEventListener('click', () => this.openMobileMenu());

        // Insert at the beginning of header
        header.insertBefore(menuBtn, header.firstChild);
    }

    setupResponsive() {
        window.addEventListener('resize', () => {
            const wasMobile = this.isMobile;
            this.isMobile = window.innerWidth <= 768;

            if (wasMobile !== this.isMobile) {
                this.handleResponsiveChange();
            }
        });
    }

    toggle() {
        if (this.isMobile) {
            this.toggleMobileMenu();
            return;
        }

        const sidebar = document.getElementById('sidebar');
        const toggleIcon = document.querySelector('#sidebar-toggle i');

        if (sidebar) {
            sidebar.classList.toggle('collapsed');
            this.isCollapsed = sidebar.classList.contains('collapsed');

            if (toggleIcon) {
                toggleIcon.className = this.isCollapsed
                    ? 'fa-solid fa-chevron-right'
                    : 'fa-solid fa-chevron-left';
            }

            // Save preference to localStorage
            localStorage.setItem('sidebarCollapsed', this.isCollapsed);
        }
    }

    toggleMobileMenu() {
        const sidebar = document.getElementById('sidebar');
        const isOpen = sidebar?.classList.contains('mobile-open');

        if (isOpen) {
            this.closeMobileMenu();
        } else {
            this.openMobileMenu();
        }
    }

    openMobileMenu() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebar-overlay');

        sidebar?.classList.add('mobile-open');
        overlay?.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    closeMobileMenu() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebar-overlay');

        sidebar?.classList.remove('mobile-open');
        overlay?.classList.remove('active');
        document.body.style.overflow = '';
    }

    handleResponsiveChange() {
        if (!this.isMobile) {
            this.closeMobileMenu();
            
            // Restore desktop collapsed state
            const sidebar = document.getElementById('sidebar');
            const savedState = localStorage.getItem('sidebarCollapsed') === 'true';
            
            if (sidebar && savedState) {
                sidebar.classList.add('collapsed');
                this.isCollapsed = true;
            }
        } else {
            // Ensure sidebar is not collapsed on mobile
            const sidebar = document.getElementById('sidebar');
            sidebar?.classList.remove('collapsed');
            this.addMobileMenuButton();
        }
    }
}

export default Sidebar;
