class ToastManager {
    constructor() {
        this.container = document.createElement('div');
        this.container.className = 'toast-container-advanced';
        document.body.appendChild(this.container);
        this.toasts = [];
        this.TOAST_LIMIT = 5;
    }

    show(message, type = 'info', duration = 3000) {
        // Prevent duplicate messages within short time
        const duplicate = this.toasts.find(t => t.message === message && t.type === type);
        if (duplicate) return;

        if (this.toasts.length >= this.TOAST_LIMIT) {
            this.remove(this.toasts[0].id);
        }

        const id = Date.now();
        const toast = this.createToastElement(id, message, type, duration);

        this.container.appendChild(toast);
        this.toasts.push({ id, message, type, element: toast });

        // Trigger animation
        requestAnimationFrame(() => {
            toast.classList.add('show');
        });

        // Auto dismiss
        const timeout = setTimeout(() => {
            this.remove(id);
        }, duration);

        // Allow manual close
        toast.querySelector('.toast-close').onclick = () => {
            clearTimeout(timeout);
            this.remove(id);
        };
    }

    createToastElement(id, message, type, duration) {
        const div = document.createElement('div');
        div.className = `toast-card ${type}`;
        div.dataset.id = id;

        let icon = 'bi-info-circle-fill';
        if (type === 'success') icon = 'bi-check-circle-fill';
        if (type === 'error') icon = 'bi-x-circle-fill';
        if (type === 'warning') icon = 'bi-exclamation-triangle-fill';

        div.innerHTML = `
            <div class="toast-content">
                <i class="bi ${icon} toast-icon"></i>
                <span class="toast-message">${message}</span>
            </div>
            <button class="toast-close">&times;</button>
            <div class="toast-progress" style="animation-duration: ${duration}ms"></div>
        `;
        return div;
    }

    remove(id) {
        const index = this.toasts.findIndex(t => t.id === id);
        if (index === -1) return;

        const toast = this.toasts[index].element;
        toast.classList.remove('show');
        toast.classList.add('hide');

        toast.addEventListener('animationend', () => {
            if (toast.parentElement) {
                toast.remove();
            }
            this.toasts = this.toasts.filter(t => t.id !== id);
        });
    }

    success(msg, duration) { this.show(msg, 'success', duration); }
    error(msg, duration) { this.show(msg, 'error', duration); }
    warning(msg, duration) { this.show(msg, 'warning', duration); }
    info(msg, duration) { this.show(msg, 'info', duration); }
}

// Global Instance
window.Toast = new ToastManager();
