/**
 * Blogify - Personal Blogging Platform
 * Core Script: Global utilities, theme manager, storage initialization,
 * and Homepage (index.html) logic.
 */

// Global App Namespace
const BlogifyApp = {
  getApiBaseUrl() {
    if (typeof window === 'undefined' || !window.location) {
      return 'http://localhost:5000';
    }
    const { protocol, hostname, port, origin } = window.location;
    if (protocol === 'file:') {
      return 'http://localhost:5000';
    }
    const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';
    if (isLocalHost && port && port !== '5000') {
      return 'http://localhost:5000';
    }
    return origin;
  },

  get API_BASE_URL() {
    return this.getApiBaseUrl();
  },
  // Storage Keys
  STORAGE_KEYS: {
    BLOGS: 'blogify_blogs',
    USERS: 'blogify_users',
    SESSION: 'blogify_session',
    TOKEN: 'blogify_token',
    LIKES: 'blogify_likes',
    BOOKMARKS: 'blogify_bookmarks',
    COMMENTS: 'blogify_comments',
    THEME: 'blogify_theme'
  },

  /**
   * Initialize Global Features
   */
  init() {
    this.initTheme();
    this.initStorage();
    this.renderNavAuth();
    this.initMobileMenu();
    this.initGlobalEvents();

    // If on homepage, initialize home features
    if (document.getElementById('latestBlogsGrid')) {
      this.initHomePage();
    }
  },

  /**
   * Theme Management (Light / Dark Mode)
   */
  initTheme() {
    const savedTheme = localStorage.getItem(this.STORAGE_KEYS.THEME) || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    this.updateThemeIcon(savedTheme);

    const themeToggleBtn = document.getElementById('themeToggleBtn');
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem(this.STORAGE_KEYS.THEME, newTheme);
        this.updateThemeIcon(newTheme);
        this.showToast(`Switched to ${newTheme} mode`, 'info');
      });
    }
  },

  updateThemeIcon(theme) {
    const themeIcon = document.getElementById('themeIcon');
    if (themeIcon) {
      if (theme === 'dark') {
        themeIcon.className = 'fa-solid fa-sun';
      } else {
        themeIcon.className = 'fa-solid fa-moon';
      }
    }
  },

  /**
   * Toast Notifications System
   */
  showToast(message, type = 'info', duration = 3500) {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let iconClass = 'fa-circle-info';
    if (type === 'success') iconClass = 'fa-circle-check';
    if (type === 'error') iconClass = 'fa-circle-exclamation';
    if (type === 'warning') iconClass = 'fa-triangle-exclamation';

    toast.innerHTML = `
      <i class="fa-solid ${iconClass} toast-icon"></i>
      <span class="toast-message">${message}</span>
      <button class="toast-close" aria-label="Close Toast">
        <i class="fa-solid fa-xmark"></i>
      </button>
      <div class="toast-progress"></div>
    `;

    container.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    const closeBtn = toast.querySelector('.toast-close');
    const dismiss = () => {
      toast.classList.remove('show');
      setTimeout(() => {
        if (toast.parentElement) toast.parentElement.removeChild(toast);
      }, 300);
    };

    closeBtn.addEventListener('click', dismiss);
    setTimeout(dismiss, duration);
  },

  /**
   * Storage Initialization with Rich Demo Data
   */
  initStorage() {
    // Module 03: User accounts and blogs are stored in MongoDB.
    // Clear any legacy local user cache so credentials are never kept client-side.
    localStorage.removeItem(this.STORAGE_KEYS.USERS);

    if (!localStorage.getItem(this.STORAGE_KEYS.LIKES)) {
      localStorage.setItem(this.STORAGE_KEYS.LIKES, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.STORAGE_KEYS.BOOKMARKS)) {
      localStorage.setItem(this.STORAGE_KEYS.BOOKMARKS, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.STORAGE_KEYS.COMMENTS)) {
      localStorage.setItem(this.STORAGE_KEYS.COMMENTS, JSON.stringify([]));
    }
  },

  /**
   * Check Auth Status and Render Navigation Links
   */
  getCurrentUser() {
    try {
      const hasToken =
        typeof Auth !== 'undefined' && typeof Auth.getToken === 'function'
          ? Boolean(Auth.getToken())
          : Boolean(
              localStorage.getItem(this.STORAGE_KEYS.TOKEN) ||
                sessionStorage.getItem(this.STORAGE_KEYS.TOKEN)
            );
      if (!hasToken) {
        return null;
      }

      const session =
        localStorage.getItem(this.STORAGE_KEYS.SESSION) ||
        sessionStorage.getItem(this.STORAGE_KEYS.SESSION);
      return session ? JSON.parse(session) : null;
    } catch (e) {
      return null;
    }
  },

  applyNavUserState(user) {
    const guestActions = document.getElementById('navGuestActions');
    const userActions = document.getElementById('navUserActions');
    const navDashboardLink = document.getElementById('navDashboardLink');
    const navLinks = document.getElementById('navLinks');

    if (navLinks) {
      navLinks.classList.toggle('is-authenticated', Boolean(user));
    }

    if (user) {
      if (guestActions) guestActions.style.display = 'none';
      if (userActions) userActions.style.display = 'flex';
      if (navDashboardLink) navDashboardLink.style.display = 'inline-block';

      const navUserName = document.getElementById('navUserName');
      const navUserAvatar = document.getElementById('navUserAvatar');
      if (navUserName && user.name) navUserName.textContent = user.name.split(' ')[0];
      if (navUserAvatar) {
        if (user.avatar) {
          navUserAvatar.innerHTML = `<img src="${user.avatar}" alt="${this.escapeHtml(user.name)}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
        } else if (user.name) {
          navUserAvatar.textContent = user.name.charAt(0).toUpperCase();
        }
      }
    } else {
      if (guestActions) guestActions.style.display = 'flex';
      if (userActions) userActions.style.display = 'none';
      if (navDashboardLink) navDashboardLink.style.display = 'none';
    }
  },

  async renderNavAuth() {
    const cachedUser = this.getCurrentUser();
    this.applyNavUserState(cachedUser);

    // Dropdown toggle (bind once)
    const userMenuBtn = document.getElementById('userMenuBtn');
    const userDropdown = document.getElementById('userDropdown');
    if (userMenuBtn && userDropdown && !userMenuBtn.dataset.navBound) {
      userMenuBtn.dataset.navBound = 'true';
      userMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        userDropdown.classList.toggle('show');
      });

      document.addEventListener('click', (e) => {
        if (!userMenuBtn.contains(e.target)) {
          userDropdown.classList.remove('show');
        }
      });
    }

    // Logout handler (bind once across navbar and dashboard sidebar triggers)
    const logoutBtns = document.querySelectorAll('.logout-trigger');
    logoutBtns.forEach(btn => {
      if (!btn.dataset.logoutBound) {
        btn.dataset.logoutBound = 'true';
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          this.logout();
        });
      }
    });

    // Verify JWT with backend so cached session alone is never treated as proof of validity
    if (
      typeof Auth !== 'undefined' &&
      typeof Auth.getToken === 'function' &&
      typeof Auth.verifySession === 'function' &&
      Auth.getToken()
    ) {
      const verifiedUser = await Auth.verifySession();
      if (verifiedUser) {
        this.applyNavUserState(verifiedUser);
      } else if (!Auth.getToken()) {
        this.applyNavUserState(null);
      }
    }
  },

  logout() {
    const keysToClear = [
      this.STORAGE_KEYS.TOKEN,
      this.STORAGE_KEYS.SESSION,
      this.STORAGE_KEYS.BLOGS,
      this.STORAGE_KEYS.LIKES,
      this.STORAGE_KEYS.BOOKMARKS,
      this.STORAGE_KEYS.COMMENTS
    ];

    keysToClear.forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });

    if (typeof Auth !== 'undefined' && typeof Auth.clearAuthStorage === 'function') {
      Auth.clearAuthStorage();
    }

    this.showToast('You have been logged out successfully.', 'success');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 800);
  },

  /**
   * Mobile Menu Drawer Toggle
   */
  initMobileMenu() {
    const mobileBtn = document.getElementById('mobileMenuToggle');
    const navLinks = document.getElementById('navLinks');
    if (mobileBtn && navLinks) {
      const setMenuOpen = (isOpen) => {
        navLinks.classList.toggle('open', isOpen);
        const icon = mobileBtn.querySelector('i');
        if (icon) {
          icon.classList.toggle('fa-bars', !isOpen);
          icon.classList.toggle('fa-xmark', isOpen);
        }
      };

      mobileBtn.addEventListener('click', () => {
        setMenuOpen(!navLinks.classList.contains('open'));
      });

      navLinks.addEventListener('click', (e) => {
        if (e.target.closest('a')) {
          setMenuOpen(false);
        }
      });
    }
  },

  /**
   * Global Helpers
   */
  calculateReadingTime(text) {
    if (!text) return '1 min read';
    const wordsPerMinute = 200;
    const words = text.trim().split(/\s+/).length;
    const minutes = Math.ceil(words / wordsPerMinute);
    return `${minutes} min read`;
  },

  formatDate(dateStr) {
    if (!dateStr) return 'Recently';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  },

  escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  initGlobalEvents() {
    // Like button handler delegation
    document.addEventListener('click', (e) => {
      const likeBtn = e.target.closest('.like-blog-btn');
      if (likeBtn) {
        e.preventDefault();
        e.stopPropagation();
        const blogId = likeBtn.getAttribute('data-id');
        this.toggleLike(blogId, likeBtn);
      }

      const bookmarkBtn = e.target.closest('.bookmark-blog-btn');
      if (bookmarkBtn) {
        e.preventDefault();
        e.stopPropagation();
        const blogId = bookmarkBtn.getAttribute('data-id');
        this.toggleBookmark(blogId, bookmarkBtn);
      }
    });
  },

  toggleLike(blogId, buttonEl) {
    const likes = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.LIKES) || '[]');
    const blogs = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BLOGS) || '[]');
    const blog = blogs.find(b => b.id === blogId);
    if (!blog) return;

    // A draft should be likeable only after publishing
    if (blog.status === 'draft') {
      this.showToast('Draft articles cannot be liked. Please publish the article first!', 'warning');
      return;
    }

    const index = likes.indexOf(blogId);
    let isLiked = false;

    if (index > -1) {
      likes.splice(index, 1);
      blog.likesCount = Math.max(0, (blog.likesCount || 0) - 1);
      this.showToast('Unliked article', 'info');
    } else {
      likes.push(blogId);
      blog.likesCount = (blog.likesCount || 0) + 1;
      isLiked = true;
      this.showToast('Added to your liked blogs!', 'success');
    }

    localStorage.setItem(this.STORAGE_KEYS.LIKES, JSON.stringify(likes));
    localStorage.setItem(this.STORAGE_KEYS.BLOGS, JSON.stringify(blogs));

    fetch(`${this.API_BASE_URL}/api/blogs/${encodeURIComponent(blogId)}/like`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: isLiked ? 'like' : 'unlike' })
    }).catch((err) => console.warn('Failed to sync like with server:', err));

    // Update target button
    if (buttonEl) {
      buttonEl.classList.toggle('active-like', isLiked);
      const countSpan = buttonEl.querySelector('.like-count');
      if (countSpan) countSpan.textContent = blog.likesCount;
      const icon = buttonEl.querySelector('i');
      if (icon) {
        icon.className = isLiked ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
      }
    }
  },

  toggleBookmark(blogId, buttonEl) {
    const bookmarks = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BOOKMARKS) || '[]');
    const blogs = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BLOGS) || '[]');
    const blog = blogs.find(b => b.id === blogId);
    if (!blog) return;

    // A draft should be bookmarkable only after publishing
    if (blog.status === 'draft') {
      this.showToast('Draft articles cannot be bookmarked until published!', 'warning');
      return;
    }

    const index = bookmarks.indexOf(blogId);
    let isBookmarked = false;

    if (index > -1) {
      bookmarks.splice(index, 1);
      this.showToast('Removed from bookmarks', 'info');
    } else {
      bookmarks.push(blogId);
      isBookmarked = true;
      this.showToast('Article saved to your bookmarks!', 'success');
    }

    localStorage.setItem(this.STORAGE_KEYS.BOOKMARKS, JSON.stringify(bookmarks));

    if (buttonEl) {
      buttonEl.classList.toggle('active-bookmark', isBookmarked);
      const icon = buttonEl.querySelector('i');
      if (icon) {
        icon.className = isBookmarked ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark';
      }
    }
  },

  /**
   * Home Page Specific Logic
   * Module 02: Fetches dynamic blogs from GET http://localhost:5000/api/blogs
   */
  async initHomePage() {
    let currentCategory = 'All';
    let searchQuery = '';
    let blogsList = [];

    const featuredContainer = document.getElementById('featuredBlogContainer');
    const grid = document.getElementById('latestBlogsGrid');
    const countEl = document.getElementById('blogsCountBadge');

    // 1. Initial Loading Skeleton State
    if (grid) {
      grid.innerHTML = `
        <div class="loading-state" style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem;">
          <i class="fa-solid fa-spinner fa-spin" style="font-size: 2.2rem; color: var(--primary);"></i>
          <p style="margin-top: 1rem; color: var(--text-muted); font-size: 1rem;">Loading articles from server...</p>
        </div>
      `;
    }
    if (featuredContainer) {
      featuredContainer.innerHTML = `
        <div style="text-align: center; padding: 3rem 1rem; background: var(--bg-surface); border-radius: var(--radius-xl); border: 1px dashed var(--border-color);">
          <i class="fa-solid fa-spinner fa-spin" style="font-size: 1.8rem; color: var(--primary);"></i>
          <p style="margin-top: 0.75rem; color: var(--text-muted);">Loading featured story...</p>
        </div>
      `;
    }

    // 2. Fetch published blogs from backend API (GET /api/blogs?status=published)
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/blogs?status=published`);
      if (response.ok) {
        const data = await response.json();
        if (data.success && Array.isArray(data.blogs)) {
          // Normalize blogs returned from MongoDB
          blogsList = data.blogs.map(b => ({
            ...b,
            status: b.status || 'published',
            publishedAt: b.publishedAt || b.createdAt || new Date().toISOString(),
            likesCount: typeof b.likesCount === 'number' ? b.likesCount : 0,
            readingTime: b.readingTime || this.calculateReadingTime(b.content || '')
          }));

          // Cache latest database snapshot for offline fallback
          localStorage.setItem(this.STORAGE_KEYS.BLOGS, JSON.stringify(blogsList));
        } else {
          blogsList = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BLOGS) || '[]');
        }
      } else {
        blogsList = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BLOGS) || '[]');
        this.showToast('Could not load server blogs. Displaying cached articles.', 'warning');
      }
    } catch (err) {
      console.warn('API fetch failed, falling back to local storage:', err);
      blogsList = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BLOGS) || '[]');
    }

    const render = () => {
      const publishedBlogs = blogsList.filter(b => b.status === 'published');
      const likes = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.LIKES) || '[]');
      const bookmarks = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BOOKMARKS) || '[]');

      // 1. Featured Post (first published or specific)
      const featuredPost = publishedBlogs[0];
      if (featuredContainer && featuredPost) {
        const isLiked = likes.includes(featuredPost.id);
        const isBookmarked = bookmarks.includes(featuredPost.id);

        featuredContainer.innerHTML = `
          <div class="featured-card">
            <div class="featured-image-wrapper">
              <img src="${featuredPost.coverImage}" alt="${this.escapeHtml(featuredPost.title)}" class="featured-image">
            </div>
            <div class="featured-content">
              <div class="featured-meta">
                <span class="badge badge-primary">${featuredPost.category}</span>
                <span><i class="fa-regular fa-calendar"></i> ${this.formatDate(featuredPost.publishedAt)}</span>
                <span><i class="fa-regular fa-clock"></i> ${featuredPost.readingTime || '5 min read'}</span>
              </div>
              <h2 class="featured-title">
                <a href="blog-details.html?id=${featuredPost.id}">${this.escapeHtml(featuredPost.title)}</a>
              </h2>
              <p class="featured-excerpt">${this.escapeHtml(featuredPost.description)}</p>
              <div class="featured-author-row">
                <div class="author-info">
                  <img src="${featuredPost.author ? featuredPost.author.avatar : 'https://ui-avatars.com/api/?name=Author'}" alt="${this.escapeHtml(featuredPost.author ? featuredPost.author.name : 'Author')}" class="author-img">
                  <div>
                    <h5 class="author-name">${this.escapeHtml(featuredPost.author ? featuredPost.author.name : 'Author')}</h5>
                    <span class="author-role">${this.escapeHtml((featuredPost.author && featuredPost.author.role) ? featuredPost.author.role : 'Author')}</span>
                  </div>
                </div>
                <div class="blog-card-actions">
                  <button class="action-btn like-blog-btn ${isLiked ? 'active-like' : ''}" data-id="${featuredPost.id}" title="Like Article">
                    <i class="${isLiked ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
                    <span class="like-count" style="font-size:0.8rem;margin-left:4px;">${featuredPost.likesCount || 0}</span>
                  </button>
                  <button class="action-btn bookmark-blog-btn ${isBookmarked ? 'active-bookmark' : ''}" data-id="${featuredPost.id}" title="Bookmark Article">
                    <i class="${isBookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
                  </button>
                  <a href="blog-details.html?id=${featuredPost.id}" class="btn btn-primary btn-sm">Read Story <i class="fa-solid fa-arrow-right"></i></a>
                </div>
              </div>
            </div>
          </div>
        `;
      } else if (featuredContainer) {
        featuredContainer.innerHTML = '';
      }

      // 2. Filter Latest Blogs
      let filtered = publishedBlogs;
      if (currentCategory !== 'All') {
        filtered = filtered.filter(b => b.category && b.category.toLowerCase() === currentCategory.toLowerCase());
      }
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        filtered = filtered.filter(b => 
          (b.title && b.title.toLowerCase().includes(q)) ||
          (b.description && b.description.toLowerCase().includes(q)) ||
          (b.tags && b.tags.some(t => t.toLowerCase().includes(q)))
        );
      }

      // 3. Render Latest Grid
      if (countEl) countEl.textContent = `${filtered.length} Articles`;

      if (grid) {
        if (filtered.length === 0) {
          grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
              <div class="empty-icon"><i class="fa-solid fa-magnifying-glass"></i></div>
              <h3>No Articles Found</h3>
              <p>We couldn't find any articles matching your search or category filter. Try clearing your filters or searching with different keywords.</p>
              <button class="btn btn-outline" id="clearFiltersBtn"><i class="fa-solid fa-rotate-left"></i> Reset Filters</button>
            </div>
          `;
          const resetBtn = document.getElementById('clearFiltersBtn');
          if (resetBtn) {
            resetBtn.addEventListener('click', () => {
              currentCategory = 'All';
              searchQuery = '';
              const searchInput = document.getElementById('homeSearchInput');
              if (searchInput) searchInput.value = '';
              document.querySelectorAll('.category-pill').forEach(p => {
                p.classList.toggle('active', p.getAttribute('data-category') === 'All');
              });
              render();
            });
          }
          return;
        }

        grid.innerHTML = filtered.map(blog => {
          const isLiked = likes.includes(blog.id);
          const isBookmarked = bookmarks.includes(blog.id);

          return `
            <article class="blog-card">
              <div class="blog-card-img-wrap">
                <img src="${blog.coverImage}" alt="${this.escapeHtml(blog.title)}" class="blog-card-img" loading="lazy">
                <span class="badge badge-primary blog-card-badge">${blog.category}</span>
              </div>
              <div class="blog-card-body">
                <div class="blog-card-meta">
                  <span><i class="fa-regular fa-calendar"></i> ${this.formatDate(blog.publishedAt)}</span>
                  <span>•</span>
                  <span><i class="fa-regular fa-clock"></i> ${blog.readingTime || '4 min read'}</span>
                </div>
                <h3 class="blog-card-title">
                  <a href="blog-details.html?id=${blog.id}">${this.escapeHtml(blog.title)}</a>
                </h3>
                <p class="blog-card-desc">${this.escapeHtml(blog.description)}</p>
                <div class="blog-card-footer">
                  <div class="author-info">
                    <img src="${blog.author ? blog.author.avatar : 'https://ui-avatars.com/api/?name=Author'}" alt="${this.escapeHtml(blog.author ? blog.author.name : 'Author')}" class="author-img" style="width:34px;height:34px;">
                    <div>
                      <h6 class="author-name" style="font-size:0.85rem;">${this.escapeHtml(blog.author ? blog.author.name : 'Author')}</h6>
                    </div>
                  </div>
                  <div class="blog-card-actions">
                    <button class="action-btn like-blog-btn ${isLiked ? 'active-like' : ''}" data-id="${blog.id}" title="Like">
                      <i class="${isLiked ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
                      <span class="like-count" style="font-size:0.75rem;margin-left:3px;">${blog.likesCount || 0}</span>
                    </button>
                    <button class="action-btn bookmark-blog-btn ${isBookmarked ? 'active-bookmark' : ''}" data-id="${blog.id}" title="Bookmark">
                      <i class="${isBookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
                    </button>
                    <a href="blog-details.html?id=${blog.id}" class="action-btn" title="Read Article">
                      <i class="fa-solid fa-arrow-up-right-from-square"></i>
                    </a>
                  </div>
                </div>
              </div>
            </article>
          `;
        }).join('');
      }
    };

    // Category pills click handler
    const pills = document.querySelectorAll('.category-pill');
    pills.forEach(pill => {
      pill.addEventListener('click', () => {
        pills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        currentCategory = pill.getAttribute('data-category');
        render();
      });
    });

    // Search bar input handler
    const searchInput = document.getElementById('homeSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        render();
      });
    }

    // Initial render
    render();
  }
};

// Auto-run on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  BlogifyApp.init();
});
