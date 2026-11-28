/**
 * Blogify - Authentication Logic (auth.js)
 * Handles Registration, Login, JWT Token Storage, Server Session Verification,
 * Password Strength, and Form Validations.
 */

const Auth = {
  get API_BASE_URL() {
    return typeof BlogifyApp !== 'undefined' && typeof BlogifyApp.getApiBaseUrl === 'function'
      ? BlogifyApp.getApiBaseUrl()
      : window.location.origin;
  },
  USERS_KEY: 'blogify_users',
  SESSION_KEY: 'blogify_session',
  TOKEN_KEY: 'blogify_token',

  init() {
    this.initPasswordToggles();

    // Check if on register page
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
      this.initRegister(registerForm);
    }

    // Check if on login page
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      this.initLogin(loginForm);
    }
  },

  /**
   * Password Show / Hide Toggles
   */
  initPasswordToggles() {
    const toggles = document.querySelectorAll('.toggle-password');
    toggles.forEach(toggle => {
      toggle.addEventListener('click', () => {
        const inputId = toggle.getAttribute('data-target');
        const input = document.getElementById(inputId);
        if (input) {
          const isPassword = input.type === 'password';
          input.type = isPassword ? 'text' : 'password';
          const icon = toggle.querySelector('i');
          if (icon) {
            icon.classList.toggle('fa-eye', !isPassword);
            icon.classList.toggle('fa-eye-slash', isPassword);
          }
        }
      });
    });
  },

  /**
   * Register Page Handler
   */
  initRegister(form) {
    const passwordInput = document.getElementById('registerPassword');
    const confirmInput = document.getElementById('registerConfirmPassword');
    const strengthBars = document.querySelectorAll('.strength-bar');
    const strengthText = document.getElementById('strengthText');

    // Real-time password strength calculation
    if (passwordInput && strengthBars.length > 0) {
      passwordInput.addEventListener('input', () => {
        const val = passwordInput.value;
        const strength = this.calculatePasswordStrength(val);
        this.updateStrengthUI(strength, strengthBars, strengthText);
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      this.clearErrors();

      const name = document.getElementById('registerName').value.trim();
      const email = document.getElementById('registerEmail').value.trim().toLowerCase();
      const password = passwordInput.value;
      const confirmPassword = confirmInput.value;

      let isValid = true;

      // Validate Name
      if (name.length < 2) {
        this.showError('nameError', 'Please enter your full name (at least 2 characters).');
        isValid = false;
      }

      // Validate Email
      if (!this.isValidEmail(email)) {
        this.showError('emailError', 'Please enter a valid email address.');
        isValid = false;
      }

      // Validate Password
      if (password.length < 6) {
        this.showError('passwordError', 'Password must be at least 6 characters long.');
        isValid = false;
      }

      // Validate Confirm Password
      if (password !== confirmPassword) {
        this.showError('confirmPasswordError', 'Passwords do not match.');
        isValid = false;
      }

      if (!isValid) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating Account...';
      }

      try {
        const response = await fetch(`${this.API_BASE_URL}/api/users/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
          const errorMsg = data.message || 'Registration failed. Please try again.';
          this.showError('emailError', errorMsg);
          BlogifyApp.showToast(errorMsg, 'error');
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHtml;
          }
          return;
        }

        const userObj = this.sanitizeUser(data.user);
        if (!data.token || !userObj) {
          const errorMsg = 'Authentication token missing from server response.';
          BlogifyApp.showToast(errorMsg, 'error');
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHtml;
          }
          return;
        }

        // Store JWT token and sanitized database user fields
        this.saveAuthSession(data.token, userObj, true);

        BlogifyApp.showToast(data.message || 'Registration successful! Welcome to Blogify.', 'success');
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 1000);
      } catch (err) {
        console.error('Registration fetch error:', err);
        BlogifyApp.showToast(`Unable to connect to backend server at ${this.API_BASE_URL}.`, 'error');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      }
    });
  },

  calculatePasswordStrength(password) {
    if (!password) return { score: 0, label: 'Too short', color: '#E5E7EB' };
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10) score += 1;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    if (score <= 1) return { score: 1, label: 'Weak', color: '#EF4444' };
    if (score <= 3) return { score: 2, label: 'Medium', color: '#F59E0B' };
    return { score: 4, label: 'Strong', color: '#10B981' };
  },

  updateStrengthUI(strength, bars, labelEl) {
    bars.forEach((bar, index) => {
      if (index < strength.score) {
        bar.style.backgroundColor = strength.color;
      } else {
        bar.style.backgroundColor = 'var(--border-color)';
      }
    });

    if (labelEl) {
      labelEl.textContent = `Strength: ${strength.label}`;
      labelEl.style.color = strength.color;
    }
  },

  /**
   * Login Page Handler
   */
  initLogin(form) {
    const forgotLink = document.getElementById('forgotPasswordLink');
    if (forgotLink) {
      forgotLink.addEventListener('click', (e) => {
        e.preventDefault();
        BlogifyApp.showToast('Self-service password reset is unavailable. Please register a new account if needed.', 'info');
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      this.clearErrors();

      const email = document.getElementById('loginEmail').value.trim().toLowerCase();
      const password = document.getElementById('loginPassword').value;
      const rememberMe = document.getElementById('rememberMe') ? document.getElementById('rememberMe').checked : true;

      let isValid = true;
      if (!this.isValidEmail(email)) {
        this.showError('loginEmailError', 'Please enter a valid email address.');
        isValid = false;
      }

      if (!password) {
        this.showError('loginPasswordError', 'Please enter your password.');
        isValid = false;
      }

      if (!isValid) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing In...';
      }

      try {
        const response = await fetch(`${this.API_BASE_URL}/api/users/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
          const errorMsg = data.message || 'Invalid email or password. Please try again.';
          this.showError('loginPasswordError', errorMsg);
          BlogifyApp.showToast(errorMsg, 'error');
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHtml;
          }
          return;
        }

        const userObj = this.sanitizeUser(data.user);
        if (!data.token || !userObj) {
          const errorMsg = 'Authentication token missing from server response.';
          BlogifyApp.showToast(errorMsg, 'error');
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHtml;
          }
          return;
        }

        // Persist JWT token and sanitized user according to rememberMe preference
        this.saveAuthSession(data.token, userObj, rememberMe);

        BlogifyApp.showToast(data.message ? `${data.message}! Welcome, ${userObj.name}` : `Welcome back, ${userObj.name}!`, 'success');

        // Check for redirect url in params (allow only approved internal Blogify pages)
        const urlParams = new URLSearchParams(window.location.search);
        const redirectUrl = this.getSafeRedirectUrl(urlParams.get('redirect'));

        setTimeout(() => {
          window.location.href = redirectUrl;
        }, 900);
      } catch (err) {
        console.error('Login fetch error:', err);
        BlogifyApp.showToast(`Unable to connect to backend server at ${this.API_BASE_URL}.`, 'error');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      }
    });
  },

  /**
   * JWT & Session Helpers
   */
  sanitizeUser(rawUser) {
    if (!rawUser || typeof rawUser !== 'object') return null;

    const sanitized = {
      id: rawUser.id || rawUser._id || '',
      name: rawUser.name || '',
      email: rawUser.email || '',
      avatar: rawUser.avatar || '',
      bio: typeof rawUser.bio === 'string' ? rawUser.bio : '',
      createdAt: rawUser.createdAt || null
    };

    if (rawUser.updatedAt) {
      sanitized.updatedAt = rawUser.updatedAt;
    }

    if (sanitized.createdAt) {
      const parsedDate = new Date(sanitized.createdAt);
      if (!Number.isNaN(parsedDate.getTime())) {
        sanitized.joined = parsedDate.toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric'
        });
      }
    }

    return sanitized;
  },

  clearAuthStorage() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.SESSION_KEY);
    sessionStorage.removeItem(this.TOKEN_KEY);
    sessionStorage.removeItem(this.SESSION_KEY);
  },

  saveAuthSession(token, userObj, rememberMe = true) {
    this.clearAuthStorage();
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(this.TOKEN_KEY, token);
    storage.setItem(this.SESSION_KEY, JSON.stringify(userObj));
  },

  getToken() {
    return (
      localStorage.getItem(this.TOKEN_KEY) ||
      sessionStorage.getItem(this.TOKEN_KEY) ||
      null
    );
  },

  getAuthHeaders(extraHeaders = {}) {
    const headers = { ...extraHeaders };
    const token = this.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  },

  async verifySession() {
    const token = this.getToken();
    if (!token) {
      return null;
    }

    try {
      const response = await fetch(`${this.API_BASE_URL}/api/users/me`, {
        method: 'GET',
        headers: this.getAuthHeaders()
      });

      if (response.status === 401 || response.status === 403) {
        this.clearAuthStorage();
        return null;
      }

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      const verifiedUser = this.sanitizeUser(data.user || data);
      if (!data.success || !verifiedUser || !verifiedUser.id) {
        this.clearAuthStorage();
        return null;
      }

      const targetStorage = localStorage.getItem(this.TOKEN_KEY) ? localStorage : sessionStorage;
      targetStorage.setItem(this.SESSION_KEY, JSON.stringify(verifiedUser));
      return verifiedUser;
    } catch (err) {
      console.error('Session verification failed:', err);
      return null;
    }
  },

  getSafeRedirectUrl(rawRedirect) {
    const DEFAULT_REDIRECT = 'dashboard.html';
    if (!rawRedirect || typeof rawRedirect !== 'string') {
      return DEFAULT_REDIRECT;
    }

    const trimmed = rawRedirect.trim();
    if (
      !trimmed ||
      /[\u0000-\u001F\u007F\\]/.test(trimmed) ||
      trimmed.startsWith('//') ||
      /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ) {
      return DEFAULT_REDIRECT;
    }

    try {
      const baseHref = window.location.href;
      const baseOrigin = window.location.origin;
      const resolved = new URL(trimmed, baseHref);

      if (baseOrigin && baseOrigin !== 'null' && resolved.origin !== baseOrigin) {
        return DEFAULT_REDIRECT;
      }

      const allowedPages = new Set([
        'index.html',
        'dashboard.html',
        'create-blog.html',
        'blog-details.html'
      ]);
      const pageName = resolved.pathname.split('/').pop();
      if (!allowedPages.has(pageName)) {
        return DEFAULT_REDIRECT;
      }

      return `${pageName}${resolved.search}${resolved.hash}`;
    } catch (e) {
      return DEFAULT_REDIRECT;
    }
  },

  handleUnauthorized(options = {}) {
    const {
      redirectUrl = 'login.html',
      message = 'Your session is invalid or has expired. Please login again.',
      redirect = true
    } = options;

    this.clearAuthStorage();

    if (typeof BlogifyApp !== 'undefined' && typeof BlogifyApp.showToast === 'function' && message) {
      BlogifyApp.showToast(message, 'warning');
    }

    if (redirect) {
      const safeTarget = ['login.html', 'register.html', 'index.html'].includes(redirectUrl)
        ? redirectUrl
        : 'login.html';
      const currentPage = window.location.pathname.split('/').pop();
      if (currentPage !== 'login.html' && currentPage !== 'register.html') {
        const safeReturn = this.getSafeRedirectUrl(currentPage + window.location.search);
        const currentPath = encodeURIComponent(safeReturn);
        const separator = safeTarget.includes('?') ? '&' : '?';
        window.location.href = `${safeTarget}${separator}redirect=${currentPath}`;
      }
    }
  },

  /**
   * Helpers
   */
  getUsers() {
    return JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]');
  },

  getCurrentUser() {
    try {
      const session =
        localStorage.getItem(this.SESSION_KEY) ||
        sessionStorage.getItem(this.SESSION_KEY);
      return session ? JSON.parse(session) : null;
    } catch (e) {
      return null;
    }
  },

  async requireAuth(redirectUrl = 'login.html') {
    const token = this.getToken();
    if (!token) {
      this.handleUnauthorized({
        redirectUrl,
        message: 'Please login to access this page.'
      });
      return null;
    }

    const verifiedUser = await this.verifySession();
    if (!verifiedUser) {
      this.handleUnauthorized({
        redirectUrl,
        message: 'Session expired or invalid. Please login again.'
      });
      return null;
    }

    return verifiedUser;
  },

  isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  },

  showError(elementId, message) {
    const errorEl = document.getElementById(elementId);
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.add('show');
    }
  },

  clearErrors() {
    document.querySelectorAll('.form-error').forEach(el => {
      el.textContent = '';
      el.classList.remove('show');
    });
  }
};

// Initialize on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  Auth.init();
});