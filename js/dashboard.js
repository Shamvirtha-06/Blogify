/**
 * Blogify - User Dashboard Logic (dashboard.js)
 * Handles user statistics, blog management (list, search, filter, edit, delete modal),
 * and user profile overview.
 */

const Dashboard = {
  API_BASE_URL: 'http://localhost:5000',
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
    // Auth Check
    this.currentUser = Auth.requireAuth();
    if (!this.currentUser) return;

    this.renderUserInfo();
    this.initFiltersAndSearch();
    this.initDeleteModal();
    this.initProfileModal();

    await this.loadBlogsFromServer();
    this.renderStats();
    this.renderBlogsTable();
  },

  async loadBlogsFromServer() {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/blogs`);
      if (response.ok) {
        const data = await response.json();
        if (data.success && Array.isArray(data.blogs)) {
          this.allBlogs = data.blogs;
          localStorage.setItem(this.STORAGE_KEYS.BLOGS, JSON.stringify(this.allBlogs));
          return;
        }
      }
    } catch (err) {
      console.warn('Failed to load dashboard blogs from server, using cached data:', err);
    }
    this.allBlogs = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BLOGS) || '[]');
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
      if (this.currentUser.avatar) {
        userAvatarEl.innerHTML = `<img src="${this.currentUser.avatar}" alt="${this.currentUser.name}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
      } else {
        userAvatarEl.textContent = this.currentUser.name.charAt(0).toUpperCase();
      }
    }
  },

  /**
   * Calculate and render statistics cards
   */
  renderStats() {
    const blogs = this.allBlogs;
    const userBlogs = blogs.filter(b => b.author && (b.author.id === this.currentUser.id || b.author.name === this.currentUser.name));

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

    const allBlogs = this.allBlogs;
    let userBlogs = allBlogs.filter(b => b.author && (b.author.id === this.currentUser.id || b.author.name === this.currentUser.name));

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

      return `
        <tr>
          <td>
            <div class="table-post-cell">
              <img src="${blog.coverImage}" alt="${BlogifyApp.escapeHtml(blog.title)}" class="table-post-img">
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
            method: 'DELETE'
          });
          if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            BlogifyApp.showToast(data.message || 'Failed to delete blog.', 'error');
            return;
          }

          this.allBlogs = this.allBlogs.filter(b => b.id !== targetId);
          localStorage.setItem(this.STORAGE_KEYS.BLOGS, JSON.stringify(this.allBlogs));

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
   * Profile Modal / View
   */
  initProfileModal() {
    const profileBtn = document.getElementById('sidebarProfileBtn');
    const profileModal = document.getElementById('profileModal');
    const closeProfileBtn = document.getElementById('closeProfileBtn');

    if (profileBtn && profileModal) {
      profileBtn.addEventListener('click', () => {
        document.getElementById('profileModalName').textContent = this.currentUser.name;
        document.getElementById('profileModalEmail').textContent = this.currentUser.email;
        document.getElementById('profileModalBio').textContent = this.currentUser.bio || 'Creative Writer';
        document.getElementById('profileModalJoined').textContent = `Member since ${this.currentUser.joined || '2026'}`;
        document.getElementById('profileModalAvatar').src = this.currentUser.avatar;

        profileModal.classList.add('show');
      });

      if (closeProfileBtn) {
        closeProfileBtn.addEventListener('click', () => {
          profileModal.classList.remove('show');
        });
      }

      profileModal.addEventListener('click', (e) => {
        if (e.target === profileModal) profileModal.classList.remove('show');
      });
    }
  }
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  Dashboard.init();
});
