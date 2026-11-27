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
| **Authentication & Security** | JSON Web Tokens (`jsonwebtoken ^9.0.3`), `bcryptjs ^3.0.3` |

---

## Project Structure

```text
Blogify/
├── config/
│   └── db.js                 # MongoDB Atlas connection helper (with optional DNS SRV config)
├── css/
│   ├── all.min.css           # Local Font Awesome stylesheet
│   └── style.css             # Core theme variables, components, and responsive breakpoints
├── js/
│   ├── auth.js               # Registration, login, JWT storage, and session verification helpers
│   ├── blog.js               # Blog creation/edit editor, Markdown renderer, and details interactions
│   ├── dashboard.js          # Protected author dashboard stats, table filtering, delete & profile modals
│   └── script.js             # Dynamic API URL helper, theme toggle, navbar state, homepage feed & likes
├── middleware/
│   └── auth.js               # JWT authentication middleware (`protect` and `optionalAuth`)
├── models/
│   ├── Blog.js               # Mongoose Blog schema and JSON serialization
│   └── User.js               # Mongoose User schema with bcryptjs pre-save hashing
├── webfonts/                 # Local Font Awesome font assets
├── .env.example              # Environment variable template (placeholders only)
├── .gitignore                # Excludes node_modules, .env, and OS/editor artifacts
├── index.html                # Public homepage with featured spotlight, search, and category filters
├── blog-details.html         # Article reader view with likes, bookmarks, share modal, and comments
├── create-blog.html          # Protected Markdown blog editor (Create & Edit modes)
├── dashboard.html            # Protected author dashboard and profile editor
├── login.html                # User sign-in page
├── register.html             # User registration page
├── LICENSE                   # MIT License
├── package.json              # Project metadata, Node engine constraint, and npm scripts
├── package-lock.json         # Locked dependency tree
├── README.md                 # Project documentation
└── server.js                 # Express server, static asset routing, CORS policy, and REST API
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
   - If you serve the HTML files separately via VS Code Live Server (`localhost` / `127.0.0.1` on another port) or `file://`, the frontend automatically targets `http://localhost:5000` for API requests.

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
| `POST` | `/api/users/register` | Public | Registers a new user (`name`, `email`, `password`), hashes password with `bcryptjs`, and returns `{ success, token, user }`. |
| `POST` | `/api/users/login` | Public | Validates credentials and returns `{ success, token, user }`. |
| `GET` | `/api/users/me` | **Protected** (`protect`) | Verifies the JWT and returns the authenticated user's profile (excluding password hash). |
| `PUT` | `/api/users/profile` | **Protected** (`protect`) | Updates only the authenticated user's `name`, `bio`, and `avatar` URL (email and ID changes are blocked). |
| `GET` | `/api/users` | Public | Returns a public user directory containing non-sensitive fields (`id`, `name`, `avatar`, `bio`). |

### Blogs & Interactions

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/blogs` | Optional (`optionalAuth`) | Retrieves blogs. Unauthenticated visitors and non-owners receive **published posts only**. Supports query params: `?search=`, `?category=`, `?status=`, `?authorId=`. |
| `GET` | `/api/blogs/my` | **Protected** (`protect`) | Returns all blogs (`published` and `draft`) owned by the authenticated user. Supports `?status=`, `?category=`, and `?search=`. |
| `GET` | `/api/blogs/:id` | Optional (`optionalAuth`) | Retrieves a single blog by ID. Draft posts require a valid Bearer token from the post owner (`401` if unauthenticated, `403` if another user). |
| `POST` | `/api/blogs` | **Protected** (`protect`) | Creates a new blog post (`published` or `draft`). Author identity is derived strictly from `req.user` on the server. |
| `PUT` | `/api/blogs/:id` | **Protected** (`protect`) | Updates an existing blog post. Enforces ownership (`403` if requester is not the author). |
| `DELETE` | `/api/blogs/:id` | **Protected** (`protect`) | Deletes a blog post. Enforces ownership (`403` if requester is not the author). |
| `PATCH` | `/api/blogs/:id/like` | Public | Increments or decrements `likesCount` (`{ "action": "like" \| "unlike" }`). Rejects draft posts with HTTP `400`. |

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

## Deployment Preparation (Node.js Hosting / Render)

Blogify is structured as a single Express service that serves both the static frontend assets and `/api/*` endpoints, ready for deployment preparation on a Node.js hosting platform such as **Render**:

1. **Create a Web Service** connected to your GitHub repository (`Shamvirtha-06/Blogify`).
2. **Build & Start Settings**:
   - **Runtime**: Node (`>= 18.0.0`, defined in `package.json` `engines`)
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
3. **Configure Environment Variables** in your hosting dashboard:
   - `MONGO_URI` — your MongoDB Atlas production connection URI
   - `JWT_SECRET` — a strong, unique production secret
   - `JWT_EXPIRES_IN` — e.g. `7d`
   - `CORS_ORIGIN` — comma-separated list of your production origin(s) if cross-origin access is needed (same-origin requests are permitted automatically)
   - *(Note: `PORT` is normally injected automatically by platforms such as Render; `DNS_SERVERS` is intended only for local ISP DNS troubleshooting and is typically unnecessary on cloud hosts.)*
4. **MongoDB Atlas Network Access**:
   - In MongoDB Atlas **Network Access**, allow outbound IP addresses from your hosting provider (or `0.0.0.0/0` if your host uses dynamic outbound IPs, paired with strong database user credentials and least-privilege Atlas role permissions).

*(Deployment to a live hosting environment is not performed in this repository setup; configure the environment variables and Atlas access rules above when deploying.)*

---

## Testing & Security Notes

### Security Measures
- **Password Security**: Passwords are salted and hashed with `bcryptjs` (`User` pre-save hook) and excluded from standard Mongoose queries via `select: false`.
- **Token & Ownership Validation**: Protected routes validate JWT signatures (`middleware/auth.js`) and load the current user from MongoDB on each request. Blog `POST`, `PUT`, and `DELETE` endpoints derive/verify ownership from `req.user` rather than trusting client-supplied author fields.
- **CORS & Static File Isolation**: `server.js` restricts cross-origin browser requests to same-origin hosts, `localhost`/`127.0.0.1`, and `CORS_ORIGIN` allowlisted origins, and mounts only `/css`, `/js`, `/webfonts`, and the six public HTML pages (`dotfiles: 'ignore'`, preventing exposure of `.env`, `server.js`, or config files).

### Testing Notes
- Verify JavaScript syntax with `node -c server.js` and `node -c js/*.js`.
- Verify API health (`GET /api/health`), authentication, ownership guards (`401`/`403`), draft like rejection (`400`), and CRUD endpoints against MongoDB Atlas.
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
