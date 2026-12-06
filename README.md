# TaskFlow – Kanban Board

A clean, beginner-friendly, responsive static Kanban Task Management Board built with **HTML5** and **CSS3**.

## Description

**TaskFlow – Kanban Board** demonstrates a modern dashboard layout using semantic HTML5, CSS Grid, Flexbox, reusable task card components, and CSS custom properties (variables). It organizes tasks across three workflow columns (**To Do**, **In Progress**, and **Done**) with priority badges and due dates.

## Features

- **Three-Column Kanban Layout**: Displays **To Do**, **In Progress**, and **Done** columns side by side on desktop using CSS Grid (`repeat(3, 1fr)`).
- **Task Count Indicators**: Each column header shows the number of tasks inside that column.
- **Reusable Task Cards**: Consistent `.task-card` styling with task title, priority badge (`.priority-high`, `.priority-medium`, `.priority-low`), and due date.
- **CSS Variables**: Centralized color palette, priority badge colors, shadows, and spacing tokens in `:root`.
- **Add Task Form UI**: Visual header form with accessible labels for task title, priority selector, and submit button.
- **Responsive Design**: Adapts cleanly on screens smaller than `700px` by stacking columns vertically and expanding the form controls to full width without horizontal scrolling.

## Technologies Used

- **HTML5** (Semantic markup: `<header>`, `<main>`, `<section>`, `<article>`, `<form>`, `<time>`)
- **CSS3** (CSS Grid, Flexbox, Custom Properties, Media Queries)
- **JavaScript** (`script.js` prepared as an empty file for future interactivity)

## Project Folder Structure

```text
kanban-board/
├── index.html
├── style.css
├── script.js
└── README.md
```

## How to Run Locally

1. Clone or download the project folder (`kanban-board/`).
2. Open the `kanban-board/` directory on your computer.
3. Double-click `index.html` to open it in your default web browser, or right-click `index.html` in VS Code and select **Open with Live Server**.

## Future Improvements

- **JavaScript Interactivity**: Connect `script.js` to handle form submissions and prevent page reloads.
- **Adding & Deleting Tasks**: Dynamically create new task cards from the Add Task form, update column counts, and allow deleting tasks.
- **Drag-and-Drop Functionality**: Implement HTML5 Drag and Drop (or pointer events) to move task cards between **To Do**, **In Progress**, and **Done**.
- **Local Storage Persistence**: Save tasks in `localStorage` so board state persists across browser refreshes.
