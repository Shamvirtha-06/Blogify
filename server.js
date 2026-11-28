/**
 * Blogify - Backend Server
 * Module 03: Database Integration (MongoDB Atlas + Mongoose + Secure Credentials)
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const connectDB = require('./config/db');
const User = require('./models/User');
const Blog = require('./models/Blog');
const { protect, optionalAuth } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';

// Trust a single reverse-proxy hop (e.g. Render) for accurate client IP rate limiting & HTTPS detection
app.set('trust proxy', 1);

// ============================================================================
// MIDDLEWARE
// ============================================================================

function isAllowedOrigin(origin, req) {
  if (!origin) return true;

  const normalizedOrigin = origin.replace(/\/+$/, '');

  // Allow same-origin requests (matches Host or X-Forwarded-Host)
  try {
    const originHost = new URL(normalizedOrigin).host.toLowerCase();
    const requestHosts = [req.get('host'), req.get('x-forwarded-host')]
      .filter(Boolean)
      .flatMap((h) => h.split(',').map((part) => part.trim().toLowerCase()));
    if (requestHosts.includes(originHost)) {
      return true;
    }
  } catch (_) {
    return false;
  }

  // Allow local development servers (localhost & 127.0.0.1)
  try {
    const parsed = new URL(normalizedOrigin);
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
  } catch (_) {
    return false;
  }

  // Allow configured production origins (comma-separated CORS_ORIGIN)
  if (typeof process.env.CORS_ORIGIN === 'string' && process.env.CORS_ORIGIN.trim()) {
    const allowedOrigins = process.env.CORS_ORIGIN
      .split(',')
      .map((item) => item.trim().replace(/\/+$/, ''))
      .filter(Boolean);
    if (allowedOrigins.includes(normalizedOrigin)) {
      return true;
    }
  }

  return false;
}

const corsOptionsDelegate = (req, callback) => {
  const origin = req.header('Origin');
  if (isAllowedOrigin(origin, req)) {
    return callback(null, { origin: true });
  }
  const corsError = new Error('Origin not allowed by CORS');
  corsError.statusCode = 403;
  return callback(corsError);
};

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        scriptSrcAttr: ["'none'"],
        // 'unsafe-inline' retained only for existing inline style="..." attributes and Google Fonts CSS
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'https:', 'data:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: isProduction ? [] : null
      }
    },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    hsts: isProduction
      ? { maxAge: 15552000, includeSubDomains: true }
      : false
  })
);

app.use(cors(corsOptionsDelegate));
app.options('*', cors(corsOptionsDelegate));
app.use(express.json({ limit: '1mb' }));

function createApiRateLimiter(windowMs, max, message) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => {
      return res.status(429).json({
        success: false,
        message
      });
    }
  });
}

const loginLimiter = createApiRateLimiter(
  15 * 60 * 1000,
  15,
  'Too many login attempts. Please try again in 15 minutes.'
);

const registerLimiter = createApiRateLimiter(
  60 * 60 * 1000,
  10,
  'Too many registration attempts. Please try again later.'
);

const blogWriteLimiter = createApiRateLimiter(
  15 * 60 * 1000,
  30,
  'Too many blog modification requests. Please slow down and try again later.'
);

const likeLimiter = createApiRateLimiter(
  60 * 1000,
  20,
  'Too many like requests. Please wait a moment before trying again.'
);

// Serve only public frontend assets (no directory listings, no backend/config files)
const PUBLIC_DIR = path.join(__dirname, 'public');
const staticAssetOptions = { dotfiles: 'ignore', index: false };
app.use('/css', express.static(path.join(PUBLIC_DIR, 'css'), staticAssetOptions));
app.use('/webfonts', express.static(path.join(PUBLIC_DIR, 'webfonts'), staticAssetOptions));
app.use('/js', express.static(path.join(PUBLIC_DIR, 'js'), staticAssetOptions));

const PUBLIC_HTML_PAGES = [
  'index.html',
  'blog-details.html',
  'create-blog.html',
  'dashboard.html',
  'login.html',
  'register.html'
];

// ============================================================================
// HELPERS & INITIAL SEEDING
// ============================================================================

function generateToken(userId) {
  if (!process.env.JWT_SECRET || !String(process.env.JWT_SECRET).trim()) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function calculateReadingTime(text) {
  if (!text || typeof text !== 'string') return '1 min read';
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isValidHttpUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || /[\u0000-\u001F\u007F\s"'<>]/.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch (_) {
    return false;
  }
}

function formatTags(tags, fallbackCategory) {
  let formatted = [];
  if (Array.isArray(tags)) {
    formatted = tags.map((t) => String(t).trim()).filter(Boolean);
  } else if (typeof tags === 'string' && tags.trim()) {
    formatted = tags.split(',').map((t) => t.trim()).filter(Boolean);
  }
  if (formatted.length === 0) {
    formatted = [fallbackCategory || 'General'];
  }
  return formatted;
}

async function seedInitialData() {
  let seedAuthorId = 'seed_editorial';

  // Never create a default demo account in production or with a hardcoded fallback password
  const configuredDemoPassword =
    typeof process.env.DEMO_USER_PASSWORD === 'string' &&
    process.env.DEMO_USER_PASSWORD.trim().length >= 6
      ? process.env.DEMO_USER_PASSWORD.trim()
      : null;

  if (!isProduction && configuredDemoPassword) {
    const userCount = await User.countDocuments();
    let demoUser = await User.findOne({ email: 'demo@blogify.com' });

    if (userCount === 0 && !demoUser) {
      demoUser = await User.create({
        name: 'Demo User',
        email: 'demo@blogify.com',
        password: configuredDemoPassword,
        avatar: 'https://ui-avatars.com/api/?name=Demo+User&background=7C3AED&color=ffffff&bold=true',
        bio: 'Tech enthusiast, digital nomad & writer at Blogify.'
      });
      console.log('Seeded initial demo user in MongoDB.');
    }

    if (demoUser) {
      seedAuthorId = demoUser.id;
    }
  }

  const blogCount = await Blog.countDocuments();
  if (blogCount === 0) {
    const authorId = seedAuthorId;
    const seedBlogs = [
      {
        title: 'Getting Started with Modern Web Architecture in 2026',
        description: 'A deep dive into decoupled frontends, lightweight micro-APIs, and clean modular structures.',
        content:
          '## Introduction\nModern web architecture emphasizes decoupling the frontend UI from the backend services.\n\n### Benefits\n- Independent scalability\n- Clean separation of concerns\n- Ease of testing and maintenance',
        category: 'Technology',
        tags: ['WebDev', 'Architecture', 'NodeJS'],
        coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
        author: {
          id: authorId,
          name: 'Demo User',
          avatar: 'https://ui-avatars.com/api/?name=Demo+User&background=7C3AED&color=ffffff&bold=true',
          role: 'Tech Writer'
        },
        status: 'published',
        likesCount: 142,
        readingTime: '2 min read'
      },
      {
        title: 'Modern JavaScript Patterns Every Developer Should Master',
        description: 'A deep dive into elegant modern JS techniques: closures, async generators, proxy objects, and clean functional pipelines.',
        content:
          '## Modern JavaScript\nVanilla JavaScript has evolved tremendously over the past few years. Features that once required heavy external libraries are now built directly into the engine, fast, reliable, and expressive.\n\n### The Power of Proxies for Reactive State\nProxies allow you to intercept and customize fundamental operations for objects, such as property lookup, assignment, and enumeration.',
        category: 'Programming',
        tags: ['JavaScript', 'Coding', 'WebDev'],
        coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
        author: {
          id: authorId,
          name: 'Alex Morgan',
          avatar: 'https://ui-avatars.com/api/?name=Alex+Morgan&background=3B82F6&color=ffffff&bold=true',
          role: 'Software Architect'
        },
        status: 'published',
        likesCount: 98,
        readingTime: '3 min read'
      },
      {
        title: 'Minimalist Workspaces: Designing for Focus & Creativity',
        description: 'How reducing visual clutter and optimizing your physical workspace dramatically enhances creative flow and reduces mental fatigue.',
        content:
          '## The Psychology of Space\nOur physical environment directly influences our cognitive load. When our desks are chaotic, our brains expend subconscious bandwidth processing the surrounding visual noise.\n\n### Simple Principles:\n1. Keep only essential tools on the desk surface.\n2. Curate natural lighting and warm ergonomics.\n3. Add living greenery for calm and focus.',
        category: 'Lifestyle',
        tags: ['Lifestyle', 'Minimalism', 'Productivity'],
        coverImage: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
        author: {
          id: authorId,
          name: 'Sophia Patel',
          avatar: 'https://ui-avatars.com/api/?name=Sophia+Patel&background=EC4899&color=ffffff&bold=true',
          role: 'Lifestyle Essayist'
        },
        status: 'published',
        likesCount: 75,
        readingTime: '3 min read'
      },
      {
        title: 'The Science of Deep Work: Reclaiming Focus in a Distracted World',
        description: 'How neuroscience and deliberate cognitive training can help you produce high-value output and protect your mental energy.',
        content:
          '## Deep Work in the Knowledge Economy\nThe ability to perform deep work is rapidly becoming one of the rarest, most prized skills in our modern economy.\n\n### Key Protocols:\n- Time-block 90-minute distraction-free sprints.\n- Eliminate ambient pings and notifications.\n- Establish a consistent pre-work ritual.',
        category: 'Education',
        tags: ['Focus', 'Education', 'Productivity'],
        coverImage: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=80',
        author: {
          id: authorId,
          name: 'Sophia Patel',
          avatar: 'https://ui-avatars.com/api/?name=Sophia+Patel&background=10B981&color=ffffff&bold=true',
          role: 'Research Fellow'
        },
        status: 'published',
        likesCount: 120,
        readingTime: '3 min read'
      }
    ];

    await Blog.insertMany(seedBlogs);
    console.log('Seeded initial blog posts in MongoDB.');
  }
}

// ============================================================================
// ROUTES
// ============================================================================

app.get('/', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

PUBLIC_HTML_PAGES.forEach((page) => {
  app.get(`/${page}`, (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, page));
  });
});

// Lazily ensure MongoDB connection for /api/* serverless requests without running seeding
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    return next();
  } catch (error) {
    console.error('Database connection error:', error.message);
    if (req.path === '/health') {
      return next();
    }
    return res.status(503).json({
      success: false,
      message: 'Database connection unavailable. Please try again later.'
    });
  }
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the Blogify REST API',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    endpoints: {
      health: 'GET /api/health',
      register: 'POST /api/users/register',
      login: 'POST /api/users/login',
      getProfile: 'GET /api/users/me',
      updateProfile: 'PUT /api/users/profile',
      createBlog: 'POST /api/blogs',
      getMyBlogs: 'GET /api/blogs/my',
      getAllBlogs: 'GET /api/blogs',
      getBlogById: 'GET /api/blogs/:id',
      updateBlog: 'PUT /api/blogs/:id',
      deleteBlog: 'DELETE /api/blogs/:id',
      likeBlog: 'PATCH /api/blogs/:id/like'
    }
  });
});

/**
 * Register User Endpoint
 * POST /api/users/register
 */
