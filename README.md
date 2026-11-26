# Blogify ✍️

> A modern, responsive blogging platform for sharing ideas, discovering stories, and connecting creative minds.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=flat&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat&logo=mongodb&logoColor=white)

---

## 📦 Module 03: Database Integration (MongoDB Atlas & Mongoose)

In this module, Blogify upgrades from temporary in-memory arrays to persistent **MongoDB Atlas** cloud storage with **Mongoose** schemas, environment-based configuration, and **bcryptjs** password hashing.

### ✨ Key Features in Module 03
- 🗄️ **MongoDB Atlas + Mongoose**: Persistent `User` and `Blog` collections configured via `config/db.js` and `models/`.
- 🔐 **Secure Credential Storage**: User passwords are salted and hashed with `bcryptjs` before saving and excluded from query projections (`select: false`).
- 🌐 **Environment Configuration**: Database URI and port managed safely via `dotenv` (`.env` excluded from Git via `.gitignore`, with `.env.example` template).
- 📝 **Full Database CRUD**: Homepage, individual blog details (`blog-details.html?id=...`), post creation/editing (`create-blog.html`), likes, and dashboard management (`dashboard.html`) persist directly in MongoDB.

---

## 📁 Project Structure

```
Blogify/
├── config/
│   └── db.js            # MongoDB Atlas connection helper (with Google DNS SRV support)
├── models/
│   ├── User.js          # Mongoose User schema with bcryptjs password hashing
│   └── Blog.js          # Mongoose Blog schema with clean id serialization
├── css/
│   ├── all.min.css      # Local Font Awesome styles
│   └── style.css        # Core styling, variables, dark/light theme
├── js/
│   ├── auth.js          # Auth client handling register & login fetch calls
│   ├── blog.js          # Blog editor, details view, Markdown renderer, comments
│   ├── dashboard.js     # Dashboard metrics and post management via APIs
│   └── script.js        # Global UI, theme manager, homepage feed & likes
├── webfonts/            # Local Font Awesome fonts
├── .env.example         # Environment variable template
├── .gitignore           # Excludes node_modules and .env secrets
├── index.html           # Homepage & featured articles feed
├── blog-details.html    # Full post reading view with interactions
├── create-blog.html     # Editor connected to POST / PUT /api/blogs
├── dashboard.html       # User dashboard and analytics
├── login.html           # Sign In connected to POST /api/users/login
├── register.html        # Registration connected to POST /api/users/register
├── package.json         # Node.js dependencies and scripts
└── server.js            # Express backend server connected to MongoDB Atlas
```

---

## 🚀 Quick Start Guide

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and add your MongoDB Atlas connection string:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/blogify?retryWrites=true&w=majority
```

### 3. Start the Server
```bash
npm start
```
*Or run in auto-reload development mode:*
```bash
npm run dev
```

### 4. Open the Frontend
- Visit `http://localhost:5000/index.html` directly, or
- Open `index.html` with **VS Code Live Server**.

---

## 🔌 REST API Reference

### Authentication
- `POST /api/users/register` — Register a new user (hashes password with `bcryptjs`).
- `POST /api/users/login` — Authenticate user credentials against MongoDB.
- `GET /api/users` — List sanitized user profiles (passwords excluded).

### Blogs
- `GET /api/blogs` — Retrieve all blogs from MongoDB (supports `?status=`, `?category=`, `?authorId=`).
- `GET /api/blogs/:id` — Retrieve a single blog post by MongoDB ObjectId.
- `POST /api/blogs` — Create and store a new blog post in MongoDB.
- `PUT /api/blogs/:id` — Update an existing blog post or publish a draft.
- `PATCH /api/blogs/:id/like` — Increment or decrement `likesCount` in MongoDB.
- `DELETE /api/blogs/:id` — Delete a blog post from MongoDB.
- `GET /` — Health check, database connection state, and endpoint index.

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
