/**
 * Blogify - Authentication Logic (auth.js)
 * Handles Registration, Login, Session Management, Password Strength,
 * and Form Validations with LocalStorage persistence.
 */

const Auth = {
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

    form.addEventListener('submit', (e) => {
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

      // Check existing email
      const users = this.getUsers();
      const existingUser = users.find(u => u.email === email);
      if (existingUser) {
        this.showError('emailError', 'This email is already registered. Please login instead.');
        BlogifyApp.showToast('Account already exists with this email!', 'error');
        return;
      }

      // Create new user
      const avatarColors = ['#7C3AED', '#EC4899', '#3B82F6', '#10B981', '#F59E0B'];
      const randomColor = avatarColors[Math.floor(Math.random() * avatarColors.length)];
      const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

      const newUser = {
        id: 'usr_' + Date.now(),
        name: name,
        email: email,
        password: password,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=7C3AED&color=ffffff&bold=true`,
        bio: 'Blogger and creative mind at Blogify.',
        joined: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      };

      users.push(newUser);
      localStorage.setItem(this.USERS_KEY, JSON.stringify(users));

      // Auto login new user
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(newUser));

      BlogifyApp.showToast('Registration successful! Welcome to Blogify.', 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1000);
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

    form.addEventListener('submit', (e) => {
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

      const users = this.getUsers();
      const user = users.find(u => u.email === email && u.password === password);

      if (!user) {
        this.showError('loginPasswordError', 'Invalid email or password. Please try again.');
        BlogifyApp.showToast('Incorrect email or password.', 'error');
        return;
      }

      // Save session
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(user));
      BlogifyApp.showToast(`Welcome back, ${user.name}!`, 'success');

      // Check for redirect url in params
      const urlParams = new URLSearchParams(window.location.search);
      const redirectUrl = urlParams.get('redirect') || 'dashboard.html';

      setTimeout(() => {
        window.location.href = redirectUrl;
      }, 900);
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