app.post('/api/users/register', registerLimiter, async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Name is required (at least 2 characters)'
      });
    }

    if (!email || typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    if (!process.env.JWT_SECRET || !String(process.env.JWT_SECRET).trim()) {
      console.error('Register error: JWT_SECRET is not configured.');
      return res.status(500).json({
        success: false,
        message: 'Server authentication configuration error'
      });
    }

    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name.trim())}&background=7C3AED&color=ffffff&bold=true`
    });

    const token = generateToken(newUser._id);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: newUser.toJSON()
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }
    console.error('Error during registration:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during registration'
    });
  }
});

/**
 * Login User Endpoint
 * POST /api/users/login
 */
app.post('/api/users/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      !email ||
      typeof email !== 'string' ||
      !password ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email and password'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Account is disabled. Please contact support.'
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    if (!process.env.JWT_SECRET || !String(process.env.JWT_SECRET).trim()) {
      console.error('Login error: JWT_SECRET is not configured.');
      return res.status(500).json({
        success: false,
        message: 'Server authentication configuration error'
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: user.toJSON()
    });
  } catch (error) {
    console.error('Error during login:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during login'
    });
  }
});

/**
 * Create Blog Endpoint
 * POST /api/blogs
 */
app.post('/api/blogs', protect, blogWriteLimiter, async (req, res) => {
  try {
    const { title, description, content, category, tags, coverImage, status, readingTime } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Title is required'
      });
    }

    if (!description || typeof description !== 'string' || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Description is required'
      });
    }

    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Content is required'
      });
    }

    const cleanCategory = category && typeof category === 'string' && category.trim()
      ? category.trim()
      : 'Technology';
    const formattedTags = formatTags(tags, cleanCategory);

    const defaultCover =
      'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80';
    let finalCoverImage = defaultCover;
    if (coverImage !== undefined && coverImage !== null && String(coverImage).trim() !== '') {
      if (!isValidHttpUrl(coverImage)) {
        return res.status(400).json({
          success: false,
          message: 'Cover image must be a valid http(s) URL'
        });
      }
      finalCoverImage = coverImage.trim();
    }

    const validStatus = status === 'draft' ? 'draft' : 'published';

    const newBlog = await Blog.create({
      title: title.trim(),
      description: description.trim(),
      content: content.trim(),
      category: cleanCategory,
      tags: formattedTags,
      coverImage: finalCoverImage,
      author: {
        id: req.user._id.toString(),
        name: req.user.name,
        avatar:
          req.user.avatar ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(req.user.name)}&background=7C3AED&color=ffffff&bold=true`,
        role: req.user.bio ? req.user.bio.split(',')[0] : 'Contributor'
      },
      status: validStatus,
      readingTime: readingTime || calculateReadingTime(content),
      publishedAt: new Date()
    });

    return res.status(201).json({
      success: true,
      message: 'Blog created successfully',
      blog: newBlog.toJSON()
    });
  } catch (error) {
    console.error('Error creating blog:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while creating blog'
    });
  }
});

