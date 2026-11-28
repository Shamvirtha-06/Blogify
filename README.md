# Blogify

> A full-stack personal blogging platform for writing, publishing, discovering, and managing articles with JWT authentication, MongoDB Atlas persistence, and a responsive light/dark interface.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=flat&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB%20Atlas-47A248?style=flat&logo=mongodb&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-7C3AED?style=flat)

---

## Overview

**Blogify** is a full-stack web application that pairs a responsive multi-page frontend (`HTML5`, `CSS3`, vanilla `JavaScript`) with a `Node.js` / `Express.js` REST API backed by `MongoDB Atlas` and `Mongoose`. Writers can register and sign in securely using JSON Web Tokens (`JWT`), compose Markdown-formatted stories with cover image presets and live previews, manage drafts and published posts from a private author dashboard, edit their public author profile, and interact with published stories.

---

## Key Features

- **User Registration & Login**: Account creation and sign-in with client-side validation, password strength feedback, password visibility toggles, and Remember Me (`localStorage` vs `sessionStorage`) support.
- **JWT Authentication & Ownership Protection**: Stateless `Authorization: Bearer <token>` authentication powered by `jsonwebtoken` and `bcryptjs` password hashing, plus server-enforced author ownership on private reads, edits, and deletions.
- **Protected Author Dashboard**: Authenticated workspace (`dashboard.html`) displaying personal article analytics (total blogs, published count, drafts count, total likes), status tabs (`All`, `Published`, `Drafts`), search, and safe delete confirmation modals.
- **Full Blog CRUD**: Create, read, update, and delete articles via `create-blog.html` and `blog-details.html`, including a Markdown formatting toolbar, word count, reading time estimation, and live article preview modal.
- **Draft & Published Workflows**: Save unfinished posts as `draft` or publish them immediately. **Public blog feeds only show `published` posts, and `draft` articles are accessible exclusively to their authenticated owners.**
- **Search & Category Filters**: Filter articles by category (`Technology`, `Lifestyle`, `Education`, `Travel`, `Health`, `Programming`) and keyword search across titles, descriptions, categories, and tags.
- **User Profile Editing**: View and update your authenticated profile (`name`, `bio`, `avatar` URL) directly from the dashboard profile modal (`GET /api/users/me` and `PUT /api/users/profile`), with read-only email protection.
- **Like / Unlike Functionality**: Readers can like or unlike published articles via `PATCH /api/blogs/:id/like`; draft posts cannot be liked until published.
- **Responsive Design & Theme Support**: Adaptive layout tested across small phones (`320px`–`480px`), tablets (`768px`), and desktops (`1280px`), complete with mobile hamburger navigation and persistent Light/Dark mode.

---

## Technologies Used

| Layer | Technologies |
|---|---|
| **Frontend** | HTML5, CSS3 (Custom Properties, Flexbox, CSS Grid), Vanilla JavaScript (ES6+), Font Awesome |
| **Backend** | Node.js (18+), Express.js (`^4.19.2`), `cors`, `dotenv` |
| **Database & ODM** | MongoDB Atlas, Mongoose (`^9.13.1`) |
| **Authentication & Security** | JSON Web Tokens (`jsonwebtoken ^9.0.3`), `bcryptjs ^3.0.3`, `helmet`, `express-rate-limit` |

---

## Project Structure

```text
Blogify/
├── api/
│   └── index.js              # Vercel serverless entry point exporting the Express app
├── config/
│   └── db.js                 # Cached MongoDB Atlas connection helper for serverless & Node runtimes
├── middleware/
│   └── auth.js               # JWT authentication middleware (`protect`, `optionalAuth`, `isActive` check)
├── models/
│   ├── Blog.js               # Mongoose Blog schema and JSON serialization
│   └── User.js               # Mongoose User schema with bcryptjs hashing and `isActive` flag
├── public/
│   ├── css/
│   │   ├── all.min.css       # Local Font Awesome stylesheet
│   │   └── style.css         # Core theme variables, components, and responsive breakpoints
│   ├── js/
│   │   ├── auth.js           # Registration, login, safe redirect validation, JWT session helpers
│   │   ├── blog.js           # Blog editor, sanitized Markdown links, details interactions
│   │   ├── dashboard.js      # Protected author dashboard stats, filtering, delete & profile modals
│   │   └── script.js         # Dynamic API URL helper, theme toggle, safe toasts, homepage feed & likes
│   ├── webfonts/             # Local Font Awesome font assets
│   ├── index.html            # Public homepage with featured spotlight, search, and category filters
│   ├── blog-details.html     # Article reader view with likes, bookmarks, share modal, and comments
│   ├── create-blog.html      # Protected Markdown blog editor (Create & Edit modes)
│   ├── dashboard.html        # Protected author dashboard and profile editor
│   ├── login.html            # User sign-in page
│   └── register.html         # User registration page
├── .env.example              # Environment variable template (placeholders only)
├── .gitignore                # Excludes node_modules, .env, and OS/editor artifacts
├── LICENSE                   # MIT License
├── package.json              # Project metadata, Node engine constraint, and npm scripts
├── package-lock.json         # Locked dependency tree
├── README.md                 # Project documentation
├── server.js                 # Express server, lazy /api DB middleware, Helmet CSP, CORS, rate limits & API
└── vercel.json               # Vercel API rewrites and static security headers
```

