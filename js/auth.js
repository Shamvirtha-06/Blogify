/**
 * Blogify - Authentication Logic (auth.js)
 * Handles Registration, Login, Session Management, Password Strength,
 * and Form Validations with LocalStorage persistence.
 */

const Auth = {
  API_BASE_URL: 'http://localhost:5000',
  USERS_KEY: 'blogify_users',
  SESSION_KEY: 'blogify_session',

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
        // Module 02: Register via Express POST /api/users/register API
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

        // Module 02: Integration with local session so frontend UI works seamlessly
        const userObj = {
          ...data.user,
          bio: 'Blogger and creative mind at Blogify.',
          joined: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
        };
        // Explicitly ensure password is never in stored user object
        delete userObj.password;

        // Cache user session and local list
        localStorage.setItem(this.SESSION_KEY, JSON.stringify(userObj));
        const localUsers = this.getUsers();
        if (!localUsers.find(u => u.email === userObj.email)) {
          localUsers.push(userObj);
          localStorage.setItem(this.USERS_KEY, JSON.stringify(localUsers));
        }

        BlogifyApp.showToast(data.message || 'Registration successful! Welcome to Blogify.', 'success');
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 1000);
      } catch (err) {
        console.error('Registration fetch error:', err);
        BlogifyApp.showToast('Unable to connect to backend server. Ensure Express is running at http://localhost:5000', 'error');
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
    // Fill demo account button
    const fillDemoBtn = document.getElementById('fillDemoBtn');
    if (fillDemoBtn) {
      fillDemoBtn.addEventListener('click', () => {
        document.getElementById('loginEmail').value = 'demo@blogify.com';
        document.getElementById('loginPassword').value = 'password123';
        BlogifyApp.showToast('Demo credentials entered!', 'info');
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
        // Module 02: Login via Express POST /api/users/login API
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

        // Module 02: Save user session to localStorage for client-side navigation
        const userObj = {
          ...data.user,
          bio: 'Blogger and creative mind at Blogify.',
          joined: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
        };
        // Explicitly ensure password is never stored in localStorage
        delete userObj.password;

        localStorage.setItem(this.SESSION_KEY, JSON.stringify(userObj));
        BlogifyApp.showToast(data.message ? `${data.message}! Welcome, ${userObj.name}` : `Welcome back, ${userObj.name}!`, 'success');

        // Check for redirect url in params
        const urlParams = new URLSearchParams(window.location.search);
        const redirectUrl = urlParams.get('redirect') || 'dashboard.html';

        setTimeout(() => {
          window.location.href = redirectUrl;
        }, 900);
      } catch (err) {
        console.error('Login fetch error:', err);
        BlogifyApp.showToast('Unable to connect to backend server. Ensure Express is running at http://localhost:5000', 'error');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      }
    });
  },

  /**
   * Helpers
   */
  getUsers() {
    return JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]');
  },

  getCurrentUser() {
    try {
      const session = localStorage.getItem(this.SESSION_KEY);
      return session ? JSON.parse(session) : null;
    } catch (e) {
      return null;
    }
  },

  requireAuth(redirectUrl = 'login.html') {
    const user = this.getCurrentUser();
    if (!user) {
      BlogifyApp.showToast('Please login to access this page.', 'warning');
      const currentPath = encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search);
      window.location.href = `login.html?redirect=${currentPath}`;
      return null;
    }
    return user;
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