/**
 * Get Authenticated User's Blogs (Published + Drafts)
 * GET /api/blogs/my
 */
app.get('/api/blogs/my', protect, async (req, res) => {
  try {
    const andConditions = [{ 'author.id': req.user._id.toString() }];

    if (req.query.status && ['published', 'draft'].includes(req.query.status)) {
      andConditions.push({ status: req.query.status });
    }
    if (
      typeof req.query.category === 'string' &&
      req.query.category.trim() &&
      req.query.category.trim().toLowerCase() !== 'all'
    ) {
      andConditions.push({
        category: new RegExp(`^${escapeRegex(req.query.category.trim())}$`, 'i')
      });
    }
    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const searchRegex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      andConditions.push({
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { category: searchRegex },
          { tags: searchRegex }
        ]
      });
    }

    const query = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };
    const blogs = await Blog.find(query).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: blogs.length,
      blogs: blogs.map((b) => b.toJSON())
    });
  } catch (error) {
    console.error('Error fetching user blogs:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while fetching your blogs'
    });
  }
});

/**
 * Get All Blogs Endpoint (Public published feed; drafts only visible to authenticated owner)
 * GET /api/blogs
 */
app.get('/api/blogs', optionalAuth, async (req, res) => {
  try {
    const requestedStatus = req.query.status;
    const requesterId = req.user ? req.user._id.toString() : null;

    if (!requesterId && requestedStatus === 'draft') {
      return res.status(200).json({
        success: true,
        count: 0,
        blogs: []
      });
    }

    const andConditions = [];

    if (!requesterId || requestedStatus === 'published') {
      andConditions.push({ status: 'published' });
    } else if (requestedStatus === 'draft') {
      andConditions.push({ status: 'draft', 'author.id': requesterId });
    } else {
      andConditions.push({
        $or: [{ status: 'published' }, { 'author.id': requesterId }]
      });
    }

    if (
      typeof req.query.category === 'string' &&
      req.query.category.trim() &&
      req.query.category.trim().toLowerCase() !== 'all'
    ) {
      andConditions.push({
        category: new RegExp(`^${escapeRegex(req.query.category.trim())}$`, 'i')
      });
    }
    if (req.query.authorId) {
      andConditions.push({ 'author.id': req.query.authorId });
    }
    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const searchRegex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      andConditions.push({
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { category: searchRegex },
          { tags: searchRegex }
        ]
      });
    }

    const query = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };
    const blogs = await Blog.find(query).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: blogs.length,
      blogs: blogs.map((b) => b.toJSON())
    });
  } catch (error) {
    console.error('Error fetching blogs:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while fetching blogs'
    });
  }
});