---

## Prerequisites

- **Node.js** `>= 18.0.0`
- **npm** (bundled with Node.js)
- **MongoDB Atlas** cluster (or compatible MongoDB connection URI)

---

## Installation & Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/Shamvirtha-06/Blogify.git
   cd Blogify
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create your environment file**
   Copy `.env.example` to `.env` in the project root:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*

4. **Configure environment variables in `.env`**
   Replace the placeholder values with your own configuration (never commit `.env` to version control).

---

## Environment Variables

| Variable | Required | Example Placeholder | Description |
|---|---|---|---|
| `PORT` | No | `5000` | Port the Express server listens on (defaults to `5000`). |
| `MONGO_URI` | **Yes** | `mongodb+srv://<username>:<password>@<cluster-url>/blogify?retryWrites=true&w=majority` | MongoDB Atlas connection string. |
| `JWT_SECRET` | **Yes** | `your_secure_jwt_secret` | Strong random secret used to sign and verify JWT tokens. |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration window (defaults to `7d`). |
| `DNS_SERVERS` | No | `8.8.8.8,8.8.4.4` | Optional comma-separated DNS servers for local networks where ISP DNS blocks MongoDB Atlas SRV lookups. |
| `CORS_ORIGIN` | Production | `https://<your-frontend-origin>` | Comma-separated list of approved production origins for cross-origin API requests. Same-origin, `localhost`, and `127.0.0.1` are allowed automatically. |

Example `.env` template (using placeholders only):

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/blogify?retryWrites=true&w=majority
JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=7d
# DNS_SERVERS=8.8.8.8,8.8.4.4
# CORS_ORIGIN=https://<your-app-domain>
```

---

## Running the Application

1. **Start the production server**
   ```bash
   npm start
   ```
   This executes `node server.js`, connects to MongoDB Atlas, seeds initial sample content if the database is empty, and serves both the frontend pages and REST API on `http://localhost:5000` (or the configured `PORT`).

2. **Optional development mode (auto-restart via `nodemon`)**
   ```bash
   npm run dev
   ```

3. **Access the app**
   - Open `http://localhost:5000/` in your browser (recommended same-origin mode).
   - If you serve the HTML files inside `public/` separately via VS Code Live Server (`localhost` / `127.0.0.1` on another port) or `file://`, the frontend automatically targets `http://localhost:5000` for API requests.

---

## API Reference

All protected endpoints expect an `Authorization: Bearer <token>` header.

### Health & System

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Returns API status, database connection state (`connected` / `disconnected`), and endpoint directory. |

### Authentication & User Profile

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/users/register` | Public (Rate-limited) | Registers a new user (`name`, `email`, `password`), hashes password with `bcryptjs`, and returns `{ success, token, user }`. |
| `POST` | `/api/users/login` | Public (Rate-limited) | Validates credentials (`403` if `isActive === false`) and returns `{ success, token, user }`. |
| `GET` | `/api/users/me` | **Protected** (`protect`) | Verifies the JWT and returns the authenticated user's profile (excluding password hash). |
| `PUT` | `/api/users/profile` | **Protected** (`protect`) | Updates only the authenticated user's `name`, `bio`, and `avatar` URL (email and ID changes are blocked). |

### Blogs & Interactions

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/blogs` | Optional (`optionalAuth`) | Retrieves blogs. Unauthenticated visitors and non-owners receive **published posts only**. Supports query params: `?search=`, `?category=`, `?status=`, `?authorId=`. |
| `GET` | `/api/blogs/my` | **Protected** (`protect`) | Returns all blogs (`published` and `draft`) owned by the authenticated user. Supports `?status=`, `?category=`, and `?search=`. |
| `GET` | `/api/blogs/:id` | Optional (`optionalAuth`) | Retrieves a single blog by ID. Draft posts require a valid Bearer token from the post owner (`401` if unauthenticated, `403` if another user). |
| `POST` | `/api/blogs` | **Protected** (`protect`, Rate-limited) | Creates a new blog post (`published` or `draft`). Author identity is derived strictly from `req.user` on the server. |
| `PUT` | `/api/blogs/:id` | **Protected** (`protect`, Rate-limited) | Updates an existing blog post. Enforces ownership (`403` if requester is not the author). |
| `DELETE` | `/api/blogs/:id` | **Protected** (`protect`, Rate-limited) | Deletes a blog post. Enforces ownership (`403` if requester is not the author). |
| `PATCH` | `/api/blogs/:id/like` | **Protected** (`protect`, Rate-limited) | Increments or decrements `likesCount` (`{ "action": "like" \| "unlike" }`). Rejects draft posts with HTTP `400`. |

