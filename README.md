# TaskFlow – Kanban Board

**TaskFlow** is a modern, responsive full-stack Kanban Task Management application featuring **Kanban Board**, **Workspace Dashboard**, and **User Profile** views. Built with semantic **HTML5**, **CSS3**, **vanilla JavaScript**, and a zero-dependency **Python** REST API (`server.py`).

---

## Features

### 1. Kanban Board
- **Three-Column Workflow**: Organizes tasks into **To Do**, **In Progress**, and **Done** columns using CSS Grid (`grid-template-columns: repeat(3, 1fr)`).
- **Create, Move & Delete Tasks**: Add tasks with a title, priority (`Low`, `Medium`, `High`), and optional due date; drag and drop cards between columns or move them with quick `←` / `→` buttons and remove tasks with `✕`.
- **Search & Priority Filtering**: Real-time title search bar and priority filter pills (`All`, `High`, `Medium`, `Low`).
- **Live Completion Progress**: Header progress bar and task count badges update automatically as tasks move.

### 2. Workspace Dashboard
- **KPI Summary Cards**: Displays Total Tasks, In Progress, Completed (with completion percentage), and High Priority task counts.
- **Visual Breakdowns**: Live progress bars for **Tasks by Status** and **Tasks by Priority**.
- **Upcoming Deadlines**: Lists tasks sorted by nearest due date with status and priority indicators.

### 3. Profile & Preferences
- **Live Identity Card**: Displays user initials, customizable avatar accent color, role, email, bio, and personal task statistics.
- **Persisted Settings**: Edit Full Name, Role/Title, Email, Bio, Avatar Color, and Default Task Priority, saved to `profile.json` via `/api/profile`.

### 4. Backend Persistence & Offline Mode
- **Zero-Dependency Python Backend**: `server.py` serves static assets and exposes JSON REST endpoints backed by `tasks.json` and `profile.json`.
- **Automatic `localStorage` Fallback**: If opened directly without the Python server, the app seamlessly switches to **Local Storage Mode**.

### 5. Responsive Design
- Adapts cleanly on screens smaller than `700px` (`@media (max-width: 699px)`) by stacking columns vertically, expanding form inputs to full width, and preventing horizontal overflow.

---

## Technologies Used

- **HTML5**: Semantic elements (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<form>`, `<time>`)
- **CSS3**: CSS Custom Properties (`:root`), CSS Grid, Flexbox, Media Queries
- **JavaScript (ES6+)**: Fetch API, HTML5 Drag-and-Drop API, client-side view switching
- **Python 3 (Standard Library)**: `ThreadingHTTPServer`, `json`, `pathlib`, `threading`

---

## Project Folder Structure

```text
kanban-board/
├── .gitignore      # Ignores Python cache files and OS metadata
├── index.html      # Semantic HTML5 markup for Board, Dashboard, and Profile views
├── style.css       # Design tokens, responsive grid/flexbox layout, and component styles
├── script.js       # Frontend state, drag-and-drop, filters, and API integration
├── server.py       # Lightweight Python HTTP server & JSON REST API
├── tasks.json      # Persisted Kanban task data
├── profile.json    # Persisted user profile and workspace preferences
└── README.md       # Project documentation
```

---

## API Endpoints

When running `python server.py`, the backend exposes the following endpoints:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server health check |
| `GET` | `/api/tasks` | Retrieve all tasks from `tasks.json` |
| `POST` | `/api/tasks` | Create a new task |
| `PATCH` | `/api/tasks/<id>` | Update task status, title, priority, or due date |
| `DELETE` | `/api/tasks/<id>` | Delete a task by ID |
| `GET` | `/api/profile` | Retrieve user profile and preferences |
| `PUT` / `PATCH` | `/api/profile` | Update user profile and preferences in `profile.json` |

---

## How to Run Locally

### Option 1: Full-Stack Mode (Recommended)
1. Clone the repository:
   ```bash
   git clone https://github.com/srirangasaipotturi-cp/kanban-board.git
   cd kanban-board
   ```
2. Start the Python server (requires Python 3.8+):
   ```bash
   python server.py
   ```
3. Open **http://localhost:8080** in your browser.

### Option 2: Static / Offline Mode
- Double-click `index.html` to open it directly in your browser. Changes will automatically be saved in browser `localStorage`.

---

## Future Improvements

- Task editing modal for updating titles and due dates inline
- Custom columns and task tags/labels
- SQLite database support for multi-user environments
- Dark mode theme toggle
