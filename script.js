/* =========================================
   TaskFlow – Kanban Board Frontend Logic
   Connects to /api/tasks backend with localStorage fallback
   ========================================= */

const STATUSES = ["todo", "in-progress", "done"];
const STORAGE_KEY = "taskflow_kanban_tasks_v1";

const DEFAULT_TASKS = [
  {
    id: "task-1",
    title: "Complete project documentation",
    priority: "high",
    dueDate: "2026-12-10",
    status: "todo",
  },
  {
    id: "task-2",
    title: "Design homepage layout",
    priority: "medium",
    dueDate: "2026-12-12",
    status: "todo",
  },
  {
    id: "task-3",
    title: "Research competitors",
    priority: "low",
    dueDate: "2026-12-15",
    status: "todo",
  },
  {
    id: "task-4",
    title: "Build navigation bar",
    priority: "high",
    dueDate: "2026-12-08",
    status: "in-progress",
  },
  {
    id: "task-5",
    title: "Create responsive components",
    priority: "medium",
    dueDate: "2026-12-14",
    status: "in-progress",
  },
  {
    id: "task-6",
    title: "Set up project repository",
    priority: "low",
    dueDate: "2026-12-03",
    status: "done",
  },
];

const state = {
  tasks: [],
  filterPriority: "all",
  searchQuery: "",
  backendOnline: false,
  draggedTaskId: null,
};

const dom = {
  form: document.getElementById("add-task-form"),
  titleInput: document.getElementById("task-title"),
  prioritySelect: document.getElementById("task-priority"),
  dueDateInput: document.getElementById("task-due-date"),
  submitButton: document.querySelector(".btn-add-task"),
  searchInput: document.getElementById("search-tasks"),
  filterPills: document.querySelectorAll(".filter-pill"),
  columns: document.querySelectorAll(".kanban-column"),
  syncStatus: document.getElementById("sync-status"),
  progressValue: document.getElementById("progress-value"),
  progressFill: document.getElementById("progress-fill"),
  progressBarWrap: document.getElementById("progress-bar-wrap"),
  toastRegion: document.getElementById("toast-region"),
};

function formatDate(dateString) {
  if (!dateString) return "No due date";
  const parsed = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function showToast(message, isError = false) {
  if (!dom.toastRegion) return;
  const toast = document.createElement("div");
  toast.className = isError ? "toast toast-error" : "toast";
  toast.textContent = message;
  dom.toastRegion.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2600);
}

function setSyncStatus(isOnline) {
  state.backendOnline = isOnline;
  if (!dom.syncStatus) return;

  dom.syncStatus.classList.remove("sync-checking", "sync-online", "sync-local");
  const textEl = dom.syncStatus.querySelector(".sync-text");

  if (isOnline) {
    dom.syncStatus.classList.add("sync-online");
    if (textEl) textEl.textContent = "Backend Connected";
  } else {
    dom.syncStatus.classList.add("sync-local");
    if (textEl) textEl.textContent = "Local Storage Mode";
  }
}

function saveLocalTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

function loadLocalTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore parse errors
  }
  return structuredClone(DEFAULT_TASKS);
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

async function loadTasks() {
  try {
    const data = await apiRequest("/api/tasks");
    state.tasks = Array.isArray(data.tasks) ? data.tasks : [];
    setSyncStatus(true);
    saveLocalTasks();
  } catch {
    state.tasks = loadLocalTasks();
    setSyncStatus(false);
  }
  renderBoard();
}

function getFilteredTasks() {
  const query = state.searchQuery.trim().toLowerCase();
  return state.tasks.filter((task) => {
    const matchesPriority =
      state.filterPriority === "all" || task.priority === state.filterPriority;
    const matchesQuery =
      !query || task.title.toLowerCase().includes(query);
    return matchesPriority && matchesQuery;
  });
}

function updateProgressSummary() {
  const total = state.tasks.length;
  const doneCount = state.tasks.filter((t) => t.status === "done").length;
  const pct = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  if (dom.progressValue) {
    dom.progressValue.textContent = `${doneCount} / ${total} done`;
  }
  if (dom.progressFill) {
    dom.progressFill.style.width = `${pct}%`;
  }
  if (dom.progressBarWrap) {
    dom.progressBarWrap.setAttribute("aria-valuenow", String(pct));
  }
}

function createCardElement(task) {
  const card = document.createElement("article");
  card.className = "task-card";
  card.dataset.id = task.id;
  card.draggable = true;

  // Card Top Row: Priority Badge + Quick Actions
  const topRow = document.createElement("div");
  topRow.className = "task-card-top";

  const badge = document.createElement("span");
  badge.className = `priority-badge priority-${task.priority}`;
  badge.textContent = capitalize(task.priority);

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const statusIndex = STATUSES.indexOf(task.status);
  if (statusIndex > 0) {
    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "card-action-btn";
    prevBtn.title = "Move to previous column";
    prevBtn.setAttribute("aria-label", `Move "${task.title}" left`);
    prevBtn.textContent = "←";
    prevBtn.addEventListener("click", () =>
      moveTask(task.id, STATUSES[statusIndex - 1])
    );
    actions.appendChild(prevBtn);
  }

  if (statusIndex < STATUSES.length - 1) {
    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "card-action-btn";
    nextBtn.title = "Move to next column";
    nextBtn.setAttribute("aria-label", `Move "${task.title}" right`);
    nextBtn.textContent = "→";
    nextBtn.addEventListener("click", () =>
      moveTask(task.id, STATUSES[statusIndex + 1])
    );
    actions.appendChild(nextBtn);
  }

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "card-action-btn btn-delete";
  deleteBtn.title = "Delete task";
  deleteBtn.setAttribute("aria-label", `Delete "${task.title}"`);
  deleteBtn.textContent = "✕";
  deleteBtn.addEventListener("click", () => deleteTask(task.id));
  actions.appendChild(deleteBtn);

  topRow.append(badge, actions);

  // Task Title
  const titleEl = document.createElement("h3");
  titleEl.className = "task-title";
  titleEl.textContent = task.title;

  // Task Meta Footer: Due Date
  const metaEl = document.createElement("div");
  metaEl.className = "task-meta";

  const dateEl = document.createElement("time");
  dateEl.className = "task-date";
  if (task.dueDate) {
    dateEl.dateTime = task.dueDate;
  }
  dateEl.textContent = `Due: ${formatDate(task.dueDate)}`;
  metaEl.appendChild(dateEl);

  card.append(topRow, titleEl, metaEl);

  // Drag-and-drop listeners
  card.addEventListener("dragstart", (event) => {
    state.draggedTaskId = task.id;
    card.classList.add("is-dragging");
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", task.id);
    }
  });

  card.addEventListener("dragend", () => {
    state.draggedTaskId = null;
    card.classList.remove("is-dragging");
    dom.columns.forEach((col) => col.classList.remove("is-drag-over"));
  });

  return card;
}

