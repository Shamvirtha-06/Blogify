/**
 * Blogify - Backend Server
 * Module 02: Backend Development using Node.js and Express.js
 * 
 * Features:
 * - Express.js REST API
 * - CORS enabled for frontend communication
 * - Temporary in-memory arrays for users and blogs
 * - Input validation & proper HTTP status codes
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// ============================================================================
// MIDDLEWARE
// ============================================================================

// Enable CORS for all incoming requests (allows frontend on any port/origin)
app.use(cors());

// Parse incoming JSON request bodies
app.use(express.json());

// Serve static assets (CSS, local webfonts, JS)
app.use('/css', express.static(path.join(__dirname, 'css')));
app.use('/webfonts', express.static(path.join(__dirname, 'webfonts')));
app.use('/js', express.static(path.join(__dirname, 'js')));

// ============================================================================
// IN-MEMORY DATA STORAGE
// ============================================================================

// Temporary in-memory array for registered users
const users = [
  {
    id: 'usr_demo_1',
    name: 'Demo User',
    email: 'demo@blogify.com',
    password: 'password123',
    avatar: 'https://ui-avatars.com/api/?name=Demo+User&background=7C3AED&color=ffffff&bold=true',
    createdAt: new Date().toISOString()
  }
];

// Temporary in-memory array for blogs
const blogs = [
  {
    id: 'blog_seed_1',
    title: 'Getting Started with Modern Web Architecture in 2026',
    description: 'A deep dive into decoupled frontends, lightweight micro-APIs, and clean modular structures.',
    content: '## Introduction\nModern web architecture emphasizes decoupling the frontend UI from the backend services.\n\n### Benefits\n- Independent scalability\n- Clean separation of concerns\n- Ease of testing and maintenance',
    category: 'Technology',
    tags: ['WebDev', 'Architecture', 'NodeJS'],
    coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    author: {
      id: 'usr_demo_1',
      name: 'Demo User',
      avatar: 'https://ui-avatars.com/api/?name=Demo+User&background=7C3AED&color=ffffff&bold=true'
    },
    status: 'published',
    likesCount: 142,
    createdAt: new Date().toISOString()
  },
  {
    id: 'blog_seed_2',
    title: 'Modern JavaScript Patterns Every Developer Should Master',
    description: 'A deep dive into elegant modern JS techniques: closures, async generators, proxy objects, and clean functional pipelines.',
    content: '## Modern JavaScript\nVanilla JavaScript has evolved tremendously over the past few years. Features that once required heavy external libraries are now built directly into the engine, fast, reliable, and expressive.\n\n### The Power of Proxies for Reactive State\nProxies allow you to intercept and customize fundamental operations for objects, such as property lookup, assignment, and enumeration.',
    category: 'Programming',
    tags: ['JavaScript', 'Coding', 'WebDev'],
    coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
    author: {
      id: 'usr_demo_1',
      name: 'Alex Morgan',
      avatar: 'https://ui-avatars.com/api/?name=Alex+Morgan&background=3B82F6&color=ffffff&bold=true'
    },
    status: 'published',
    likesCount: 98,
    createdAt: new Date().toISOString()
  },
  {
    id: 'blog_seed_3',
    title: 'Minimalist Workspaces: Designing for Focus & Creativity',
    description: 'How reducing visual clutter and optimizing your physical workspace dramatically enhances creative flow and reduces mental fatigue.',
    content: '## The Psychology of Space\nOur physical environment directly influences our cognitive load. When our desks are chaotic, our brains expend subconscious bandwidth processing the surrounding visual noise.\n\n### Simple Principles:\n1. Keep only essential tools on the desk surface.\n2. Curate natural lighting and warm ergonomics.\n3. Add living greenery for calm and focus.',
    category: 'Lifestyle',
    tags: ['Lifestyle', 'Minimalism', 'Productivity'],
    coverImage: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
    author: {
      id: 'usr_demo_1',
      name: 'Sophia Patel',
      avatar: 'https://ui-avatars.com/api/?name=Sophia+Patel&background=EC4899&color=ffffff&bold=true'
    },
    status: 'published',
    likesCount: 75,
    createdAt: new Date().toISOString()
  },
  {
    id: 'blog_seed_4',
    title: 'The Science of Deep Work: Reclaiming Focus in a Distracted World',
    description: 'How neuroscience and deliberate cognitive training can help you produce high-value output and protect your mental energy.',
    content: '## Deep Work in the Knowledge Economy\nThe ability to perform deep work is rapidly becoming one of the rarest, most prized skills in our modern economy.\n\n### Key Protocols:\n- Time-block 90-minute distraction-free sprints.\n- Eliminate ambient pings and notifications.\n- Establish a consistent pre-work ritual.',
    category: 'Education',
    tags: ['Focus', 'Education', 'Productivity'],
    coverImage: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=80',
    author: {
      id: 'usr_demo_1',
      name: 'Sophia Patel',
      avatar: 'https://ui-avatars.com/api/?name=Sophia+Patel&background=10B981&color=ffffff&bold=true'
    },
    status: 'published',
    likesCount: 120,
    createdAt: new Date().toISOString()
  }
];

// ============================================================================
// ROUTES
// ============================================================================

/**
 * Root / Health Check Route
 * GET /
 */
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the Blogify REST API (Module 02: Node.js & Express.js)',
    endpoints: {
      register: 'POST /api/users/register',
      login: 'POST /api/users/login',
      createBlog: 'POST /api/blogs',
      getAllBlogs: 'GET /api/blogs',
      getAllUsers: 'GET /api/users'
    }
  });
});

