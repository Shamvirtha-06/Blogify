/**
 * Blogify - Personal Blogging Platform
 * Core Script: Global utilities, theme manager, storage initialization,
 * and Homepage (index.html) logic.
 */

// Global App Namespace
const BlogifyApp = {
  API_BASE_URL: 'http://localhost:5000',
  // Storage Keys
  STORAGE_KEYS: {
    BLOGS: 'blogify_blogs',
    USERS: 'blogify_users',
    SESSION: 'blogify_session',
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
    // 1. Seed Demo Users if not present
    if (!localStorage.getItem(this.STORAGE_KEYS.USERS)) {
      const defaultUsers = [
        {
          id: 'usr_demo_1',
          name: 'Alex Morgan',
          email: 'demo@blogify.com',
          password: 'password123',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
          bio: 'Tech enthusiast, digital nomad & writer at Blogify.',
          joined: 'Jan 2026'
        },
        {
          id: 'usr_demo_2',
          name: 'Sophia Patel',
          email: 'sophia@blogify.com',
          password: 'password123',
          avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
          bio: 'Senior UX Architect and Minimalist living advocate.',
          joined: 'Feb 2026'
        }
      ];
      localStorage.setItem(this.STORAGE_KEYS.USERS, JSON.stringify(defaultUsers));
    }

    // 2. Seed Default Blogs if not present
    if (!localStorage.getItem(this.STORAGE_KEYS.BLOGS)) {
      const defaultBlogs = [
        {
          id: 'blog_1',
          title: 'The Future of Web Development in 2026: AI, WebAssembly, and Beyond',
          category: 'Technology',
          description: 'Explore the revolutionary shift happening in frontend architectures, edge computing, and AI-augmented developer tooling.',
          content: `Web development is currently undergoing one of its most radical transformations in two decades. The confluence of WebAssembly (WASM), Edge Functions, and AI-augmented coding assistants has fundamentally reshaped how digital experiences are conceived and delivered.

### The Rise of Universal Computing via WebAssembly
WebAssembly is no longer just for running game engines or C++ ports inside a browser tab. Today, high-performance video editing suites, machine learning inference models, and complex database engines are executing client-side with near-native execution speed. This shifts computation away from expensive cloud servers directly to end-user devices, minimizing latency while keeping data private.

> "The web browser has evolved from a simple document viewer into the most ubiquitous, secure, and cross-platform operating environment on Earth."

### Intelligent Development Workflows
Modern developers spend significantly less time writing boilerplate and far more time curating architectures. AI coding models act as continuous pair programmers, anticipating edge cases, writing comprehensive unit tests, and verifying accessibility requirements in real time.

### What Lies Ahead?
As we look deeper into 2026 and beyond, the distinction between native apps and progressive web applications will all but disappear. Embracing these paradigms today is the surest way for developers to stay ahead of the curve.`,
          coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
          author: {
            id: 'usr_demo_1',
            name: 'Alex Morgan',
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
            role: 'Tech Writer'
          },
          tags: ['Tech', 'WebDev', 'AI', 'Future'],
          status: 'published',
          publishedAt: '2026-10-24T14:30:00Z',
          likesCount: 142,
          readingTime: '5 min read'
        },
        {
          id: 'blog_2',
          title: 'Mastering Minimalist Living: Finding True Joy in Having Less',
          category: 'Lifestyle',
          description: 'How clearing out physical and digital clutter can spark unprecedented mental clarity, calmness, and personal creativity.',
          content: `In an era defined by endless notifications, algorithmic shopping feeds, and relentless consumerism, choosing to intentionally own less feels like an act of gentle rebellion. Minimalist living is not about deprivation or living in a sterile white cube; it is about making space for the things that genuinely matter.

### Decluttering the Mind Through Environment
Our outer environments are direct mirrors of our internal state. When our living and working quarters are overwhelmed with unread books, surplus gadgets, and unused clothes, our subconscious is in a perpetual state of processing.

By conducting an intentional inventory and parting ways with items that do not serve a clear purpose or spark authentic delight, you free up cognitive bandwidth you did not even realize you were losing.

### Digital Minimalism
Physical clutter is only half the battle. Your digital workspace deserves the same intentional curation:
- Conduct regular inbox purges and unsubscribe ruthlessly.
- Keep your computer desktop clean and organized.
- Set strict phone downtime boundaries during evening hours.

Simplicity brings profound freedom. Begin with just one drawer today and observe how your mood shifts.`,
          coverImage: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
          author: {
            id: 'usr_demo_2',
            name: 'Sophia Patel',
            avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
            role: 'Lifestyle Essayist'
          },
          tags: ['Mindfulness', 'Productivity', 'SlowLiving'],
          status: 'published',
          publishedAt: '2026-10-22T09:15:00Z',
          likesCount: 98,
          readingTime: '4 min read'
        },
        {
          id: 'blog_3',
          title: 'Hidden Gems of Europe: Unexplored Destinations for 2026',
          category: 'Travel',
          description: 'Step away from the crowded tourist hotspots and discover picturesque medieval villages, misty coastlines, and untouched mountains.',
          content: `While Venice and Paris hold undeniable charms, overtourism has made experiencing their authentic magic an uphill struggle. Luckily, Europe is dotted with thousands of breathtaking locales that offer pristine landscapes, rich histories, and hospitable locals without the endless selfie sticks.

### 1. The Azores Archipelago, Portugal
Often described as the Hawaii of the Atlantic, the Azores offer emerald green volcanic crater lakes, natural thermal springs, and rugged coastlines teeming with marine life. It is an outdoor adventurer's paradise with world-class hiking trails.

### 2. Gjirokastër, Albania
Known as the "City of Stone," this UNESCO World Heritage site features exquisite Ottoman-era architecture, a towering fortress with sweeping mountain panoramas, and some of the warmest hospitality in the Balkans.

### 3. Dinant, Belgium
Nestled dramatically between towering limestone cliffs and the serene Meuse River, Dinant looks like an illustration straight out of a fairy tale book. It is also the birthplace of Adolphe Sax, the inventor of the saxophone!

Travel slower, tread lightly, and let serendipity guide your journey.`,
          coverImage: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80',
          author: {
            id: 'usr_demo_1',
            name: 'Alex Morgan',
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
            role: 'Travel Explorer'
          },
          tags: ['Travel', 'Europe', 'Wanderlust', 'Nature'],
          status: 'published',
          publishedAt: '2026-10-18T16:45:00Z',
          likesCount: 184,
          readingTime: '6 min read'
        },
        {
          id: 'blog_4',
          title: 'The Science of Deep Work: Reclaiming Focus in a Distracted World',
          category: 'Education',
          description: 'How neuroscience and deliberate cognitive training can help you produce high-value output and protect your mental energy.',
          content: `The ability to perform deep work is rapidly becoming one of the rarest, most prized skills in our modern knowledge economy. As Cal Newport famously argued, deep work is the ability to focus without distraction on a cognitively demanding task.

### Why Multitasking is an Illusion
Neuroscience shows that human attention does not multitask; it simply context-switches at high velocity. Each rapid switch leaves behind "attention residue" that degrades cognitive capacity and leads to premature mental exhaustion.

### Actionable Protocols for Deep Work:
1. **Time-block 90-minute sprints:** Align with your natural ultradian rhythm.
2. **Eliminate ambient pings:** Turn off notifications on all devices before your sprint.
3. **Establish a pre-work ritual:** A specific playlist, a fresh cup of tea, or five deep breaths signal to your brain that it is time to produce.

Treat your attention as your most valuable financial asset, because in truth, it is your life experience.`,
          coverImage: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=80',
          author: {
            id: 'usr_demo_2',
            name: 'Sophia Patel',
            avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
            role: 'Research Fellow'
          },
          tags: ['Focus', 'Education', 'Psychology', 'Success'],
          status: 'published',
          publishedAt: '2026-10-15T11:20:00Z',
          likesCount: 76,
          readingTime: '5 min read'
        },
        {
          id: 'blog_5',
          title: 'Mindful Eating & Longevity: Small Daily Habits with Massive Impact',
          category: 'Health',
          description: 'Simple, evidence-backed nutritional tweaks and eating habits to sustain vibrant daily energy and long-term vitality.',
          content: `Nutrition advice on the internet is notoriously tribal, contradictory, and confusing. Yet, when we step back and examine the common threads among centenarian populations across the globe, the foundational principles are remarkably grounded.

### 1. Eat with Undivided Presence
How you eat is nearly as important as what you eat. When you consume meals while scrolling social feeds or answering Slack messages, your body operates in a sympathetic (fight-or-flight) state, hindering proper digestion and dulling satiety signals.

### 2. Prioritize Color Diversity
A colorful plate is a high-phytonutrient plate. Strive to include at least four different naturally colorful vegetables or fruits across your meals each day to nourish a resilient, diverse gut microbiome.

### 3. Respect the 80% Rule (Hara Hachi Bu)
Originating from Okinawa, this timeless wisdom encourages eating until you feel roughly 80% full, rather than stuffed. It provides steady metabolic fuel without post-meal fatigue.`,
          coverImage: 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1200&q=80',
          author: {
            id: 'usr_demo_1',
            name: 'Alex Morgan',
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
            role: 'Wellness Columnist'
          },
          tags: ['Health', 'Nutrition', 'Wellness', 'Longevity'],
          status: 'published',
          publishedAt: '2026-10-10T08:00:00Z',
          likesCount: 112,
          readingTime: '4 min read'
        },
        {
          id: 'blog_6',
          title: 'Modern JavaScript Patterns Every Developer Should Master',
          category: 'Programming',
          description: 'A deep dive into elegant modern JS techniques: closures, async generators, proxy objects, and clean functional pipelines.',
          content: `Vanilla JavaScript has evolved tremendously over the past few years. Features that once required heavy external libraries or transpilers are now built directly into the engine, fast, reliable, and expressive.

### The Power of Proxies for Reactive State
Proxies allow you to intercept and customize fundamental operations for objects, such as property lookup, assignment, and enumeration. They are the backbone of modern reactivity systems.

\`\`\`javascript
const createObservable = (target, onChange) => {
  return new Proxy(target, {
    set(obj, prop, value) {
      const oldVal = obj[prop];
      obj[prop] = value;
      onChange(prop, oldVal, value);
      return true;
    }
  });
};
\`\`\`

### Optional Chaining and Nullish Coalescing
Gone are the days of sprawling defensive if-checks like \`user && user.profile && user.profile.address\`. With \`?.\` and \`??\`, your intent is expressed with crystal clarity:

\`\`\`javascript
const street = user?.profile?.address?.street ?? 'Not Provided';
\`\`\`

By mastering these native patterns, you write cleaner, faster, and more maintainable code without bloating your bundle with unnecessary dependencies.`,
          coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
          author: {
            id: 'usr_demo_1',
            name: 'Alex Morgan',
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
            role: 'Software Architect'
          },
          tags: ['JavaScript', 'Coding', 'WebDev', 'Architecture'],
          status: 'published',
          publishedAt: '2026-10-05T13:10:00Z',
          likesCount: 220,
          readingTime: '6 min read'
        },
        {
          id: 'blog_7',
          title: 'Design Systems for Solopreneurs: Building Clean UI without a Design Team',
          category: 'Technology',
          description: 'Essential rules for spacing scales, color palettes, and typography hierarchies that make any independent project look polished.',
          content: `Most solo developers dread frontend design because they treat every screen as an open canvas rather than a system of repeatable constraints.

When you define a rigid spacing scale (e.g., 4px, 8px, 16px, 24px, 32px), limit yourself to two fonts, and curate a strict semantic color palette, 80% of design friction evaporates. Consistency is what creates that coveted "premium feel" in modern web apps.`,
          coverImage: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80',
          author: {
            id: 'usr_demo_1',
            name: 'Alex Morgan',
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
            role: 'Design Engineer'
          },
          tags: ['UI', 'CSS', 'DesignSystem', 'Web'],
          status: 'draft',
          publishedAt: '2026-10-01T10:00:00Z',
          likesCount: 15,
          readingTime: '3 min read'
        }
      ];
      localStorage.setItem(this.STORAGE_KEYS.BLOGS, JSON.stringify(defaultBlogs));
    }

    // 3. Initialize Likes and Bookmarks collections if missing
    if (!localStorage.getItem(this.STORAGE_KEYS.LIKES)) {
      localStorage.setItem(this.STORAGE_KEYS.LIKES, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.STORAGE_KEYS.BOOKMARKS)) {
      localStorage.setItem(this.STORAGE_KEYS.BOOKMARKS, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.STORAGE_KEYS.COMMENTS)) {
      // Seed a few demo comments
      const demoComments = [
        {
          id: 'c_1',
          blogId: 'blog_1',
          userName: 'Sarah Jenkins',
          userAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80',
          text: 'This is such a timely read! WASM has completely replaced our heavy backend workers for image conversion.',
          createdAt: '2026-10-25T10:15:00Z'
        },
        {
          id: 'c_2',
          blogId: 'blog_1',
          userName: 'David Miller',
          userAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80',
          text: 'Great breakdown. Would love to see a follow-up on WebAssembly with Rust!',
          createdAt: '2026-10-26T14:40:00Z'
        }
      ];
      localStorage.setItem(this.STORAGE_KEYS.COMMENTS, JSON.stringify(demoComments));
    }
  },

  /**
   * Check Auth Status and Render Navigation Links
   */
  getCurrentUser() {
    try {
      const session = localStorage.getItem(this.STORAGE_KEYS.SESSION);
      return session ? JSON.parse(session) : null;
    } catch (e) {
      return null;
    }
  },

  renderNavAuth() {
    const user = this.getCurrentUser();
    const guestActions = document.getElementById('navGuestActions');
    const userActions = document.getElementById('navUserActions');
    const navDashboardLink = document.getElementById('navDashboardLink');

    if (user) {
      if (guestActions) guestActions.style.display = 'none';
      if (userActions) userActions.style.display = 'flex';
      if (navDashboardLink) navDashboardLink.style.display = 'inline-block';

      const navUserName = document.getElementById('navUserName');
      const navUserAvatar = document.getElementById('navUserAvatar');
      if (navUserName) navUserName.textContent = user.name.split(' ')[0];
      if (navUserAvatar) {
        if (user.avatar) {
          navUserAvatar.innerHTML = `<img src="${user.avatar}" alt="${user.name}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
        } else {
          navUserAvatar.textContent = user.name.charAt(0).toUpperCase();
        }
      }

      // Dropdown toggle
      const userMenuBtn = document.getElementById('userMenuBtn');
      const userDropdown = document.getElementById('userDropdown');
      if (userMenuBtn && userDropdown) {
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

      // Logout handler
      const logoutBtns = document.querySelectorAll('.logout-trigger');
      logoutBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          this.logout();
        });
      });
    } else {
      if (guestActions) guestActions.style.display = 'flex';
      if (userActions) userActions.style.display = 'none';
      if (navDashboardLink) navDashboardLink.style.display = 'none';
    }
  },

  logout() {
    localStorage.removeItem(this.STORAGE_KEYS.SESSION);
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
      mobileBtn.addEventListener('click', () => {
        navLinks.classList.toggle('open');
        const icon = mobileBtn.querySelector('i');
        if (icon) {
          icon.classList.toggle('fa-bars');
          icon.classList.toggle('fa-xmark');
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

    // 2. Fetch blogs from backend API (GET /api/blogs)
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/blogs`);
      if (response.ok) {
        const data = await response.json();
        if (data.success && Array.isArray(data.blogs) && data.blogs.length > 0) {
          // Normalize server blogs
          blogsList = data.blogs.map(b => ({
            ...b,
            status: b.status || 'published',
            publishedAt: b.publishedAt || b.createdAt || new Date().toISOString(),
            likesCount: typeof b.likesCount === 'number' ? b.likesCount : 0,
            readingTime: b.readingTime || this.calculateReadingTime(b.content || '')
          }));

          // Merge any locally cached blogs that aren't on the in-memory server
          const localBlogs = JSON.parse(localStorage.getItem(this.STORAGE_KEYS.BLOGS) || '[]');
          localBlogs.forEach(lb => {
            if (!blogsList.some(sb => sb.id === lb.id || sb.title === lb.title)) {
              blogsList.push(lb);
            }
          });

          // Sync into localStorage for other pages
          localStorage.setItem(this.STORAGE_KEYS.BLOGS, JSON.stringify(blogsList));
        } else {
          // Fallback to local storage if API array is empty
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
