import '../../css/pumps.css';

class Pumps {
    constructor() {
        this.pumps = [];
        this.filteredPumps = [];
        this.searchTerm = '';
        this.filterStatus = 'all';
        this.init();

        // Global submit logger
        window.addEventListener('submit', e => {
            console.log('[Global] Submit event:', e.target);
        }, true);
    }

    async init() {
        await this.loadData();
        this.setupEventListeners();
    }

    // -------------------- DATA -------------------- //
    async loadData() {
        try {
            let pumps = await window.api.getPumps();
            this.pumps = pumps.map(p => ({
                ...p,
                damagedParts: p.damagedParts ? JSON.parse(p.damagedParts) : []
            }));
            this.filteredPumps = [...this.pumps];
            this.renderTable();
        } catch (err) {
            console.error('[Pumps] Error loading pumps:', err);
            this.pumps = [];
            this.filteredPumps = [];
            this.renderTable();
            this.showNotification("Failed to load pumps", 'error');
        }
    }

    async savePump(pump) {
        try {
            if (pump.id) await window.api.updatePump(pump);
            else {
                const result = await window.api.addPump(pump);
                pump.id = result.id;
            }
            await this.loadData();
            this.showNotification("Pump saved successfully!", 'success');
        } catch (err) {
            console.error('[Pumps] Error saving pump:', err);
            this.showNotification("Failed to save pump", 'error');
        }
    }

    async deletePump(index) {
        const pump = this.pumps[index];
        const confirmDelete = window.confirm(`Delete Pump #${pump.id} from ${pump.source}?`);
        if (!confirmDelete) return;

        try {
            await window.api.deletePump(pump.id);
            this.pumps.splice(index, 1);
            this.filteredPumps = [...this.pumps];
            this.filterPumps();
            this.showNotification("Pump deleted successfully!", 'success');
        } catch (err) {
            console.error('[Pumps] Error deleting pump:', err);
            this.showNotification("Failed to delete pump", 'error');
        }
    }

    // -------------------- FILTER & SEARCH -------------------- //
    filterPumps() {
        const term = this.searchTerm.toLowerCase();
        this.filteredPumps = this.pumps.filter(pump => {
            const matchesSearch = !term ||
                pump.source.toLowerCase().includes(term) ||
                pump.id.toString().includes(term) ||
                (pump.damagedParts || []).some(p => p.toLowerCase().includes(term));

            const status = this.getPumpStatus(pump);
            const matchesFilter = this.filterStatus === 'all' || status === this.filterStatus;
            return matchesSearch && matchesFilter;
        });
        this.renderTable();
    }

    getPumpStatus(pump) {
        if (pump.dateDelivered) return 'delivered';
        if (pump.dateRepaired) return 'repaired';
        if (pump.datePartsOrdered) return 'parts-ordered';
        if (pump.dateStripped) return 'stripped';
        if (pump.dateArrived) return 'arrived';
        return 'pending';
    }