/**
 * Get Single Blog by ID
 * GET /api/blogs/:id
 */
app.get('/api/blogs/:id', optionalAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found'
      });
    }

    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found'
      });
    }

    if (blog.status === 'draft') {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required to access draft blog'
        });
      }
      if (!blog.author || blog.author.id !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to access this draft'
        });
      }
    }

    return res.status(200).json({
      success: true,
      blog: blog.toJSON()
    });
  } catch (error) {
    console.error('Error fetching blog:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while fetching blog'
    });
  }
});

/**
 * Update Blog by ID
 * PUT /api/blogs/:id
 */
app.put('/api/blogs/:id', protect, blogWriteLimiter, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found'
      });
    }

    const { title, description, content, category, tags, coverImage, status, readingTime } = req.body;
    const existingBlog = await Blog.findById(req.params.id);

    if (!existingBlog) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found'
      });
    }

    if (!existingBlog.author || existingBlog.author.id !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this blog'
      });
    }

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ success: false, message: 'Title cannot be empty' });
      }
      existingBlog.title = title.trim();
    }
    if (description !== undefined) {
      if (typeof description !== 'string' || !description.trim()) {
        return res.status(400).json({ success: false, message: 'Description cannot be empty' });
      }
      existingBlog.description = description.trim();
    }
    if (content !== undefined) {
      if (typeof content !== 'string' || !content.trim()) {
        return res.status(400).json({ success: false, message: 'Content cannot be empty' });
      }
      existingBlog.content = content.trim();
      existingBlog.readingTime = readingTime || calculateReadingTime(content);
    }
    if (typeof category === 'string' && category.trim()) existingBlog.category = category.trim();
    if (tags !== undefined) existingBlog.tags = formatTags(tags, existingBlog.category);
    if (coverImage !== undefined) {
      const defaultCover =
        'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80';
      if (typeof coverImage !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Cover image must be a valid URL string'
        });
      }
      const trimmedCover = coverImage.trim();
      if (trimmedCover && !isValidHttpUrl(trimmedCover)) {
        return res.status(400).json({
          success: false,
          message: 'Cover image must be a valid http(s) URL'
        });
      }
      existingBlog.coverImage = trimmedCover || defaultCover;
    }
    if (status === 'published' || status === 'draft') {
      if (existingBlog.status === 'draft' && status === 'published') {
        existingBlog.publishedAt = new Date();
      }
      existingBlog.status = status;
    }

    await existingBlog.save();

    return res.status(200).json({
      success: true,
      message: 'Blog updated successfully',
      blog: existingBlog.toJSON()
    });
  } catch (error) {
    console.error('Error updating blog:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while updating blog'
    });
  }
});