/**
 * Requirement 2: Register User Endpoint
 * POST /api/users/register
 * Accepts: { name, email, password }
 */
app.post('/api/users/register', (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Basic Input Validation
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Name is required'
      });
    }

    if (!email || typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Basic email format check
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

    // 2. Check if user already exists
    const existingUser = users.find(u => u.email.toLowerCase() === normalizedEmail);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // 3. Create new user and push to in-memory array
    const newUser = {
      id: 'usr_' + Date.now(),
      name: name.trim(),
      email: normalizedEmail,
      password: password, // Note: Module 02 uses plain in-memory storage; hashing in later modules
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name.trim())}&background=7C3AED&color=ffffff&bold=true`,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);

    // 4. Return success response (do not expose password in response)
    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        avatar: newUser.avatar,
        createdAt: newUser.createdAt
      }
    });
  } catch (error) {
    console.error('Error during registration:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during registration'
    });
  }
});

/**
 * Requirement 3: Login User Endpoint
 * POST /api/users/login
 * Accepts: { email, password }
 */
app.post('/api/users/login', (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Basic Input Validation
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

    // 2. Find user in in-memory array
    const user = users.find(u => u.email.toLowerCase() === normalizedEmail && u.password === password);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // 3. Return success response (do not expose password)
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        createdAt: user.createdAt
      }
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
 * Requirement 4: Create Blog Endpoint
 * POST /api/blogs
 * Accepts: { title, description, content, category, tags, coverImage }
 */
app.post('/api/blogs', (req, res) => {
  try {
    const { title, description, content, category, tags, coverImage, author } = req.body;

    // 1. Basic Input Validation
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

    // 2. Format tags (array or comma-separated string)
    let formattedTags = [];
    if (Array.isArray(tags)) {
      formattedTags = tags.map(t => String(t).trim()).filter(Boolean);
    } else if (typeof tags === 'string' && tags.trim()) {
      formattedTags = tags.split(',').map(t => t.trim()).filter(Boolean);
    }
    if (formattedTags.length === 0) {
      formattedTags = [category || 'General'];
    }

    // 3. Default cover image if not provided
    const defaultCover = 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80';
    const finalCoverImage = (coverImage && typeof coverImage === 'string' && coverImage.trim()) 
      ? coverImage.trim() 
      : defaultCover;

    // 4. Create new blog object and push to in-memory array
    const newBlog = {
      id: 'blog_' + Date.now(),
      title: title.trim(),
      description: description.trim(),
      content: content.trim(),
      category: category && typeof category === 'string' ? category.trim() : 'Technology',
      tags: formattedTags,
      coverImage: finalCoverImage,
      author: author || {
        id: 'usr_author',
        name: 'Blogify Author',
        avatar: 'https://ui-avatars.com/api/?name=Blogify+Author&background=7C3AED&color=ffffff&bold=true'
      },
      createdAt: new Date().toISOString()
    };

    blogs.unshift(newBlog);

    // 5. Return success response
    return res.status(201).json({
      success: true,
      message: 'Blog created successfully',
      blog: newBlog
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
 * Helper Route: Get All Blogs (useful for testing in Postman)
 * GET /api/blogs
 */
app.get('/api/blogs', (req, res) => {
  res.status(200).json({
    success: true,
    count: blogs.length,
    blogs: blogs
  });
});

/**
 * Helper Route: Get Single Blog by ID
 * GET /api/blogs/:id
 */
app.get('/api/blogs/:id', (req, res) => {
  const blog = blogs.find(b => b.id === req.params.id);
  if (!blog) {
    return res.status(404).json({
      success: false,
      message: 'Blog post not found'
    });
  }
  return res.status(200).json({
    success: true,
    blog: blog
  });
});

/**
 * Helper Route: Get All Users (for development inspection)
 * GET /api/users
 */
app.get('/api/users', (req, res) => {
  // Return users without exposing passwords
  const sanitizedUsers = users.map(({ password, ...rest }) => rest);
  res.status(200).json({
    success: true,
    count: sanitizedUsers.length,
    users: sanitizedUsers
  });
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

// ============================================================================
// START SERVER
// ============================================================================

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`🚀 Blogify Server running on http://localhost:${PORT}`);
    console.log(`📝 Register API:    POST http://localhost:${PORT}/api/users/register`);
    console.log(`🔑 Login API:       POST http://localhost:${PORT}/api/users/login`);
    console.log(`📰 Create Blog API: POST http://localhost:${PORT}/api/blogs`);
    console.log(`===============================================`);
  });
}

module.exports = app;