    getStatusLabel(status) {
        const labels = {
            'delivered': 'Delivered',
            'repaired': 'Repaired',
            'parts-ordered': 'Parts Ordered',
            'stripped': 'Stripped',
            'arrived': 'Arrived',
            'pending': 'Pending'
        };
        return labels[status] || 'Unknown';
    }

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }

    // -------------------- RENDER -------------------- //
    renderTable() {
        const container = document.getElementById('content-body');
        if (!container) return;

        container.innerHTML = `
            <div class="pumps-page">
                <div class="pumps-header">
                    <div class="header-left">
                        <h2>Pumps Management</h2>
                        <span class="pump-count">${this.pumps.length} Total Pumps</span>
                    </div>
                    <button id="add-pump-btn" class="btn btn-primary"><i class="fas fa-plus"></i> Add New Pump</button>
                </div>

                <div class="pumps-controls">
                    <div class="search-box">
                        <i class="fas fa-search"></i>
                        <input type="text" id="search-pumps" placeholder="Search..." value="${this.searchTerm}">
                    </div>
                    <div class="filter-box">
                        <label>Filter by Status:</label>
                        <select id="filter-status">
                            <option value="all" ${this.filterStatus === 'all' ? 'selected' : ''}>All</option>
                            <option value="pending" ${this.filterStatus === 'pending' ? 'selected' : ''}>Pending</option>
                            <option value="arrived" ${this.filterStatus === 'arrived' ? 'selected' : ''}>Arrived</option>
                            <option value="stripped" ${this.filterStatus === 'stripped' ? 'selected' : ''}>Stripped</option>
                            <option value="parts-ordered" ${this.filterStatus === 'parts-ordered' ? 'selected' : ''}>Parts Ordered</option>
                            <option value="repaired" ${this.filterStatus === 'repaired' ? 'selected' : ''}>Repaired</option>
                            <option value="delivered" ${this.filterStatus === 'delivered' ? 'selected' : ''}>Delivered</option>
                        </select>
                    </div>
                </div>

                ${this.filteredPumps.length === 0 ? `
                    <div class="no-pumps">No pumps found.</div>
                ` : `
                    <div class="pumps-grid">
                        ${this.filteredPumps.map((pump, index) => `
                            <div class="pump-card" data-status="${this.getPumpStatus(pump)}">
                                <div class="pump-card-header">
                                    <h3>Pump #${pump.id}</h3>
                                    <span class="status-badge">${this.getStatusLabel(this.getPumpStatus(pump))}</span>
                                </div>
                                <div class="pump-card-body">
                                    <p><b>Source:</b> ${pump.source}</p>
                                    ${pump.damagedParts.length ? `<p><b>Damaged Parts:</b> ${pump.damagedParts.join(", ")}</p>` : ''}
                                    ${pump.dateArrived ? `<p><b>Arrived:</b> ${this.formatDate(pump.dateArrived)}</p>` : ''}
                                    ${pump.dateStripped ? `<p><b>Stripped:</b> ${this.formatDate(pump.dateStripped)}</p>` : ''}
                                    ${pump.datePartsOrdered ? `<p><b>Parts Ordered:</b> ${this.formatDate(pump.datePartsOrdered)}</p>` : ''}
                                    ${pump.dateRepaired ? `<p><b>Repaired:</b> ${this.formatDate(pump.dateRepaired)}</p>` : ''}
                                    ${pump.dateDelivered ? `<p><b>Delivered:</b> ${this.formatDate(pump.dateDelivered)}</p>` : ''}
                                </div>
                                <div class="pump-card-footer">
                                    <button class="btn btn-sm btn-secondary edit-btn" data-index="${index}">Edit</button>
                                    <button class="btn btn-sm btn-danger delete-btn" data-index="${index}">Delete</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `}
            </div>
        `;

        this.setupTableListeners();
    }

    // -------------------- LISTENERS -------------------- //
    setupEventListeners() {
        document.body.addEventListener('click', e => {
            if (e.target.id === 'add-pump-btn') this.openForm();
        });
    }

    setupTableListeners() {
        const searchInput = document.getElementById('search-pumps');
        if (searchInput) searchInput.addEventListener('input', e => {
            this.searchTerm = e.target.value;
            this.filterPumps();
        });

        const filterSelect = document.getElementById('filter-status');
        if (filterSelect) filterSelect.addEventListener('change', e => {
            this.filterStatus = e.target.value;
            this.filterPumps();
        });

        document.querySelectorAll('.edit-btn').forEach(btn =>
            btn.addEventListener('click', e => this.openForm(parseInt(btn.dataset.index)))
        );

        document.querySelectorAll('.delete-btn').forEach(btn =>
            btn.addEventListener('click', e => this.deletePump(parseInt(btn.dataset.index)))
        );
    }

    // -------------------- MODAL -------------------- //
    openForm(index = null) {
        const pump = index !== null ? this.pumps[index] : {};
        const modalOverlay = document.createElement('div');
        modalOverlay.className = 'modal-overlay';
        modalOverlay.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>${pump.id ? 'Edit Pump' : 'Add New Pump'}</h2>
                    <button class="modal-close">&times;</button>
                </div>
                <form id="pump-form">
                    <label>Source *</label>
                    <input type="text" name="source" value="${pump.source || ''}" required>
                    <label>Date Arrived</label>
                    <input type="date" name="dateArrived" value="${pump.dateArrived || ''}">
                    <label>Date Stripped</label>
                    <input type="date" name="dateStripped" value="${pump.dateStripped || ''}">
                    <label>Date Parts Ordered</label>
                    <input type="date" name="datePartsOrdered" value="${pump.datePartsOrdered || ''}">
                    <label>Date Repaired</label>
                    <input type="date" name="dateRepaired" value="${pump.dateRepaired || ''}">
                    <label>Date Delivered</label>
                    <input type="date" name="dateDelivered" value="${pump.dateDelivered || ''}">
                    <label>Damaged Parts</label>
                    <textarea name="damagedParts">${(pump.damagedParts || []).join(', ')}</textarea>
                    <div class="form-actions">
                        <button type="button" class="cancel-btn">Cancel</button>
                        <button type="submit">${pump.id ? 'Save' : 'Add'}</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modalOverlay);

        const closeModal = () => modalOverlay.remove();
        modalOverlay.querySelector('.modal-close').addEventListener('click', closeModal);
        modalOverlay.querySelector('.cancel-btn').addEventListener('click', closeModal);
        modalOverlay.addEventListener('click', e => e.target === modalOverlay && closeModal());

        const form = modalOverlay.querySelector('#pump-form');
        form.addEventListener('submit', async e => {
            e.preventDefault();
            const data = new FormData(form);
            const newPump = {
                id: pump.id || null,
                source: data.get('source'),
                dateArrived: data.get('dateArrived') || null,
                dateStripped: data.get('dateStripped') || null,
                datePartsOrdered: data.get('datePartsOrdered') || null,
                dateRepaired: data.get('dateRepaired') || null,
                dateDelivered: data.get('dateDelivered') || null,
                damagedParts: data.get('damagedParts') ? data.get('damagedParts').split(',').map(p => p.trim()).filter(p => p) : []
            };
            await this.savePump(newPump);
            closeModal();
        });
    }

    // -------------------- NOTIFICATIONS -------------------- //
    showNotification(msg, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `<span>${msg}</span>`;
        document.body.appendChild(notification);
        setTimeout(() => notification.classList.add('show'), 10);
        setTimeout(() => notification.remove(), 3000);
    }
}

export default Pumps;