function renderBoard() {
  const filteredTasks = getFilteredTasks();

  STATUSES.forEach((status) => {
    const listEl = document.querySelector(`[data-list-for="${status}"]`);
    const countEl = document.querySelector(`[data-count-for="${status}"]`);
    const columnTasks = filteredTasks.filter((t) => t.status === status);
    const totalInColumn = state.tasks.filter((t) => t.status === status).length;

    if (countEl) {
      countEl.textContent = String(totalInColumn);
      countEl.setAttribute(
        "aria-label",
        `${totalInColumn} ${totalInColumn === 1 ? "task" : "tasks"}`
      );
    }

    if (!listEl) return;
    listEl.innerHTML = "";

    if (columnTasks.length === 0) {
      const emptyEl = document.createElement("div");
      emptyEl.className = "empty-column";
      emptyEl.textContent =
        state.searchQuery || state.filterPriority !== "all"
          ? "No matching tasks in this column."
          : "Drop a task card here.";
      listEl.appendChild(emptyEl);
      return;
    }

    columnTasks.forEach((task) => {
      listEl.appendChild(createCardElement(task));
    });
  });

  updateProgressSummary();
}

async function handleAddTask(event) {
  event.preventDefault();
  const title = dom.titleInput.value.trim();
  const priority = dom.prioritySelect.value;
  const dueDate = dom.dueDateInput.value;

  if (!title) return;

  dom.submitButton.disabled = true;
  try {
    if (state.backendOnline) {
      const data = await apiRequest("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          title,
          priority,
          dueDate,
          status: "todo",
        }),
      });
      state.tasks.push(data.task);
    } else {
      state.tasks.push({
        id: `task-${Date.now()}`,
        title,
        priority,
        dueDate,
        status: "todo",
      });
    }

    saveLocalTasks();
    renderBoard();
    dom.form.reset();
    dom.prioritySelect.value = "medium";
    dom.titleInput.focus();
    showToast("Task added to To Do");
  } catch (error) {
    showToast(error.message || "Could not add task", true);
  } finally {
    dom.submitButton.disabled = false;
  }
}

async function moveTask(taskId, nextStatus) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task || task.status === nextStatus) return;

  const previousStatus = task.status;
  task.status = nextStatus;
  renderBoard();

  try {
    if (state.backendOnline) {
      await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
    }
    saveLocalTasks();
    const labelMap = {
      todo: "To Do",
      "in-progress": "In Progress",
      done: "Done",
    };
    showToast(`Moved to ${labelMap[nextStatus]}`);
  } catch (error) {
    task.status = previousStatus;
    renderBoard();
    showToast(error.message || "Failed to update task", true);
  }
}

async function deleteTask(taskId) {
  const index = state.tasks.findIndex((t) => t.id === taskId);
  if (index === -1) return;

  const [removed] = state.tasks.splice(index, 1);
  renderBoard();

  try {
    if (state.backendOnline) {
      await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
        method: "DELETE",
      });
    }
    saveLocalTasks();
    showToast("Task deleted");
  } catch (error) {
    state.tasks.splice(index, 0, removed);
    renderBoard();
    showToast(error.message || "Failed to delete task", true);
  }
}

function setupColumnDropZones() {
  dom.columns.forEach((column) => {
    const targetStatus = column.dataset.status;

    column.addEventListener("dragover", (event) => {
      event.preventDefault();
      column.classList.add("is-drag-over");
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "move";
      }
    });

    column.addEventListener("dragleave", (event) => {
      if (!column.contains(event.relatedTarget)) {
        column.classList.remove("is-drag-over");
      }
    });

    column.addEventListener("drop", (event) => {
      event.preventDefault();
      column.classList.remove("is-drag-over");
      const taskId =
        state.draggedTaskId ||
        (event.dataTransfer && event.dataTransfer.getData("text/plain"));
      if (taskId && targetStatus) {
        moveTask(taskId, targetStatus);
      }
    });
  });
}

function setupToolbarListeners() {
  if (dom.searchInput) {
    dom.searchInput.addEventListener("input", (event) => {
      state.searchQuery = event.target.value;
      renderBoard();
    });
  }

  dom.filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      dom.filterPills.forEach((btn) => btn.classList.remove("is-active"));
      pill.classList.add("is-active");
      state.filterPriority = pill.dataset.filter || "all";
      renderBoard();
    });
  });
}

function init() {
  if (dom.form) {
    dom.form.addEventListener("submit", handleAddTask);
  }
  setupColumnDropZones();
  setupToolbarListeners();
  loadTasks();
}

document.addEventListener("DOMContentLoaded", init);
