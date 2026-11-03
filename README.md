# Blogify ✍️

> A modern, responsive blogging platform for sharing ideas, discovering stories, and connecting creative minds.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=flat&logo=express&logoColor=white)

---

## 📦 Module 02: Backend Development (Node.js & Express.js)

In this module, the project introduces a standalone Node.js and Express.js backend server with RESTful API endpoints and connects the existing frontend forms using `fetch()`.

### ✨ Key Features in Module 02
- 🚀 **Express REST API Server**: Running on `http://localhost:5000`.
- 🌐 **CORS Enabled**: Cross-Origin Resource Sharing enabled for seamless frontend communication.
- 💾 **In-Memory Storage**: Temporary JavaScript arrays storing registered users and blogs during server runtime.
- 🛡️ **Input Validation & HTTP Status Codes**: Accurate validation returning `200`, `201`, `400`, `401`, and `500` status codes.
- 🔗 **Full Frontend Integration**: Register, Login, and Create Blog forms communicate directly with the backend APIs via `fetch()`.

---

## 📁 Project Structure

```
Blogify/
├── index.html           # Homepage & featured articles feed
├── blog-details.html    # Full post reading view with interactions
├── create-blog.html     # Editor connected to POST /api/blogs
├── dashboard.html       # User dashboard and analytics
├── login.html           # Sign In connected to POST /api/users/login
├── register.html        # Registration connected to POST /api/users/register
├── package.json         # Node.js dependencies and scripts
├── server.js            # Express backend server with in-memory storage & APIs
├── css/
│   └── style.css        # Core styling, variables, dark/light theme
└── js/
    ├── auth.js          # Auth client handling register & login fetch calls
    ├── blog.js          # Blog client handling create-blog fetch calls
    ├── dashboard.js     # Dashboard metrics and post management
    └── script.js        # Global UI interactions and navigation
```

---

## 🚀 Quick Start Guide

### 1. Install Backend Dependencies
Open your terminal in the project directory and run:
```bash
npm install
```

### 2. Start the Backend Server
```bash
npm start
```
*Or run in auto-reload development mode:*
```bash
npm run dev
```

You should see:
```
===============================================
🚀 Blogify Server running on http://localhost:5000
📝 Register API:    POST http://localhost:5000/api/users/register
🔑 Login API:       POST http://localhost:5000/api/users/login
📰 Create Blog API: POST http://localhost:5000/api/blogs
===============================================
```

### 3. Open the Frontend
- Open `index.html`, `login.html`, or `register.html` in your browser, or
- Right click `index.html` in VS Code and choose **"Open with Live Server"**.

---

## 🔌 REST API Reference

### 1. Register User
- **Method / URL**: `POST http://localhost:5000/api/users/register`
- **Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "password": "securepassword123"
  }
  ```
- **Responses**:
  - `201 Created`: User successfully registered.
  - `400 Bad Request`: Missing fields or email already registered.

### 2. Login User
- **Method / URL**: `POST http://localhost:5000/api/users/login`
- **Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "email": "jane@example.com",
    "password": "securepassword123"
  }
  ```
- **Responses**:
  - `200 OK`: Login successful, returns user object.
  - `400 Bad Request`: Missing email or password.
  - `401 Unauthorized`: Invalid credentials.

### 3. Create Blog
- **Method / URL**: `POST http://localhost:5000/api/blogs`
- **Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "title": "Mastering Full Stack Development",
    "description": "A beginner's journey from frontend templates to Express APIs.",
    "content": "Building APIs with Express simplifies web architecture...",
    "category": "Technology",
    "tags": ["NodeJS", "Express", "WebDev"],
    "coverImage": "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80"
  }
  ```
- **Responses**:
  - `201 Created`: Blog created and added to in-memory array.
  - `400 Bad Request`: Missing title, description, or content.

### 4. Helper Endpoints
- `GET http://localhost:5000/`: Health check and endpoint index.
- `GET http://localhost:5000/api/blogs`: Retrieve all blogs in memory.
- `GET http://localhost:5000/api/blogs/:id`: Retrieve single blog by ID.
- `GET http://localhost:5000/api/users`: Inspect registered users in memory.

---

## 🧪 Testing with Postman

1. **Launch Postman** and create a new collection called **"Blogify API"**.
2. **Test Register**:
   - Create a request with method **POST** and URL `http://localhost:5000/api/users/register`.
   - In the **Body** tab, select **raw** and set format to **JSON**.
   - Paste the sample registration JSON and click **Send**. Verify you receive a `201 Created` status code.
3. **Test Login**:
   - Create a request with method **POST** and URL `http://localhost:5000/api/users/login`.
   - Set **Body** to **raw** > **JSON** with the registered email and password.
   - Click **Send**. Verify you receive `200 OK`.
4. **Test Create Blog**:
   - Create a request with method **POST** and URL `http://localhost:5000/api/blogs`.
   - Provide the title, description, content, category, and tags in JSON.
   - Click **Send**. Verify you receive `201 Created`.
5. **Test GET Blogs**:
   - Send a **GET** request to `http://localhost:5000/api/blogs`.
   - Verify that your newly created blog is present in the response array.

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
