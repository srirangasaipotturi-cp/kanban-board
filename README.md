# TaskFlow – Kanban Board

A modern, responsive full-stack Kanban Task Management application with **Board**, **Dashboard**, and **Profile** views, built with **HTML5**, **CSS3**, **vanilla JavaScript**, and a zero-dependency **Python** REST backend (`server.py`).

## Features

- **Kanban Board View**:
  - Three-column layout (**To Do**, **In Progress**, **Done**) built with CSS Grid (`repeat(3, 1fr)`).
  - Add tasks with Title, Priority (`Low`, `Medium`, `High`), and optional Due Date.
  - Drag-and-drop cards between columns or move them with quick `←` / `→` buttons and delete with `✕`.
  - Real-time search and priority filter pills (`All`, `High`, `Medium`, `Low`).
- **Workspace Dashboard View**:
  - Live KPI summary cards (Total Tasks, In Progress, Completed + Completion Rate, High Priority).
  - Visual Status Distribution and Priority Breakdown progress charts.
  - Upcoming Deadlines list sorted by due date.
- **Profile & Preferences View**:
  - Live identity card with dynamic initials, avatar accent color swatches, and personal task stats.
  - Editable Name, Role, Email, Bio, Avatar Color, and Default Task Priority persisted to `profile.json` via `/api/profile`.
- **Backend & Offline Fallback**:
  - `server.py` serves the app and provides `/api/tasks` and `/api/profile` endpoints backed by `tasks.json` and `profile.json`.
  - Automatically falls back to `localStorage` when opened without the backend server.

## Technologies Used

- **HTML5**: Semantic markup (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<form>`, `<time>`)
- **CSS3**: CSS Variables (`:root`), CSS Grid, Flexbox, Media Queries
- **JavaScript (ES6+)**: Fetch API, Drag-and-Drop API, SPA view switching
- **Python 3 (Standard Library)**: `ThreadingHTTPServer` JSON API in `server.py`

## Project Folder Structure

```text
kanban-board/
├── .gitignore
├── index.html
├── style.css
├── script.js
├── server.py
├── tasks.json
├── profile.json
└── README.md
```

## How to Run Locally

1. Open a terminal inside the `kanban-board/` directory.
2. Start the server:
   ```bash
   python server.py
   ```
3. Open **http://localhost:8080** in your browser.
