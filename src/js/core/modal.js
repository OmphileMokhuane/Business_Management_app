// js/core/modal.js
class Modal {
    constructor() {
        this.root = document.getElementById('modal-root');
        if (!this.root) {
            this.root = document.createElement('div');
            this.root.id = 'modal-root';
            document.body.appendChild(this.root);
        }
    }

    show(contentHtml) {
        this.root.innerHTML = `
            <div class="modal-overlay" style="display:block;">
                <div class="modal-content">
                    <span class="close-btn" id="modal-close-btn">&times;</span>
                    ${contentHtml}
                </div>
            </div>
        `;
        this.root.style.display = 'block';
        document.body.style.overflow = 'hidden';
        document.getElementById('modal-close-btn').onclick = () => this.close();
        // Close when clicking outside modal content
        this.root.querySelector('.modal-overlay').onclick = (e) => {
            if (e.target === this.root.querySelector('.modal-overlay')) {
                this.close();
            }
        };
    }

    close() {
        this.root.innerHTML = '';
        this.root.style.display = 'none';
        document.body.style.overflow = '';
    }

    showError(message) {
        this.show(`<h2>Error</h2><p>${message}</p>`);
    }

    showSuccess(message) {
        this.show(`<h2>Success</h2><p>${message}</p>`);
    }
}

export default Modal;
