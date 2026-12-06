# TaskFlow – Kanban Board

A modern, responsive full-stack Kanban Task Management Board built with **HTML5**, **CSS3**, **vanilla JavaScript**, and a zero-dependency **Python** REST backend (`server.py` + `tasks.json`).

## Features

- **Three-Column Kanban Layout**: Displays **To Do**, **In Progress**, and **Done** columns side by side on desktop using CSS Grid (`repeat(3, 1fr)`).
- **Working Backend Persistence**: `server.py` serves the frontend and exposes `/api/tasks` endpoints (`GET`, `POST`, `PATCH`, `DELETE`) backed by `tasks.json` (with automatic `localStorage` fallback if opened directly as a static file).
- **Add, Move & Delete Tasks**: Create tasks with title, priority (`Low`, `Medium`, `High`), and optional due date; drag and drop cards between columns or use quick `←` / `→` move buttons.
- **Search & Priority Filtering**: Real-time title search and priority filter pills (`All`, `High`, `Medium`, `Low`).
- **Live Progress & Sync Indicator**: Header completion progress bar (`X / Y done`) and live backend connection badge.
- **Responsive Design**: Stacks columns vertically and adapts all form controls below `700px` without horizontal scrolling.

## Technologies Used

- **HTML5**: Semantic markup (`<header>`, `<main>`, `<section>`, `<article>`, `<form>`, `<time>`)
- **CSS3**: CSS Variables (`:root`), CSS Grid, Flexbox, Media Queries
- **JavaScript (ES6+)**: Fetch API, Drag-and-Drop API, DOM state management
- **Python 3 (Standard Library)**: Lightweight `ThreadingHTTPServer` JSON API in `server.py`

## Project Folder Structure

```text
kanban-board/
├── index.html
├── style.css
├── script.js
├── server.py
├── tasks.json
└── README.md
```

## How to Run Locally

1. Open a terminal inside the `kanban-board/` directory.
2. Start the backend + frontend server:
   ```bash
   python server.py
   ```
3. Open **http://localhost:8080** in your browser.
