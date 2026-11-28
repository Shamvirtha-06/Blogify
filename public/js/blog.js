/**
 * Blogify - Blog Creation, Editing, Details & Interaction Logic (blog.js)
 */

const BlogModule = {
  get API_BASE_URL() {
    return typeof BlogifyApp !== 'undefined' && typeof BlogifyApp.getApiBaseUrl === 'function'
      ? BlogifyApp.getApiBaseUrl()
      : window.location.origin;
  },
  STORAGE_KEYS: {
    BLOGS: 'blogify_blogs',
    COMMENTS: 'blogify_comments',
    LIKES: 'blogify_likes',
    BOOKMARKS: 'blogify_bookmarks'
  },

  init() {
    // Check if on create/edit blog page
    const blogForm = document.getElementById('blogEditorForm');
    if (blogForm) {
      this.initBlogEditor(blogForm);
    }

    // Check if on blog details page
    const blogDetailContainer = document.getElementById('blogDetailContainer');
    if (blogDetailContainer) {
      this.initBlogDetails();
    }
  },

  /**
   * =========================================================================
   * CREATE & EDIT BLOG LOGIC (create-blog.html)
   * =========================================================================
   */
  async initBlogEditor(form) {
    const user = await Auth.requireAuth();
    if (!user) return;

    const urlParams = new URLSearchParams(window.location.search);
    const editBlogId = urlParams.get('id');

    const titleInput = document.getElementById('blogTitle');
    const categorySelect = document.getElementById('blogCategory');
    const descInput = document.getElementById('blogDescription');
    const imageInput = document.getElementById('blogCoverImage');
    const contentInput = document.getElementById('blogContent');
    const tagsInput = document.getElementById('blogTags');

    const imagePreviewWrap = document.getElementById('imagePreviewWrap');
    const imagePreviewImg = document.getElementById('imagePreviewImg');
    const imagePlaceholder = document.getElementById('imagePreviewPlaceholder');

    const wordCountSpan = document.getElementById('editorWordCount');
    const readingTimeSpan = document.getElementById('editorReadingTime');
    const pageHeaderTitle = document.getElementById('editorPageTitle');
    const submitPublishBtn = document.getElementById('publishBtn');
    const draftBtn = document.getElementById('saveDraftBtn');

    // 1. Check if in EDIT MODE
    let editingBlog = null;
    if (editBlogId) {
      let apiChecked = false;
      try {
        const res = await fetch(`${this.API_BASE_URL}/api/blogs/${encodeURIComponent(editBlogId)}`, {
          method: 'GET',
          headers: Auth.getAuthHeaders()
        });
        apiChecked = true;

        if (res.status === 401) {
          Auth.handleUnauthorized({
            message: 'Session expired. Please login again to edit this article.'
          });
          return;
        }

        if (res.status === 403) {
          this.renderEditorAccessDenied(form);
          return;
        }

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.blog) editingBlog = data.blog;
        }
      } catch (err) {
        console.warn('Failed to fetch blog for editing from server:', err);
      }

      // Only fall back to local cache if server was unreachable
      if (!editingBlog && !apiChecked) {
        const blogs = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BLOGS) || '[]');
        editingBlog = blogs.find(b => b.id === editBlogId);
      }

      if (!editingBlog) {
        BlogifyApp.showToast('Blog post not found or invalid ID.', 'error');
        const editorCard = form.closest('.editor-card');
        if (editorCard) {
          editorCard.innerHTML = `
            <div class="empty-state" style="padding: 4rem 1.5rem;">
              <div class="empty-icon"><i class="fa-solid fa-file-circle-question"></i></div>
              <h2>Article Not Found</h2>
              <p>The blog post you tried to edit does not exist or may have been deleted.</p>
              <div style="display: flex; gap: 0.75rem; justify-content: center; margin-top: 1.25rem; flex-wrap: wrap;">
                <a href="dashboard.html" class="btn btn-primary">
                  <i class="fa-solid fa-gauge-high"></i> Back to Dashboard
                </a>
                <a href="index.html" class="btn btn-outline">
                  <i class="fa-solid fa-house"></i> Go Home
                </a>
              </div>
            </div>
          `;
        }
        return;
      }

      if (editingBlog.author && editingBlog.author.id && editingBlog.author.id !== user.id) {
        this.renderEditorAccessDenied(form);
        return;
      }

      if (editingBlog) {
        if (pageHeaderTitle) pageHeaderTitle.textContent = 'Edit Blog Post';
        if (submitPublishBtn) submitPublishBtn.innerHTML = '<i class="fa-solid fa-check"></i> Update & Publish';
        if (draftBtn) draftBtn.innerHTML = '<i class="fa-regular fa-file-lines"></i> Update as Draft';
        document.title = 'Edit Blog – Blogify';

        // Prepopulate form
        titleInput.value = editingBlog.title || '';
        categorySelect.value = editingBlog.category || 'Technology';
        descInput.value = editingBlog.description || '';
        imageInput.value = editingBlog.coverImage || '';
        contentInput.value = editingBlog.content || '';
        tagsInput.value = (editingBlog.tags || []).join(', ');

        const safeEditingCover = BlogifyApp.sanitizeImageUrl(editingBlog.coverImage);
        if (safeEditingCover) {
          imagePreviewImg.src = safeEditingCover;
          imagePreviewImg.style.display = 'block';
          if (imagePlaceholder) imagePlaceholder.style.display = 'none';
        }
      }
    }

    // 2. Image URL live preview
    const updateImagePreview = (url) => {
      const safePreviewUrl = BlogifyApp.sanitizeImageUrl(url);
      if (safePreviewUrl) {
        imagePreviewImg.src = safePreviewUrl;
        imagePreviewImg.onload = () => {
          imagePreviewImg.style.display = 'block';
          if (imagePlaceholder) imagePlaceholder.style.display = 'none';
        };
        imagePreviewImg.onerror = () => {
          imagePreviewImg.style.display = 'none';
          if (imagePlaceholder) imagePlaceholder.style.display = 'block';
        };
      } else {
        imagePreviewImg.src = '';
        imagePreviewImg.style.display = 'none';
        if (imagePlaceholder) imagePlaceholder.style.display = 'block';
      }
    };

    imageInput.addEventListener('input', (e) => updateImagePreview(e.target.value));

    // Preset Image Buttons handler
    const presetBtns = document.querySelectorAll('.preset-btn[data-img]');
    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const url = btn.getAttribute('data-img');
        imageInput.value = url;
        updateImagePreview(url);
        BlogifyApp.showToast(`Applied ${btn.textContent.trim()} cover image!`, 'info');
      });
    });

    const clearCoverBtn = document.getElementById('clearCoverImageBtn');
    if (clearCoverBtn) {
      clearCoverBtn.addEventListener('click', () => {
        imageInput.value = '';
        updateImagePreview('');
        BlogifyApp.showToast('Cover image cleared (default cover will be used on save).', 'info');
      });
    }

    // 3. Word Count and Reading Time calculation
    const updateStats = () => {
      const text = contentInput.value.trim();
      const words = text ? text.split(/\s+/).length : 0;
      if (wordCountSpan) wordCountSpan.textContent = `${words} words`;
      const time = BlogifyApp.calculateReadingTime(text);
      if (readingTimeSpan) readingTimeSpan.textContent = time;
    };
    contentInput.addEventListener('input', updateStats);
    updateStats();

    // 4. Formatting Toolbar actions
    const toolBtns = document.querySelectorAll('.tool-btn');
    toolBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-action');
        this.applyEditorFormatting(contentInput, action);
        updateStats();
      });
    });

    // 5. Live Preview Modal
    const previewBtn = document.getElementById('previewBlogBtn');
    const previewModal = document.getElementById('previewModal');
    const closePreviewBtn = document.getElementById('closePreviewBtn');
    const continueEditingBtn = document.getElementById('continueEditingPreviewBtn');

    if (previewBtn && previewModal) {
      previewBtn.addEventListener('click', () => {
        const title = titleInput.value.trim() || 'Untitled Article';
        const category = categorySelect.value;
        const defaultPreviewCover = 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80';
        const coverImg = BlogifyApp.sanitizeImageUrl(imageInput.value, defaultPreviewCover);
        const content = contentInput.value.trim() || '*No content written yet.*';
        const formattedHtml = this.formatMarkdown(content);

        document.getElementById('previewTitle').textContent = title;
        document.getElementById('previewCategory').textContent = category;
        document.getElementById('previewImage').src = coverImg;
        document.getElementById('previewContent').innerHTML = formattedHtml;

        previewModal.classList.add('show');
      });

      if (closePreviewBtn) {
        closePreviewBtn.addEventListener('click', () => {
          previewModal.classList.remove('show');
        });
      }

      if (continueEditingBtn) {
        continueEditingBtn.addEventListener('click', () => {
          previewModal.classList.remove('show');
        });
      }

      previewModal.addEventListener('click', (e) => {
        if (e.target === previewModal) {
          previewModal.classList.remove('show');
        }
      });
    }

    // 6. Save Function (Draft or Published)
    const saveBlog = async (status) => {
      const title = titleInput.value.trim();
      const category = categorySelect.value;
      const description = descInput.value.trim();
      const content = contentInput.value.trim();
      let coverImage = imageInput.value.trim();
      const tags = tagsInput.value.split(',').map(t => t.trim()).filter(Boolean);

      // Validation
      if (!title) {
        BlogifyApp.showToast('Please provide a blog title.', 'warning');
        titleInput.focus();
        return;
      }
      if (!description) {
        BlogifyApp.showToast('Please provide a short description.', 'warning');
        descInput.focus();
        return;
      }
      if (!content) {
        BlogifyApp.showToast('Blog content cannot be empty.', 'warning');
        contentInput.focus();
        return;
      }
      if (coverImage) {
        const validatedCover = BlogifyApp.sanitizeImageUrl(coverImage);
        if (!validatedCover) {
          BlogifyApp.showToast('Cover image URL must be a valid http:// or https:// URL.', 'warning');
          imageInput.focus();
          return;
        }
        coverImage = validatedCover;
      } else if (!editingBlog) {
        // Fallback image for new blogs; in edit mode empty string resets to default on backend
        coverImage = 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80';
      }

      const blogs = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BLOGS) || '[]');
      const readingTime = BlogifyApp.calculateReadingTime(content);

      if (editingBlog) {
        const activeBtn = status === 'published' ? submitPublishBtn : draftBtn;
        const originalBtnText = activeBtn ? activeBtn.innerHTML : '';
        if (activeBtn) {
          activeBtn.disabled = true;
          activeBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Updating...';
        }

        try {
          const response = await fetch(`${BlogModule.API_BASE_URL}/api/blogs/${encodeURIComponent(editingBlog.id)}`, {
            method: 'PUT',
            headers: Auth.getAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              title,
              category,
              description,
              coverImage,
              content,
              tags: tags.length > 0 ? tags : [category],
              status,
              readingTime
            })
          });

          if (response.status === 401) {
            Auth.handleUnauthorized({
              message: 'Session expired. Please login again to update this article.'
            });
            return;
          }

          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            const errMsg =
              response.status === 403
                ? 'You do not have permission to update this article.'
                : data.message || 'Failed to update blog.';
            BlogifyApp.showToast(errMsg, 'error');
            if (activeBtn) {
              activeBtn.disabled = false;
              activeBtn.innerHTML = originalBtnText;
            }
            return;
          }

          const index = blogs.findIndex(b => b.id === editingBlog.id);
          if (index > -1) blogs[index] = data.blog;
          else blogs.unshift(data.blog);
          localStorage.setItem(this.STORAGE_KEYS.BLOGS, JSON.stringify(blogs));

          BlogifyApp.showToast(`Blog ${status === 'published' ? 'published' : 'saved as draft'} successfully!`, 'success');
          setTimeout(() => {
            window.location.href = 'dashboard.html';
          }, 900);
        } catch (err) {
          console.error('Update blog fetch error:', err);
          BlogifyApp.showToast('Unable to connect to backend server.', 'error');
          if (activeBtn) {
            activeBtn.disabled = false;
            activeBtn.innerHTML = originalBtnText;
          }
        }
      } else {
        // Module 03: Create new blog in MongoDB via POST /api/blogs API
        const blogPayload = {
          title,
          description,
          content,
          category,
          tags: tags.length > 0 ? tags : [category],
          coverImage,
          status,
          readingTime,
          author: {
            id: user.id,
            name: user.name,
            avatar: user.avatar,
            role: user.bio ? user.bio.split(',')[0] : 'Contributor'
          }
        };

        const activeBtn = status === 'published' ? submitPublishBtn : draftBtn;
        const originalBtnText = activeBtn ? activeBtn.innerHTML : '';
        if (activeBtn) {
          activeBtn.disabled = true;
          activeBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
        }

        try {
          const response = await fetch(`${BlogModule.API_BASE_URL}/api/blogs`, {
            method: 'POST',
            headers: Auth.getAuthHeaders({
              'Content-Type': 'application/json'
            }),
            body: JSON.stringify(blogPayload)
          });

          if (response.status === 401) {
            Auth.handleUnauthorized({
              message: 'Session expired. Please login again to publish or save articles.'
            });
            return;
          }

          const data = await response.json().catch(() => ({}));

          if (!response.ok) {
            const errorMsg =
              response.status === 403
                ? 'You do not have permission to create this article.'
                : data.message || 'Failed to create blog.';
            BlogifyApp.showToast(errorMsg, 'error');
            if (activeBtn) {
              activeBtn.disabled = false;
              activeBtn.innerHTML = originalBtnText;
            }
            return;
          }

          // Module 02: Store in local cache so existing views continue to render perfectly
          const newBlog = {
            ...data.blog,
            status,
            readingTime,
            publishedAt: data.blog.createdAt || new Date().toISOString(),
            likesCount: 0
          };

          blogs.unshift(newBlog);
          localStorage.setItem(this.STORAGE_KEYS.BLOGS, JSON.stringify(blogs));

          BlogifyApp.showToast(data.message || `Blog ${status === 'published' ? 'published' : 'saved as draft'} successfully!`, 'success');
          setTimeout(() => {
            window.location.href = 'dashboard.html';
          }, 900);
        } catch (err) {
          console.error('Create blog fetch error:', err);
          BlogifyApp.showToast(`Unable to connect to backend server at ${BlogModule.API_BASE_URL}.`, 'error');
          if (activeBtn) {
            activeBtn.disabled = false;
            activeBtn.innerHTML = originalBtnText;
          }
        }
      }
    };

    // Button event listeners
    if (submitPublishBtn) {
      submitPublishBtn.addEventListener('click', (e) => {
        e.preventDefault();
        saveBlog('published');
      });
    }

    if (draftBtn) {
      draftBtn.addEventListener('click', (e) => {
        e.preventDefault();
        saveBlog('draft');
      });
    }
  },

  applyEditorFormatting(textarea, action) {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = textarea.value.substring(start, end);
    let replacement = '';

    switch (action) {
      case 'bold':
        replacement = `**${selected || 'bold text'}**`;
        break;
      case 'italic':
        replacement = `*${selected || 'italic text'}*`;
        break;
      case 'h2':
        replacement = `\n## ${selected || 'Heading 2'}\n`;
        break;
      case 'h3':
        replacement = `\n### ${selected || 'Heading 3'}\n`;
        break;
      case 'quote':
        replacement = `\n> ${selected || 'Inspiring quote here'}\n`;
        break;
      case 'list':
        replacement = `\n- ${selected || 'List item'}\n`;
        break;
      case 'code':
        replacement = `\n\`\`\`javascript\n${selected || '// Write code here'}\n\`\`\`\n`;
        break;
      case 'link':
        replacement = `[${selected || 'link text'}](https://example.com)`;
        break;
      default:
        return;
    }

    textarea.setRangeText(replacement, start, end, 'end');
    textarea.focus();
  },

  /**
   * =========================================================================
   * BLOG DETAILS PAGE LOGIC (blog-details.html)
   * Module 02: Fetches single blog from GET http://localhost:5000/api/blogs/:id
   * =========================================================================
   */
  async initBlogDetails() {
    const urlParams = new URLSearchParams(window.location.search);
    const blogId = urlParams.get('id');
    const container = document.getElementById('blogDetailContainer');

    if (!blogId) {
      this.renderNotFound(container);
      return;
    }

    // Show Loading State
    if (container) {
      container.innerHTML = `
        <div style="padding: 4rem 1rem; text-align: center;">
          <i class="fa-solid fa-spinner fa-spin" style="font-size: 2.2rem; color: var(--primary);"></i>
          <p style="margin-top: 1rem; color: var(--text-muted); font-size: 1rem;">Loading article from server...</p>
        </div>
      `;
    }

    let blog = null;
    let apiResponded = false;

    // 1. Fetch from Express API GET /api/blogs/:id (include Bearer token for draft access)
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/blogs/${encodeURIComponent(blogId)}`, {
        method: 'GET',
        headers: Auth.getAuthHeaders()
      });
      apiResponded = true;

      if (response.status === 401) {
        Auth.handleUnauthorized({
          message: 'Please login to view this draft article.'
        });
        return;
      }

      if (response.status === 403) {
        BlogifyApp.showToast('You do not have permission to view this article.', 'error');
        this.renderAccessDenied(container);
        return;
      }

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.blog) {
          blog = {
            ...data.blog,
            status: data.blog.status || 'published',
            publishedAt: data.blog.publishedAt || data.blog.createdAt || new Date().toISOString(),
            likesCount: typeof data.blog.likesCount === 'number' ? data.blog.likesCount : 0,
            readingTime: data.blog.readingTime || BlogifyApp.calculateReadingTime(data.blog.content || '')
          };
        }
      }
    } catch (err) {
      console.warn('API fetch for single blog failed, checking local storage:', err);
    }

    // 2. Fallback to localStorage only when the server is unreachable
    if (!blog && !apiResponded) {
      const blogs = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BLOGS) || '[]');
      blog = blogs.find(b => b.id === blogId);
    }

    if (!blog) {
      this.renderNotFound(container);
      return;
    }

    // Update document title
    document.title = `${blog.title} – Blogify`;

    const likes = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.LIKES) || '[]');
    const bookmarks = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BOOKMARKS) || '[]');
    const isLiked = likes.includes(blog.id);
    const isBookmarked = bookmarks.includes(blog.id);

    // Check if article is in draft state
    const isDraft = blog.status === 'draft';

    // Format content markdown into HTML
    const formattedContent = this.formatMarkdown(blog.content);
    const defaultCover = 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80';
    const defaultAuthorAvatar = 'https://ui-avatars.com/api/?name=Author&background=7C3AED&color=ffffff&bold=true';
    const safeCoverImage = BlogifyApp.sanitizeImageUrl(blog.coverImage, defaultCover);
    const safeAuthorAvatar = BlogifyApp.sanitizeImageUrl(blog.author && blog.author.avatar, defaultAuthorAvatar);
    const safeAuthorName = blog.author && blog.author.name ? blog.author.name : 'Author';

    // Render Blog Article
    container.innerHTML = `
      <div class="article-container">
        <!-- Back Navigation -->
        <a href="index.html" class="article-back-link">
          <i class="fa-solid fa-arrow-left"></i> Back to all articles
        </a>

        <!-- Draft Preview Notice Banner -->
        ${isDraft ? `
          <div style="background: var(--warning-bg); border: 1.5px solid rgba(245, 158, 11, 0.4); border-radius: var(--radius-lg); padding: 1.25rem 1.75rem; margin-bottom: 2rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;">
            <div style="display: flex; align-items: center; gap: 1rem;">
              <i class="fa-solid fa-file-pen" style="font-size: 1.8rem; color: var(--warning);"></i>
              <div>
                <h4 style="color: var(--text-main); font-size: 1.05rem; font-weight: 700; margin-bottom: 0.2rem;">Draft Preview Mode</h4>
                <span style="color: var(--text-muted); font-size: 0.88rem;">This article is an unpublished draft. Likes, bookmarks, and reader comments are only available after publishing.</span>
              </div>
            </div>
            <a href="create-blog.html?id=${encodeURIComponent(blog.id)}" class="btn btn-primary btn-sm">
              <i class="fa-solid fa-paper-plane"></i> Edit & Publish Now
            </a>
          </div>
        ` : ''}

        <!-- Header -->
        <header class="article-header">
          <div style="display: flex; gap: 0.6rem; align-items: center; margin-bottom: 0.5rem;">
            <span class="badge badge-primary">${BlogifyApp.escapeHtml(blog.category)}</span>
            ${isDraft ? '<span class="badge badge-draft"><i class="fa-solid fa-file-pen"></i> DRAFT</span>' : ''}
          </div>

          <h1 class="article-title">${BlogifyApp.escapeHtml(blog.title)}</h1>
          <p style="font-size:1.15rem;color:var(--text-muted);margin-bottom:1.5rem;">
            ${BlogifyApp.escapeHtml(blog.description)}
          </p>

          <div class="article-meta-bar">
            <div class="author-info">
              <img src="${BlogifyApp.escapeHtml(safeAuthorAvatar)}" alt="${BlogifyApp.escapeHtml(safeAuthorName)}" class="author-img" style="width:48px;height:48px;">
              <div>
                <h4 class="author-name">${BlogifyApp.escapeHtml(safeAuthorName)}</h4>
                <div style="font-size:0.82rem;color:var(--text-muted);display:flex;gap:0.75rem;align-items:center;">
                  <span><i class="fa-regular fa-calendar"></i> ${BlogifyApp.formatDate(blog.publishedAt)}</span>
                  <span>•</span>
                  <span><i class="fa-regular fa-clock"></i> ${blog.readingTime || '5 min read'}</span>
                </div>
              </div>
            </div>

            <!-- Interaction Buttons Top -->
            <div class="blog-card-actions">
              <button class="action-btn like-blog-btn ${isLiked ? 'active-like' : ''}" data-id="${blog.id}" id="detailLikeBtn" 
                title="${isDraft ? 'Drafts can only be liked after publishing' : 'Like Article'}"
                ${isDraft ? 'disabled style="opacity: 0.45; cursor: not-allowed;"' : ''}>
                <i class="${isLiked ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
                <span class="like-count" id="detailLikeCount" style="font-size:0.85rem;margin-left:4px;">${blog.likesCount || 0}</span>
              </button>
              <button class="action-btn bookmark-blog-btn ${isBookmarked ? 'active-bookmark' : ''}" data-id="${blog.id}" id="detailBookmarkBtn" 
                title="${isDraft ? 'Drafts can only be bookmarked after publishing' : 'Bookmark Article'}"
                ${isDraft ? 'disabled style="opacity: 0.45; cursor: not-allowed;"' : ''}>
                <i class="${isBookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
              </button>
              <button class="action-btn" id="shareArticleBtn" 
                title="${isDraft ? 'Drafts cannot be shared until published' : 'Share Article'}"
                ${isDraft ? 'style="opacity: 0.55;"' : ''}>
                <i class="fa-solid fa-share-nodes"></i>
              </button>
            </div>
          </div>
        </header>

        <!-- Cover Image -->
        <div class="article-cover-wrap">
          <img src="${BlogifyApp.escapeHtml(safeCoverImage)}" alt="${BlogifyApp.escapeHtml(blog.title)}" class="article-cover-img">
        </div>

        <!-- Article Body -->
        <article class="article-body">
          ${formattedContent}
        </article>

        <!-- Tags -->
        ${blog.tags && blog.tags.length > 0 ? `
          <div class="article-tags-wrap">
            <span style="font-size:0.9rem;font-weight:600;color:var(--text-muted);margin-right:0.5rem;"><i class="fa-solid fa-tags"></i> Tags:</span>
            ${blog.tags.map(t => `<span class="article-tag">#${BlogifyApp.escapeHtml(t)}</span>`).join('')}
          </div>
        ` : ''}

        <!-- Bottom Reactions Card -->
        <div class="article-interaction-bar">
          ${isDraft ? `
            <div style="display:flex;align-items:center;gap:0.85rem;">
              <i class="fa-solid fa-lock" style="color:var(--warning);font-size:1.35rem;"></i>
              <div>
                <div style="font-weight:600;font-size:1rem;color:var(--text-main);">Reactions are locked for Drafts</div>
                <span style="color:var(--text-muted);font-size:0.85rem;">Publish this article so readers can like, bookmark, and share your story.</span>
              </div>
            </div>
            <a href="create-blog.html?id=${blog.id}" class="btn btn-primary">
              <i class="fa-solid fa-paper-plane"></i> Publish This Draft
            </a>
          ` : `
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <div style="font-weight:600;font-size:1rem;">Enjoyed this story?</div>
              <span style="color:var(--text-muted);font-size:0.85rem;">Leave a like or bookmark for later.</span>
            </div>
            <div class="interaction-actions">
              <button class="btn btn-outline like-blog-btn ${isLiked ? 'active-like' : ''}" data-id="${blog.id}">
                <i class="${isLiked ? 'fa-solid' : 'fa-regular'} fa-heart"></i> Like (<span class="like-count">${blog.likesCount || 0}</span>)
              </button>
              <button class="btn btn-outline bookmark-blog-btn ${isBookmarked ? 'active-bookmark' : ''}" data-id="${blog.id}">
                <i class="${isBookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i> Bookmark
              </button>
              <button class="btn btn-primary" id="bottomShareBtn">
                <i class="fa-solid fa-share-nodes"></i> Share Story
              </button>
            </div>
          `}
        </div>

        <!-- Comments Section -->
        <section class="comments-section" id="commentsSection">
          <h3 class="comments-header"><i class="fa-regular fa-comments"></i> Discussion (<span id="commentsCount">0</span>)</h3>
          
          ${isDraft ? `
            <div style="background:var(--bg-elevated);border-radius:var(--radius-md);padding:1.75rem;text-align:center;color:var(--text-muted);font-size:0.95rem;">
              <i class="fa-solid fa-comments" style="font-size:1.75rem;margin-bottom:0.6rem;display:block;color:var(--secondary);"></i>
              <strong style="color:var(--text-main);display:block;margin-bottom:0.25rem;">Discussion Closed in Draft Mode</strong>
              Readers and community members can comment on your article once it has been officially published.
            </div>
          ` : `
            <!-- Post Comment Form -->
            <div class="comment-input-box">
              <textarea class="comment-textarea" id="newCommentText" placeholder="Share your thoughts or feedback on this article..."></textarea>
              <div style="display:flex;justify-content:flex-end;">
                <button class="btn btn-primary btn-sm" id="submitCommentBtn">
                  <i class="fa-solid fa-paper-plane"></i> Post Comment
                </button>
              </div>
            </div>

            <!-- Comments List -->
            <div class="comment-list" id="commentList">
              <!-- Dynamically populated -->
            </div>
          `}
        </section>

        <!-- Related Blogs Section -->
        <section class="related-section" style="margin-top:4rem;">
          <h3 class="section-title" style="margin-bottom:1.5rem;">Recommended Articles</h3>
          <div class="blog-grid" id="relatedBlogsGrid" style="margin-bottom:0;">
            <!-- Dynamically populated -->
          </div>
        </section>
      </div>

      <!-- Share Article Modal -->
      <div class="modal-overlay" id="shareArticleModal">
        <div class="modal-box" style="max-width: 480px;">
          <div class="modal-header">
            <h3 style="margin:0; font-size: 1.25rem; display: flex; align-items: center; gap: 0.5rem; color: var(--text-main);">
              <i class="fa-solid fa-share-nodes" style="color: var(--primary);"></i> Share Article
            </h3>
            <button class="modal-close-btn" id="closeShareModalBtn" aria-label="Close share dialog">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="modal-body" style="margin-bottom: 0.5rem;">
            <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 1.25rem;">
              Share <strong style="color: var(--text-main);">"${BlogifyApp.escapeHtml(blog.title)}"</strong> across your favorite platforms:
            </p>
            
            <div class="share-options-grid" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.75rem; margin-bottom: 1.5rem; text-align: center;">
              <a href="https://api.whatsapp.com/send?text=${encodeURIComponent(blog.title + ' - ' + window.location.href)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline" style="flex-direction: column; padding: 0.75rem 0.25rem; gap: 0.35rem; font-size: 0.75rem; border-color: #25D366; color: #25D366;">
                <i class="fa-brands fa-whatsapp" style="font-size: 1.4rem;"></i> WhatsApp
              </a>
              <a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(blog.title)}&url=${encodeURIComponent(window.location.href)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline" style="flex-direction: column; padding: 0.75rem 0.25rem; gap: 0.35rem; font-size: 0.75rem; border-color: #1DA1F2; color: #1DA1F2;">
                <i class="fa-brands fa-x-twitter" style="font-size: 1.4rem;"></i> Twitter/X
              </a>
              <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline" style="flex-direction: column; padding: 0.75rem 0.25rem; gap: 0.35rem; font-size: 0.75rem; border-color: #0A66C2; color: #0A66C2;">
                <i class="fa-brands fa-linkedin" style="font-size: 1.4rem;"></i> LinkedIn
              </a>
              <a href="mailto:?subject=${encodeURIComponent(blog.title)}&body=${encodeURIComponent('Check out this article on Blogify:\n\n' + blog.title + '\n' + window.location.href)}" class="btn btn-outline" style="flex-direction: column; padding: 0.75rem 0.25rem; gap: 0.35rem; font-size: 0.75rem; border-color: var(--primary); color: var(--primary);">
                <i class="fa-regular fa-envelope" style="font-size: 1.4rem;"></i> Email
              </a>
            </div>

            <label style="display: block; font-size: 0.85rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-main);">
              Or copy link:
            </label>
            <div class="share-copy-row" style="display: flex; gap: 0.5rem;">
              <input type="text" id="shareLinkInput" class="form-control" value="${window.location.href}" readonly style="font-size: 0.85rem; background: var(--bg-surface); padding-left: 0.9rem; min-width: 0;">
              <button type="button" class="btn btn-primary" id="copyShareModalBtn" style="white-space: nowrap; padding: 0.5rem 1rem;">
                <i class="fa-regular fa-copy"></i> Copy
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Initialize Share Buttons and Modal
    const shareBtns = [document.getElementById('shareArticleBtn'), document.getElementById('bottomShareBtn')];
    const shareModal = document.getElementById('shareArticleModal');
    const closeShareModalBtn = document.getElementById('closeShareModalBtn');
    const copyShareModalBtn = document.getElementById('copyShareModalBtn');
    const shareLinkInput = document.getElementById('shareLinkInput');

    shareBtns.forEach(btn => {
      if (btn) {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          if (isDraft) {
            BlogifyApp.showToast('Draft articles cannot be shared until published. Please publish first!', 'warning');
            return;
          }

          // If on mobile browser with native Web Share API support
          if (navigator.share && /Mobi|Android|iPhone/i.test(navigator.userAgent)) {
            navigator.share({
              title: blog.title,
              text: `Check out this article on Blogify: "${blog.title}"`,
              url: window.location.href
            }).catch((err) => {
              if (err.name !== 'AbortError') {
                if (shareModal) shareModal.classList.add('show');
              }
            });
          } else {
            // On desktop browsers, show the Share Modal
            if (shareModal) {
              shareModal.classList.add('show');
            } else {
              this.copyToClipboard(window.location.href);
            }
          }
        });
      }
    });

    if (closeShareModalBtn && shareModal) {
      closeShareModalBtn.addEventListener('click', () => {
        shareModal.classList.remove('show');
      });
      shareModal.addEventListener('click', (e) => {
        if (e.target === shareModal) {
          shareModal.classList.remove('show');
        }
      });
    }

    if (copyShareModalBtn && shareLinkInput) {
      copyShareModalBtn.addEventListener('click', () => {
        this.copyToClipboard(shareLinkInput.value);
        copyShareModalBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
        copyShareModalBtn.classList.remove('btn-primary');
        copyShareModalBtn.classList.add('btn-secondary');
        setTimeout(() => {
          copyShareModalBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
          copyShareModalBtn.classList.remove('btn-secondary');
          copyShareModalBtn.classList.add('btn-primary');
        }, 2500);
      });
    }

    // Initialize Comments
    this.initComments(blog.id);

    // Initialize Related Articles
    this.renderRelatedBlogs(blog);
  },

  shareArticle(title, url) {
    if (navigator.share) {
      navigator.share({
        title: title,
        text: `Check out this article on Blogify: "${title}"`,
        url: url
      }).catch((err) => {
        if (err.name !== 'AbortError') {
          this.copyToClipboard(url);
        }
      });
    } else {
      this.copyToClipboard(url);
    }
  },

  copyToClipboard(text) {
    // 1. Try modern async Clipboard API if supported and in secure context
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => {
        BlogifyApp.showToast('Article link copied to clipboard!', 'success');
      }).catch(() => {
        this.fallbackCopyText(text);
      });
    } else {
      // 2. Guaranteed fallback for file://, unsecure HTTP, or desktop browsers
      this.fallbackCopyText(text);
    }
  },

  fallbackCopyText(text) {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.top = '-9999px';
      textArea.style.left = '-9999px';
      textArea.setAttribute('readonly', '');
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);

      if (successful) {
        BlogifyApp.showToast('Article link copied to clipboard!', 'success');
      } else {
        window.prompt('Copy article link to clipboard:', text);
      }
    } catch (err) {
      console.error('Fallback clipboard copy failed:', err);
      window.prompt('Copy article link to clipboard:', text);
    }
  },

  /**
   * Comments System
   */
  initComments(blogId) {
    const commentsListEl = document.getElementById('commentList');
    const commentsCountEl = document.getElementById('commentsCount');
    const commentInput = document.getElementById('newCommentText');
    const submitBtn = document.getElementById('submitCommentBtn');

    const render = () => {
      const allComments = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.COMMENTS) || '[]');
      const blogComments = allComments.filter(c => c.blogId === blogId);

      if (commentsCountEl) commentsCountEl.textContent = blogComments.length;

      if (blogComments.length === 0) {
        commentsListEl.innerHTML = `
          <div style="text-align:center;padding:2rem;color:var(--text-muted);font-size:0.95rem;">
            Be the first to leave a comment on this story!
          </div>
        `;
        return;
      }

      commentsListEl.innerHTML = blogComments.map(c => {
        const safeCommentAvatar = BlogifyApp.sanitizeImageUrl(c.userAvatar);
        const safeUserName = c.userName || 'Reader';
        const initial = BlogifyApp.escapeHtml(safeUserName.charAt(0).toUpperCase());
        return `
        <div class="comment-item">
          <div class="comment-avatar">
            ${safeCommentAvatar ? `<img src="${BlogifyApp.escapeHtml(safeCommentAvatar)}" alt="${BlogifyApp.escapeHtml(safeUserName)}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">` : initial}
          </div>
          <div class="comment-content">
            <div style="display:flex;align-items:center;gap:0.5rem;">
              <h5>${BlogifyApp.escapeHtml(safeUserName)}</h5>
              <span class="comment-time">${BlogifyApp.formatDate(c.createdAt)}</span>
            </div>
            <p class="comment-text">${BlogifyApp.escapeHtml(c.text)}</p>
          </div>
        </div>
      `;
      }).join('');
    };

    if (submitBtn && commentInput) {
      submitBtn.addEventListener('click', () => {
        const text = commentInput.value.trim();
        if (!text) {
          BlogifyApp.showToast('Please type a comment first.', 'warning');
          return;
        }

        const user = Auth.getCurrentUser();
        const userName = user ? user.name : 'Guest Reader';
        const fallbackCommentAvatar = `https://ui-avatars.com/api/?name=Guest+Reader&background=EDE9FE&color=7C3AED`;
        const userAvatar = user
          ? BlogifyApp.sanitizeImageUrl(user.avatar, fallbackCommentAvatar)
          : fallbackCommentAvatar;

        const newComment = {
          id: 'c_' + Date.now(),
          blogId: blogId,
          userName: userName,
          userAvatar: userAvatar,
          text: text,
          createdAt: new Date().toISOString()
        };

        const allComments = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.COMMENTS) || '[]');
        allComments.unshift(newComment);
        localStorage.setItem(this.STORAGE_KEYS.COMMENTS, JSON.stringify(allComments));

        commentInput.value = '';
        render();
        BlogifyApp.showToast('Your comment has been posted!', 'success');
      });
    }

    render();
  },

  /**
   * Related Blogs Grid
   */
  async renderRelatedBlogs(currentBlog) {
    const grid = document.getElementById('relatedBlogsGrid');
    if (!grid) return;

    let blogs = [];
    try {
      const res = await fetch(`${this.API_BASE_URL}/api/blogs?status=published`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.blogs)) blogs = data.blogs;
      }
    } catch (err) {
      console.warn('Failed to load related blogs from server:', err);
    }
    if (blogs.length === 0) {
      blogs = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BLOGS) || '[]');
    }
    const related = blogs
      .filter(b => b.id !== currentBlog.id && b.status === 'published')
      .slice(0, 3);

    if (related.length === 0) {
      grid.style.display = 'none';
      return;
    }

    grid.innerHTML = related.map(b => {
      const defaultRelatedCover = 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80';
      const safeRelatedCover = BlogifyApp.sanitizeImageUrl(b.coverImage, defaultRelatedCover);
      return `
      <article class="blog-card">
        <div class="blog-card-img-wrap" style="height:180px;">
          <img src="${BlogifyApp.escapeHtml(safeRelatedCover)}" alt="${BlogifyApp.escapeHtml(b.title)}" class="blog-card-img">
          <span class="badge badge-primary blog-card-badge">${BlogifyApp.escapeHtml(b.category)}</span>
        </div>
        <div class="blog-card-body">
          <h4 class="blog-card-title" style="font-size:1.1rem;">
            <a href="blog-details.html?id=${encodeURIComponent(b.id)}">${BlogifyApp.escapeHtml(b.title)}</a>
          </h4>
          <p class="blog-card-desc" style="-webkit-line-clamp:2;">${BlogifyApp.escapeHtml(b.description)}</p>
          <div class="blog-card-footer" style="padding-top:0.75rem;">
            <span style="font-size:0.8rem;color:var(--text-muted);"><i class="fa-regular fa-clock"></i> ${BlogifyApp.escapeHtml(b.readingTime)}</span>
            <a href="blog-details.html?id=${encodeURIComponent(b.id)}" class="btn btn-secondary btn-sm">Read <i class="fa-solid fa-arrow-right"></i></a>
          </div>
        </div>
      </article>
    `;
    }).join('');
  },

  renderEditorAccessDenied(form) {
    BlogifyApp.showToast('You do not have permission to edit this article.', 'error');
    const editorCard = form ? form.closest('.editor-card') : null;
    if (editorCard) {
      editorCard.innerHTML = `
        <div class="empty-state" style="padding: 4rem 1.5rem;">
          <div class="empty-icon" style="color: var(--danger);"><i class="fa-solid fa-lock"></i></div>
          <h2>Access Denied</h2>
          <p>You can only edit articles created by your own account.</p>
          <div style="display: flex; gap: 0.75rem; justify-content: center; margin-top: 1.25rem; flex-wrap: wrap;">
            <a href="dashboard.html" class="btn btn-primary">
              <i class="fa-solid fa-gauge-high"></i> Back to Dashboard
            </a>
            <a href="index.html" class="btn btn-outline">
              <i class="fa-solid fa-house"></i> Go Home
            </a>
          </div>
        </div>
      `;
    }
  },

  renderAccessDenied(container) {
    if (container) {
      container.innerHTML = `
        <div class="empty-state" style="padding:6rem 2rem;">
          <div class="empty-icon" style="color: var(--danger);"><i class="fa-solid fa-lock"></i></div>
          <h2>Access Restricted</h2>
          <p>You do not have permission to view this unpublished draft.</p>
          <a href="index.html" class="btn btn-primary" style="margin-top:1rem;">
            <i class="fa-solid fa-house"></i> Return to Home
          </a>
        </div>
      `;
    }
  },

  renderNotFound(container) {
    if (container) {
      container.innerHTML = `
        <div class="empty-state" style="padding:6rem 2rem;">
          <div class="empty-icon"><i class="fa-solid fa-file-circle-question"></i></div>
          <h2>Article Not Found</h2>
          <p>The story you are looking for does not exist or may have been removed.</p>
          <a href="index.html" class="btn btn-primary" style="margin-top:1rem;">
            <i class="fa-solid fa-house"></i> Return to Home
          </a>
        </div>
      `;
    }
  },

  /**
   * Lightweight Markdown to HTML Converter for rich blog text
   */
  formatMarkdown(content) {
    if (!content) return '';
    let html = BlogifyApp.escapeHtml(content);

    // Code blocks: ```language ... ```
    html = html.replace(/```(?:[a-zA-Z]*)\n([\s\S]*?)```/g, (match, p1) => {
      return `<pre style="background:var(--bg-elevated);padding:1.25rem;border-radius:var(--radius-md);overflow-x:auto;border:1px solid var(--border-color);margin:1.5rem 0;font-family:monospace;font-size:0.95rem;"><code>${p1}</code></pre>`;
    });

    // Inline code: `code`
    html = html.replace(/`([^`]+)`/g, '<code style="background:var(--primary-light);color:var(--primary);padding:0.2rem 0.4rem;border-radius:4px;font-size:0.9em;font-family:monospace;">$1</code>');

    // Headings: ### and ##
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');

    // Blockquotes: > text
    html = html.replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>');

    // Bold: **text**
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Italic: *text*
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Unordered list items: - text
    html = html.replace(/^\- (.*$)/gim, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

    // Links: [text](url) — allow only safe http:// and https:// URLs
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, rawText, rawUrl) => {
      const safeHref = BlogifyApp.sanitizeHttpUrl(rawUrl);
      if (!safeHref) {
        return rawText;
      }
      return `<a href="${BlogifyApp.escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer" style="color:var(--primary);text-decoration:underline;">${rawText}</a>`;
    });

    // Paragraphs: separate double newlines
    const paragraphs = html.split(/\n\s*\n/);
    return paragraphs.map(p => {
      p = p.trim();
      if (!p) return '';
      if (p.startsWith('<h') || p.startsWith('<blockquote') || p.startsWith('<pre') || p.startsWith('<ul')) {
        return p;
      }
      return `<p>${p.replace(/\n/g, '<br>')}</p>`;
    }).join('\n');
  }
};

// Initialize on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  BlogModule.init();
});
