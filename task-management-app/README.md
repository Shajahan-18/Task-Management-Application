# TaskFlow — Task Management Application

A responsive full-stack task manager built with **HTML, CSS, JavaScript, Node.js, Express, and MySQL**.

## Features

- User registration and login
- Password hashing with bcrypt
- JWT authentication (7-day token)
- Per-user task authorization: users can only access their own tasks
- Create, read, update, and delete tasks
- Update task status (To do / In progress / Completed)
- Priority labels and optional due dates
- Search tasks and filter by status or priority
- Dashboard counts and completion rate
- Responsive layout for desktop, tablet, and mobile

## Requirements

- Node.js 18+
- MySQL 8+ (or a compatible MySQL server)
- npm

## Setup

1. **Create the database and tables.** Open MySQL Workbench or phpMyAdmin and run the contents of `database.sql`.

2. **Install dependencies** from this project folder:

   ```bash
   npm install
   ```

3. **Configure environment variables.** Copy `.env.example` to `.env` and update your MySQL username/password. Set a long, random `JWT_SECRET`.

   ```bash
   cp .env.example .env
   ```

   Example for a local XAMPP MySQL setup (adjust credentials if needed):

   ```env
   PORT=3000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=task_manager
   JWT_SECRET=use_a_long_random_secret_here
   ```

4. **Start the app:**

   ```bash
   npm start
   ```

   For development with automatic restarts:

   ```bash
   npm run dev
   ```

5. Open **http://localhost:3000** in your browser. Register an account and create tasks.

## Project structure

```text
task-management-app/
├── public/
│   ├── app.js             # Frontend logic and API integration
│   ├── index.html         # Login, register, dashboard, task modal
│   └── styles.css         # Responsive UI
├── src/
│   ├── db.js              # MySQL connection pool
│   ├── middleware/
│   │   └── auth.js        # JWT authentication middleware
│   └── routes/
│       ├── auth.js        # Register and login API
│       └── tasks.js       # Task CRUD API
├── .env.example
├── .gitignore
├── database.sql
├── package.json
├── README.md
└── server.js
```

## API reference

All request/response bodies use JSON.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Sign in |

### Tasks (requires `Authorization: Bearer <token>`)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tasks` | List the signed-in user's tasks |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update a task |
| PATCH | `/api/tasks/:id/status` | Update task status |
| DELETE | `/api/tasks/:id` | Delete a task |
| GET | `/api/health` | Check server/database health |

### Example task payload

```json
{
  "title": "Complete DSA practice",
  "description": "Solve two array problems",
  "status": "in_progress",
  "priority": "high",
  "due_date": "2026-12-20"
}
```

Allowed status values: `todo`, `in_progress`, `done`  
Allowed priority values: `low`, `medium`, `high`

## Notes

- This is a learning/demo project. For production, use HTTPS, secure cookie-based authentication or carefully managed token storage, rate limiting, stronger validation, CSRF protections where applicable, and centralized logging.
- Real-time WebSocket updates are not included; the app refreshes task data after each successful action.
- Google Fonts are loaded from the web; the interface still works if the font service is unavailable.
