# Blogify ✍️

> A modern, responsive blogging platform for sharing ideas, discovering stories, and connecting creative minds.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)

---

## ✨ Features

- 🌓 **Dark / Light Theme Toggle**: Seamless theme switching with persistent user preference.
- 🔐 **Authentication System**: User registration, login, and session persistence using `localStorage`.
- 📝 **Post Creation & Publishing**: Rich blog editor to compose, tag, and publish articles.
- 📊 **Author Dashboard**: Track published posts, views, likes, and manage your articles.
- 🔍 **Explore & Filter**: Discover articles by category, tags, and search keywords.
- 📱 **Fully Responsive**: Optimized for desktop, tablet, and mobile devices.

---

## 📁 Project Structure

```
Blogify/
├── index.html           # Homepage & featured articles feed
├── blog-details.html    # Full post reading view with interactions
├── create-blog.html     # Editor for drafting and publishing articles
├── dashboard.html       # User dashboard and analytics
├── login.html           # User login page
├── register.html        # Account registration page
├── css/
│   └── style.css        # Core design styles, CSS variables, dark mode
└── js/
    ├── auth.js          # Authentication and user state management
    ├── blog.js          # Blog data handling, creation, and rendering
    ├── dashboard.js     # Dashboard metrics and post management
    └── script.js        # Global UI interactions and navigation
```

---

## 🚀 Getting Started

No build tools or server installation required!

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Shamvirtha-06/Blogify.git
   cd Blogify
   ```

2. **Run locally:**
   - Double-click `index.html` to open it in your browser, or
   - Use VS Code Live Server extension, or
   - Run a simple local HTTP server:
     ```bash
     python -m http.server 3000
     ```
     and open `http://localhost:3000`.

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
