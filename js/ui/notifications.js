/**
 * Toast notification system with terminal styling
 */
class NotificationManager {
  constructor() {
    this.container = null;
    this.queue = [];
    this.isShowing = false;
  }

  init() {
    this.container = document.getElementById('toast-container');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'toast-container';
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    }
  }

  /**
   * Show a toast notification
   * @param {string} message
   * @param {'info'|'success'|'error'|'warning'} type
   * @param {number} duration ms
   */
  show(message, type = 'info', duration = 3000) {
    this.queue.push({ message, type, duration });
    if (!this.isShowing) {
      this._processQueue();
    }
  }

  success(message, duration = 3000) {
    this.show(message, 'success', duration);
  }

  error(message, duration = 5000) {
    this.show(message, 'error', duration);
  }

  warning(message, duration = 4000) {
    this.show(message, 'warning', duration);
  }

  info(message, duration = 3000) {
    this.show(message, 'info', duration);
  }

  _processQueue() {
    if (!this.queue.length) {
      this.isShowing = false;
      return;
    }

    this.isShowing = true;
    const { message, type, duration } = this.queue.shift();
    this._renderToast(message, type, duration);
  }

  _renderToast(message, type, duration) {
    if (!this.container) this.init();

    const icons = { info: 'ℹ️', success: '✅', error: '❌', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
      <span class="toast-message">${message}</span>
      <button class="toast-close" aria-label="Close">×</button>
    `;

    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => this._dismissToast(toast));

    this.container.appendChild(toast);

    // Animate in
    requestAnimationFrame(() => toast.classList.add('toast-visible'));

    // Auto dismiss
    const timer = setTimeout(() => this._dismissToast(toast), duration);
    toast._dismissTimer = timer;
  }

  _dismissToast(toast) {
    clearTimeout(toast._dismissTimer);
    toast.classList.remove('toast-visible');
    toast.classList.add('toast-hiding');
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
      this._processQueue();
    }, 300);
  }
}

export const notifications = new NotificationManager();