/**
 * Toggle Like Count on Blog
 * PATCH /api/blogs/:id/like
 */
app.patch('/api/blogs/:id/like', protect, likeLimiter, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found'
      });
    }

    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found'
      });
    }

    if (blog.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: 'Draft articles cannot be liked until published'
      });
    }

    const action = req.body && req.body.action === 'unlike' ? 'unlike' : 'like';
    blog.likesCount = action === 'unlike'
      ? Math.max(0, (blog.likesCount || 0) - 1)
      : (blog.likesCount || 0) + 1;

    await blog.save();

    return res.status(200).json({
      success: true,
      likesCount: blog.likesCount,
      blog: blog.toJSON()
    });
  } catch (error) {
    console.error('Error updating like count:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while updating likes'
    });
  }
});

/**
 * Delete Blog by ID
 * DELETE /api/blogs/:id
 */
app.delete('/api/blogs/:id', protect, blogWriteLimiter, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found'
      });
    }

    const existingBlog = await Blog.findById(req.params.id);
    if (!existingBlog) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found'
      });
    }

    if (!existingBlog.author || existingBlog.author.id !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this blog'
      });
    }

    await existingBlog.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Blog deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting blog:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while deleting blog'
    });
  }
});

/**
 * Get Authenticated User Profile
 * GET /api/users/me
 */
