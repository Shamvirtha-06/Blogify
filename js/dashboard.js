/**
 * Blogify - User Dashboard Logic (dashboard.js)
 * Handles user statistics, blog management (list, search, filter, edit, delete modal),
 * and user profile overview.
 */

const Dashboard = {
  get API_BASE_URL() {
    return typeof BlogifyApp !== 'undefined' && typeof BlogifyApp.getApiBaseUrl === 'function'
      ? BlogifyApp.getApiBaseUrl()
      : window.location.origin;
  },
  allBlogs: [],
  STORAGE_KEYS: {
    BLOGS: 'blogify_blogs',
    USERS: 'blogify_users',
    LIKES: 'blogify_likes',
    BOOKMARKS: 'blogify_bookmarks'
  },

  currentUser: null,
  currentFilter: 'all',
  searchQuery: '',
  blogToDelete: null,

  async init() {
    // Server-verified JWT Auth Check
    this.currentUser = await Auth.requireAuth();
    if (!this.currentUser) return;

    this.renderUserInfo();
    this.initFiltersAndSearch();
    this.initDeleteModal();
    this.initProfileModal();

    const loaded = await this.loadBlogsFromServer();
    if (!loaded) return;

    this.renderStats();
    this.renderBlogsTable();
  },

  async loadBlogsFromServer() {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/blogs/my`, {
        method: 'GET',
        headers: Auth.getAuthHeaders()
      });

      if (response.status === 401) {
        Auth.handleUnauthorized({
          message: 'Session expired or unauthorized. Please login again.'
        });
        return false;
      }

      if (response.status === 403) {
        BlogifyApp.showToast('You do not have permission to access these dashboard blogs.', 'error');
        this.allBlogs = [];
        return true;
      }

      if (response.ok) {
        const data = await response.json();
        if (data.success && Array.isArray(data.blogs)) {
          this.allBlogs = data.blogs;
          return true;
        }
      }

      BlogifyApp.showToast('Unable to load your blogs from the server.', 'error');
      this.allBlogs = [];
      return true;
    } catch (err) {
      console.warn('Failed to load dashboard blogs from server:', err);
      BlogifyApp.showToast('Unable to connect to backend server.', 'error');
      this.allBlogs = [];
      return true;
    }
  },

  /**
   * Render User info and dynamic greeting
   */
  renderUserInfo() {
    const greetingEl = document.getElementById('dashGreeting');
    const userNameEl = document.getElementById('dashUserName');
    const userRoleEl = document.getElementById('dashUserRole');
    const userAvatarEl = document.getElementById('dashUserAvatar');

    // Dynamic greeting based on hour
    const hour = new Date().getHours();
    let greeting = 'Good morning';
    if (hour >= 12 && hour < 17) greeting = 'Good afternoon';
    else if (hour >= 17) greeting = 'Good evening';

    if (greetingEl) greetingEl.textContent = `${greeting},`;
    if (userNameEl) userNameEl.textContent = this.currentUser.name;
    const welcomeNameEl = document.getElementById('dashWelcomeName');
    if (welcomeNameEl) welcomeNameEl.textContent = this.currentUser.name;
    if (userRoleEl) userRoleEl.textContent = this.currentUser.email;

    if (userAvatarEl) {
      const safeAvatarUrl = BlogifyApp.sanitizeImageUrl(this.currentUser.avatar);
      if (safeAvatarUrl) {
        userAvatarEl.textContent = '';
        const avatarImg = document.createElement('img');
        avatarImg.src = safeAvatarUrl;
        avatarImg.alt = this.currentUser.name || 'User';
        avatarImg.style.width = '100%';
        avatarImg.style.height = '100%';
        avatarImg.style.borderRadius = '50%';
        avatarImg.style.objectFit = 'cover';
        userAvatarEl.appendChild(avatarImg);
      } else {
        userAvatarEl.textContent = (this.currentUser.name || 'U').charAt(0).toUpperCase();
      }
    }
  },

  /**
   * Calculate and render statistics cards
   */
  renderStats() {
    const userBlogs = this.allBlogs;

    const totalBlogs = userBlogs.length;
    const publishedCount = userBlogs.filter(b => b.status === 'published').length;
    const draftsCount = userBlogs.filter(b => b.status === 'draft').length;
    const totalLikes = userBlogs.reduce((acc, curr) => acc + (curr.likesCount || 0), 0);

    const bookmarks = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BOOKMARKS) || '[]');

    const totalEl = document.getElementById('statTotalBlogs');
    const publishedEl = document.getElementById('statPublished');
    const draftsEl = document.getElementById('statDrafts');
    const likesEl = document.getElementById('statTotalLikes');
    const bookmarksEl = document.getElementById('statBookmarks');

    if (totalEl) totalEl.textContent = totalBlogs;
    if (publishedEl) publishedEl.textContent = publishedCount;
    if (draftsEl) draftsEl.textContent = draftsCount;
    if (likesEl) likesEl.textContent = totalLikes;
    if (bookmarksEl) bookmarksEl.textContent = bookmarks.length;
  },

  /**
   * Search and Filter tabs
   */
  initFiltersAndSearch() {
    const tabs = document.querySelectorAll('.dash-tab-btn');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.currentFilter = tab.getAttribute('data-status');
        this.renderBlogsTable();
      });
    });

    const searchInput = document.getElementById('dashSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.toLowerCase().trim();
        this.renderBlogsTable();
      });
    }
  },

  /**
   * Render User's blogs in table / responsive cards
   */
  renderBlogsTable() {
    const tbody = document.getElementById('userBlogsTableBody');
    const emptyState = document.getElementById('dashEmptyState');
    const tableContainer = document.getElementById('blogsTableWrapper');

    if (!tbody) return;

    let userBlogs = [...this.allBlogs];

    // Apply Filter
    if (this.currentFilter !== 'all') {
      userBlogs = userBlogs.filter(b => b.status === this.currentFilter);
    }

    // Apply Search
    if (this.searchQuery) {
      userBlogs = userBlogs.filter(b => 
        b.title.toLowerCase().includes(this.searchQuery) ||
        (b.category && b.category.toLowerCase().includes(this.searchQuery))
      );
    }

    if (userBlogs.length === 0) {
      if (tableContainer) tableContainer.style.display = 'none';
      if (emptyState) {
        emptyState.style.display = 'block';
        const emptyMsg = document.getElementById('emptyStateMessage');
        if (emptyMsg) {
          if (this.searchQuery) {
            emptyMsg.textContent = `No articles match "${this.searchQuery}".`;
          } else if (this.currentFilter === 'draft') {
            emptyMsg.textContent = 'You have no draft posts.';
          } else {
            emptyMsg.textContent = 'You haven’t published any articles yet.';
          }
        }
      }
      return;
    }

    if (tableContainer) tableContainer.style.display = 'block';
    if (emptyState) emptyState.style.display = 'none';

    tbody.innerHTML = userBlogs.map(blog => {
      const isPublished = blog.status === 'published';
      const statusBadge = isPublished
        ? `<span class="badge badge-published"><i class="fa-solid fa-circle-check"></i> Published</span>`
        : `<span class="badge badge-draft"><i class="fa-solid fa-file-pen"></i> Draft</span>`;

      const defaultCover = 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80';
      const safeCover = BlogifyApp.sanitizeImageUrl(blog.coverImage, defaultCover);

      return `
        <tr>
          <td>
            <div class="table-post-cell">
              <img src="${BlogifyApp.escapeHtml(safeCover)}" alt="${BlogifyApp.escapeHtml(blog.title)}" class="table-post-img">
              <div>
                <a href="blog-details.html?id=${blog.id}" class="table-post-title" title="${BlogifyApp.escapeHtml(blog.title)}">
                  ${BlogifyApp.escapeHtml(blog.title)}
                </a>
                <span class="table-post-date">
                  <i class="fa-regular fa-calendar"></i> ${BlogifyApp.formatDate(blog.publishedAt)}
                </span>
              </div>
            </div>
          </td>
          <td>
            <span class="badge badge-primary">${blog.category}</span>
          </td>
          <td>
            ${statusBadge}
          </td>
          <td>
            ${isPublished ? `
              <span style="font-weight:600;color:var(--text-main);font-size:0.9rem;">
                <i class="fa-solid fa-heart" style="color:#EF4444;font-size:0.85rem;margin-right:4px;"></i> ${blog.likesCount || 0}
              </span>
            ` : `
              <span style="font-size:0.82rem;color:var(--text-muted);" title="Drafts cannot receive likes until published">
                <i class="fa-solid fa-lock" style="font-size:0.75rem;margin-right:3px;"></i> Locked (Draft)
              </span>
            `}
          </td>
          <td>
            <div class="table-actions">
              ${!isPublished ? `
                <a href="create-blog.html?id=${blog.id}" class="tbl-action-btn" title="Publish Draft" style="color:var(--primary);border-color:var(--primary);">
                  <i class="fa-solid fa-paper-plane"></i>
                </a>
              ` : `
                <a href="blog-details.html?id=${blog.id}" class="tbl-action-btn" title="View Published Story">
                  <i class="fa-regular fa-eye"></i>
                </a>
              `}
              <a href="create-blog.html?id=${blog.id}" class="tbl-action-btn" title="Edit Article">
                <i class="fa-regular fa-pen-to-square"></i>
              </a>
              <button class="tbl-action-btn del-btn" data-id="${blog.id}" data-title="${BlogifyApp.escapeHtml(blog.title)}" title="Delete Article">
                <i class="fa-regular fa-trash-can"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    // Attach delete listeners
    const deleteBtns = tbody.querySelectorAll('.del-btn');
    deleteBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const title = btn.getAttribute('data-title');
        this.openDeleteModal(id, title);
      });
    });
  },

  /**
   * Delete Confirmation Modal
   */
  initDeleteModal() {
    const modal = document.getElementById('deleteConfirmModal');
    const cancelBtn = document.getElementById('cancelDeleteBtn');
    const confirmBtn = document.getElementById('confirmDeleteBtn');
    const closeBtn = document.getElementById('closeDeleteModalBtn');

    if (!modal) return;

    const closeModal = () => {
      modal.classList.remove('show');
      this.blogToDelete = null;
    };

    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    if (confirmBtn) {
      confirmBtn.addEventListener('click', async () => {
        if (!this.blogToDelete) return;

        const targetId = this.blogToDelete.id;
        try {
          const response = await fetch(`${this.API_BASE_URL}/api/blogs/${encodeURIComponent(targetId)}`, {
            method: 'DELETE',
            headers: Auth.getAuthHeaders()
          });

          if (response.status === 401) {
            closeModal();
            Auth.handleUnauthorized({
              message: 'Session expired. Please login again to delete articles.'
            });
            return;
          }

          if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            closeModal();
            BlogifyApp.showToast(
              data.message || (response.status === 403 ? 'You are not authorized to delete this blog.' : 'Failed to delete blog.'),
              'error'
            );
            return;
          }

          this.allBlogs = this.allBlogs.filter(b => b.id !== targetId);
          const cachedPublicBlogs = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BLOGS) || '[]');
          if (cachedPublicBlogs.length > 0) {
            localStorage.setItem(
              this.STORAGE_KEYS.BLOGS,
              JSON.stringify(cachedPublicBlogs.filter(b => b.id !== targetId))
            );
          }

          // Clean up stale likes, bookmarks, and comments for deleted blog
          const likes = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.LIKES) || '[]');
          localStorage.setItem(this.STORAGE_KEYS.LIKES, JSON.stringify(likes.filter(id => id !== targetId)));

          const bookmarks = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BOOKMARKS) || '[]');
          localStorage.setItem(this.STORAGE_KEYS.BOOKMARKS, JSON.stringify(bookmarks.filter(id => id !== targetId)));

          const comments = JSON.parse(localStorage.getItem('blogify_comments') || '[]');
          localStorage.setItem('blogify_comments', JSON.stringify(comments.filter(c => c.blogId !== targetId)));

          closeModal();
          this.renderStats();
          this.renderBlogsTable();
          BlogifyApp.showToast('Blog deleted successfully.', 'success');
        } catch (err) {
          console.error('Delete blog error:', err);
          BlogifyApp.showToast('Unable to connect to backend server.', 'error');
        }
      });
    }
  },

  openDeleteModal(blogId, blogTitle) {
    this.blogToDelete = { id: blogId, title: blogTitle };
    const modal = document.getElementById('deleteConfirmModal');
    const titleSpan = document.getElementById('deleteModalBlogTitle');

    if (titleSpan) titleSpan.textContent = blogTitle;
    if (modal) modal.classList.add('show');
  },

  /**
   * Profile Modal / View & Edit
   */
  populateProfileModal(user) {
    if (!user) return;

    const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'User')}&background=7C3AED&color=ffffff&bold=true`;
    const avatarUrl = BlogifyApp.sanitizeImageUrl(user.avatar, fallbackAvatar);

    const nameDisplay = document.getElementById('profileModalName');
    const emailDisplay = document.getElementById('profileModalEmail');
    const bioDisplay = document.getElementById('profileModalBio');
    const joinedDisplay = document.getElementById('profileModalJoined');
    const avatarDisplay = document.getElementById('profileModalAvatar');

    if (nameDisplay) nameDisplay.textContent = user.name || '';
    if (emailDisplay) emailDisplay.textContent = user.email || '';
    if (bioDisplay) bioDisplay.textContent = user.bio || 'Creative Writer';
    if (joinedDisplay) joinedDisplay.textContent = `Member since ${user.joined || '2026'}`;
    if (avatarDisplay) avatarDisplay.src = avatarUrl;

    const nameInput = document.getElementById('profileNameInput');
    const emailInput = document.getElementById('profileEmailInput');
    const bioInput = document.getElementById('profileBioInput');
    const avatarInput = document.getElementById('profileAvatarInput');

    if (nameInput) nameInput.value = user.name || '';
    if (emailInput) emailInput.value = user.email || '';
    if (bioInput) bioInput.value = user.bio || '';
    if (avatarInput) avatarInput.value = user.avatar || '';
  },

  clearProfileErrors() {
    ['profileNameError', 'profileBioError', 'profileAvatarError'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = '';
        el.classList.remove('show');
      }
    });
  },

  showProfileFieldError(elementId, message) {
    const el = document.getElementById(elementId);
    if (el) {
      el.textContent = message;
      el.classList.add('show');
    }
  },

  async fetchAuthenticatedProfile() {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/users/me`, {
        method: 'GET',
        headers: Auth.getAuthHeaders()
      });

      if (response.status === 401) {
        Auth.handleUnauthorized({
          message: 'Session expired. Please login again.'
        });
        return null;
      }

      if (response.status === 403) {
        BlogifyApp.showToast('You do not have permission to view this profile.', 'error');
        return null;
      }

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.user) {
          const sanitized = Auth.sanitizeUser(data.user);
          if (sanitized) {
            this.currentUser = sanitized;
            const targetStorage = localStorage.getItem(Auth.TOKEN_KEY) ? localStorage : sessionStorage;
            targetStorage.setItem(Auth.SESSION_KEY, JSON.stringify(sanitized));
            return sanitized;
          }
        }
      }
    } catch (err) {
      console.warn('Failed to refresh profile from server:', err);
    }
    return this.currentUser;
  },

  initProfileModal() {
    const profileBtn = document.getElementById('sidebarProfileBtn');
    const profileModal = document.getElementById('profileModal');
    const closeProfileBtn = document.getElementById('closeProfileBtn');
    const cancelProfileBtn = document.getElementById('cancelProfileBtn');
    const profileForm = document.getElementById('profileUpdateForm');
    const avatarInput = document.getElementById('profileAvatarInput');
    const avatarImg = document.getElementById('profileModalAvatar');

    if (!profileBtn || !profileModal) return;

    const closeModal = () => {
      profileModal.classList.remove('show');
      this.clearProfileErrors();
    };

    profileBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      this.clearProfileErrors();
      this.populateProfileModal(this.currentUser);
      profileModal.classList.add('show');

      const latestUser = await this.fetchAuthenticatedProfile();
      if (latestUser) {
        this.populateProfileModal(latestUser);
        this.renderUserInfo();
      } else {
        closeModal();
      }
    });

    if (closeProfileBtn) {
      closeProfileBtn.addEventListener('click', closeModal);
    }

    if (cancelProfileBtn) {
      cancelProfileBtn.addEventListener('click', closeModal);
    }

    profileModal.addEventListener('click', (e) => {
      if (e.target === profileModal) closeModal();
    });

    if (avatarInput && avatarImg) {
      avatarInput.addEventListener('input', () => {
        const safeUrl = BlogifyApp.sanitizeImageUrl(avatarInput.value);
        if (safeUrl) {
          avatarImg.src = safeUrl;
        } else if (!avatarInput.value.trim()) {
          const fallbackName = (document.getElementById('profileNameInput')?.value || this.currentUser?.name || 'User').trim();
          avatarImg.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(fallbackName)}&background=7C3AED&color=ffffff&bold=true`;
        }
      });
    }

    if (profileForm) {
      profileForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        this.clearProfileErrors();

        const nameInput = document.getElementById('profileNameInput');
        const bioInput = document.getElementById('profileBioInput');
        const saveBtn = document.getElementById('saveProfileBtn');

        const name = nameInput ? nameInput.value.trim() : '';
        const bio = bioInput ? bioInput.value.trim() : '';
        const avatar = avatarInput ? avatarInput.value.trim() : '';

        let isValid = true;
        if (name.length < 2) {
          this.showProfileFieldError('profileNameError', 'Name must be at least 2 characters long.');
          isValid = false;
        }
        if (bio.length > 500) {
          this.showProfileFieldError('profileBioError', 'Bio cannot exceed 500 characters.');
          isValid = false;
        }
        if (avatar && !BlogifyApp.sanitizeImageUrl(avatar)) {
          this.showProfileFieldError('profileAvatarError', 'Avatar URL must be a valid http:// or https:// URL');
          isValid = false;
        }

        if (!isValid) return;

        const originalBtnHtml = saveBtn ? saveBtn.innerHTML : '';
        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
        }

        try {
          const response = await fetch(`${this.API_BASE_URL}/api/users/profile`, {
            method: 'PUT',
            headers: Auth.getAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ name, bio, avatar })
          });

          if (response.status === 401) {
            closeModal();
            Auth.handleUnauthorized({
              message: 'Session expired. Please login again to update your profile.'
            });
            return;
          }

          const data = await response.json().catch(() => ({}));

          if (response.status === 400) {
            const errMsg = data.message || 'Please check your profile inputs and try again.';
            if (errMsg.toLowerCase().includes('name')) {
              this.showProfileFieldError('profileNameError', errMsg);
            } else if (errMsg.toLowerCase().includes('bio')) {
              this.showProfileFieldError('profileBioError', errMsg);
            } else if (errMsg.toLowerCase().includes('avatar')) {
              this.showProfileFieldError('profileAvatarError', errMsg);
            }
            BlogifyApp.showToast(errMsg, 'error');
            return;
          }

          if (response.status === 403) {
            BlogifyApp.showToast('You do not have permission to update this profile.', 'error');
            return;
          }

          if (!response.ok || !data.success || !data.user) {
            BlogifyApp.showToast(data.message || 'Failed to update profile.', 'error');
            return;
          }

          const updatedUser = Auth.sanitizeUser(data.user) || {
            ...this.currentUser,
            name: data.user.name,
            bio: data.user.bio,
            avatar: data.user.avatar
          };

          this.currentUser = updatedUser;
          const targetStorage = localStorage.getItem(Auth.TOKEN_KEY) ? localStorage : sessionStorage;
          targetStorage.setItem(Auth.SESSION_KEY, JSON.stringify(updatedUser));

          this.renderUserInfo();
          this.populateProfileModal(updatedUser);
          closeModal();
          BlogifyApp.showToast(data.message || 'Profile updated successfully!', 'success');
        } catch (err) {
          console.error('Profile update error:', err);
          BlogifyApp.showToast('Unable to connect to backend server.', 'error');
        } finally {
          if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = originalBtnHtml;
          }
        }
      });
    }
  }
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  Dashboard.init();
});