### Visibility Rules for Published vs. Draft Posts

- **Public Blog Feed (`GET /api/blogs`)**: Always filters to `status: 'published'` for unauthenticated requests. If an authenticated user queries `GET /api/blogs?status=draft`, only drafts owned by that authenticated user are returned.
- **Author Dashboard (`GET /api/blogs/my`)**: Requires a valid JWT and returns both `published` and `draft` posts belonging exclusively to `req.user`.
- **Single Post (`GET /api/blogs/:id`)**: Published posts are publicly readable; `draft` posts are hidden unless the request includes a valid JWT belonging to the blog's author.

### Query Parameter Examples

- Filter by category: `GET /api/blogs?category=Technology`
- Search by keyword (matches title, description, category, or tags): `GET /api/blogs?search=architecture`
- Combine category and search: `GET /api/blogs?category=Programming&search=node`
- Filter authenticated author's drafts: `GET /api/blogs/my?status=draft` (with `Authorization: Bearer <token>`)

---

## Deployment Preparation (Render & Vercel)

Blogify supports both persistent Node.js hosting (**Render**) and serverless hosting (**Vercel**):

### Option A: Vercel Serverless + Static CDN (`public/`, `api/index.js`, `vercel.json`)
1. Connect `Shamvirtha-06/Blogify` in the Vercel dashboard (Framework Preset: **Other**).
2. Static assets in `public/` are served from the Vercel Edge CDN with security headers mirrored in `vercel.json`, while `/api/(.*)` rewrites to `api/index.js` (exporting the Express app from `server.js` with cached lazy `connectDB()` handling).
3. Configure Environment Variables in Vercel: `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d` (and `CORS_ORIGIN` only if needed). Do not set `PORT` or `DNS_SERVERS`.
4. Ensure MongoDB Atlas **Network Access** permits Vercel's dynamic outbound IPs (`0.0.0.0/0` with strong credentials).

### Option B: Node.js Web Service (Render)
1. Connect `Shamvirtha-06/Blogify` with Build Command `npm install`, Start Command `npm start`, and Node `>= 18.0.0`.
2. Set `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, and `CORS_ORIGIN` (if cross-origin access is needed), and allow Render outbound access in MongoDB Atlas **Network Access**.

---

## Testing & Security Notes

### Security Measures
- **Password & Account Security**: Passwords are salted and hashed with `bcryptjs`, excluded via `select: false`, and deactivated accounts (`isActive === false`) are rejected on both login (`403`) and JWT verification (`401`).
- **Token & Ownership Validation**: Protected routes validate JWT signatures (`middleware/auth.js`) and derive/verify blog ownership from `req.user`.
- **XSS, Open Redirect & Header Hardening**: Login `?redirect=` destinations are restricted to allowlisted same-origin pages, Markdown links and cover/avatar URLs allow only `http:`/`https:`, toasts render text via `textContent`, `helmet` enforces CSP/HSTS/anti-framing headers on Express responses (mirrored in `vercel.json` for static files), and `express-rate-limit` throttles auth, write, and like endpoints.
- **CORS & Static File Isolation**: `server.js` restricts cross-origin requests to same-origin hosts, `localhost`/`127.0.0.1`, and `CORS_ORIGIN`, serving only `public/` assets (`dotfiles: 'ignore'`).

### Testing Notes
- Verify JavaScript syntax with `node -c server.js`, `node -c api/index.js`, `node -c config/db.js`, and `node -c public/js/*.js`.
- Verify API health (`GET /api/health`), authentication, ownership guards (`401`/`403`), draft like rejection (`400`), rate limiting (`429`), and CRUD endpoints.
- Verify frontend layouts across mobile (`320px`, `360px`, `375px`, `414px`, `480px`), tablet (`768px`), and desktop (`1280px`) viewports.

---

## Screenshots

*(Placeholder section — replace these placeholders with captured screenshots from your running instance if desired.)*

| View | Placeholder |
|---|---|
| **Homepage & Spotlight Feed** | `[Placeholder: Homepage featuring spotlight article, search bar, and category filters]` |
| **Article Details & Reactions** | `[Placeholder: Full article view with Markdown rendering, likes, share modal, and comments]` |
| **Author Dashboard & Analytics** | `[Placeholder: Protected author dashboard showing stats cards, filter tabs, and post table]` |
| **Create / Edit Blog Editor** | `[Placeholder: Markdown blog editor with cover presets and live preview modal]` |
| **Author Profile Modal** | `[Placeholder: Editable profile modal for updating name, bio, and avatar URL]` |
| **Mobile Responsive View (320px–480px)** | `[Placeholder: Small-screen layout with hamburger drawer and stacked cards]` |

---

## Author & Repository

- **Author**: [Shamvirtha-06](https://github.com/Shamvirtha-06)
- **Repository**: [https://github.com/Shamvirtha-06/Blogify](https://github.com/Shamvirtha-06/Blogify)

---

## License

This project is licensed under the [MIT License](LICENSE).