app.get('/api/users/me', protect, async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user.toJSON()
    });
  } catch (error) {
    console.error('Error fetching authenticated user:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while fetching profile'
    });
  }
});

/**
 * Update Authenticated User Profile (name, bio, avatar only)
 * PUT /api/users/profile
 */
app.put('/api/users/profile', protect, async (req, res) => {
  try {
    const { name, bio, avatar } = req.body || {};
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Name must be a string with at least 2 characters'
        });
      }
      user.name = name.trim();
    }

    if (bio !== undefined) {
      if (typeof bio !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Bio must be a valid string'
        });
      }
      if (bio.trim().length > 500) {
        return res.status(400).json({
          success: false,
          message: 'Bio cannot exceed 500 characters'
        });
      }
      user.bio = bio.trim();
    }

    if (avatar !== undefined) {
      if (typeof avatar !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Avatar must be a valid URL string'
        });
      }
      const trimmedAvatar = avatar.trim();
      if (trimmedAvatar && !isValidHttpUrl(trimmedAvatar)) {
        return res.status(400).json({
          success: false,
          message: 'Avatar must be a valid http(s) URL'
        });
      }
      user.avatar =
        trimmedAvatar ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=7C3AED&color=ffffff&bold=true`;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: user.toJSON()
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while updating profile'
    });
  }
});

// ============================================================================
// 404 & ERROR HANDLER
// ============================================================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

app.use((err, req, res, next) => {
  if (err && err.statusCode === 403) {
    return res.status(403).json({
      success: false,
      message: err.message || 'Forbidden'
    });
  }
  console.error('Unhandled server error:', err);
  return res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

// ============================================================================
// START SERVER
// ============================================================================

async function startServer() {
  try {
    await connectDB();
    if (!isProduction) {
      await seedInitialData();
    }

    app.listen(PORT, () => {
      console.log(`===============================================`);
      console.log(`Blogify Server running on http://localhost:${PORT}`);
      console.log(`Register API:    POST http://localhost:${PORT}/api/users/register`);
      console.log(`Login API:       POST http://localhost:${PORT}/api/users/login`);
      console.log(`Create Blog API: POST http://localhost:${PORT}/api/blogs`);
      console.log(`Get Blogs API:   GET  http://localhost:${PORT}/api/blogs`);
      console.log(`===============================================`);
    });
  } catch (error) {
    console.error('Failed to start Blogify Server:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
