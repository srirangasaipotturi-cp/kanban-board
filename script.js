/* =========================================
   TaskFlow – Kanban Board, Dashboard & Profile Logic
   Connects to /api/tasks and /api/profile with localStorage fallback
   ========================================= */

const STATUSES = ["todo", "in-progress", "done"];
const STORAGE_KEY = "taskflow_kanban_tasks_v1";
const PROFILE_STORAGE_KEY = "taskflow_kanban_profile_v1";

const AVATAR_COLOR_CLASSES = {
  "#2563eb": "avatar-blue",
  "#7c3aed": "avatar-violet",
  "#059669": "avatar-emerald",
  "#dc2626": "avatar-red",
  "#ea580c": "avatar-orange",
  "#0f172a": "avatar-slate",
};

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

const DEFAULT_PROFILE = {
  name: "Alex Morgan",
  role: "Frontend Developer",
  email: "alex.morgan@taskflow.local",
  bio: "Building clean, responsive interfaces and shipping tasks on schedule.",
  avatarColor: "#2563eb",
  defaultPriority: "medium",
};

const state = {
  tasks: [],
  profile: { ...DEFAULT_PROFILE },
  activeView: "board",
  filterPriority: "all",
  searchQuery: "",
  backendOnline: false,
  draggedTaskId: null,
};

const dom = {
  navTabs: document.querySelectorAll(".nav-tab"),
  switchViewButtons: document.querySelectorAll("[data-switch-view]"),
  headerProfileBtn: document.getElementById("header-profile-btn"),
  views: {
    board: document.getElementById("view-board"),
    dashboard: document.getElementById("view-dashboard"),
    profile: document.getElementById("view-profile"),
  },
  form: document.getElementById("add-task-form"),
  titleInput: document.getElementById("task-title"),
  prioritySelect: document.getElementById("task-priority"),
  dueDateInput: document.getElementById("task-due-date"),
  submitButton: document.querySelector("#add-task-form .btn-add-task"),
  searchInput: document.getElementById("search-tasks"),
  filterPills: document.querySelectorAll(".filter-pill"),
  columns: document.querySelectorAll(".kanban-column"),
  syncStatus: document.getElementById("sync-status"),
  progressValue: document.getElementById("progress-value"),
  progressFill: document.getElementById("progress-fill"),
  progressBarWrap: document.getElementById("progress-bar-wrap"),
  toastRegion: document.getElementById("toast-region"),
  // Dashboard elements
  kpiTotal: document.getElementById("kpi-total"),
  kpiProgress: document.getElementById("kpi-progress"),
  kpiDone: document.getElementById("kpi-done"),
  kpiRateNote: document.getElementById("kpi-rate-note"),
  kpiHigh: document.getElementById("kpi-high"),
  statusBreakdown: document.getElementById("status-breakdown"),
  priorityBreakdown: document.getElementById("priority-breakdown"),
  upcomingList: document.getElementById("upcoming-list"),
  // Profile elements
  headerAvatar: document.getElementById("header-avatar"),
  headerProfileName: document.getElementById("header-profile-name"),
  profileAvatarLarge: document.getElementById("profile-avatar-large"),
  profileCardName: document.getElementById("profile-card-name"),
  profileCardRole: document.getElementById("profile-card-role"),
  profileCardEmail: document.getElementById("profile-card-email"),
  profileCardBio: document.getElementById("profile-card-bio"),
  profileStatTotal: document.getElementById("profile-stat-total"),
  profileStatActive: document.getElementById("profile-stat-active"),
  profileStatDone: document.getElementById("profile-stat-done"),
  profileForm: document.getElementById("profile-form"),
  profileNameInput: document.getElementById("profile-name"),
  profileRoleInput: document.getElementById("profile-role"),
  profileEmailInput: document.getElementById("profile-email"),
  profileDefaultPriority: document.getElementById("profile-default-priority"),
  profileBioInput: document.getElementById("profile-bio"),
  colorSwatches: document.querySelectorAll(".color-swatch"),
  saveProfileBtn: document.getElementById("save-profile-btn"),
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

function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "TF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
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

function saveLocalJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function loadLocalJSON(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore parse errors
  }
  return structuredClone(fallbackValue);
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

function switchView(viewName) {
  if (!dom.views[viewName]) return;
  state.activeView = viewName;

  Object.entries(dom.views).forEach(([key, section]) => {
    const isMatch = key === viewName;
    section.hidden = !isMatch;
    section.classList.toggle("is-active", isMatch);
  });

  dom.navTabs.forEach((tab) => {
    const isMatch = tab.dataset.view === viewName;
    tab.classList.toggle("is-active", isMatch);
    if (isMatch) {
      tab.setAttribute("aria-current", "page");
    } else {
      tab.removeAttribute("aria-current");
    }
  });

  if (dom.form) {
    dom.form.hidden = viewName !== "board";
  }

  if (viewName === "dashboard") {
    renderDashboard();
  } else if (viewName === "profile") {
    renderProfile();
  }
}

async function loadInitialData() {
  try {
    const [tasksRes, profileRes] = await Promise.all([
      apiRequest("/api/tasks"),
      apiRequest("/api/profile"),
    ]);
    state.tasks = Array.isArray(tasksRes.tasks) ? tasksRes.tasks : [];
    state.profile = { ...DEFAULT_PROFILE, ...(profileRes.profile || {}) };
    setSyncStatus(true);
    saveLocalJSON(STORAGE_KEY, state.tasks);
    saveLocalJSON(PROFILE_STORAGE_KEY, state.profile);
  } catch {
    const localTasks = loadLocalJSON(STORAGE_KEY, DEFAULT_TASKS);
    const localProfile = loadLocalJSON(PROFILE_STORAGE_KEY, DEFAULT_PROFILE);
    state.tasks = Array.isArray(localTasks) ? localTasks : structuredClone(DEFAULT_TASKS);
    state.profile = { ...DEFAULT_PROFILE, ...(localProfile || {}) };
    setSyncStatus(false);
  }

  renderAll();
}

function renderAll() {
  renderBoard();
  renderDashboard();
  renderProfile();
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

  const titleEl = document.createElement("h3");
  titleEl.className = "task-title";
  titleEl.textContent = task.title;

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

function renderBreakdown(container, items, total) {
  if (!container) return;
  container.innerHTML = "";

  items.forEach(({ label, count, barClass }) => {
    const pct = total === 0 ? 0 : Math.round((count / total) * 100);

    const row = document.createElement("div");
    row.className = "breakdown-row";

    const meta = document.createElement("div");
    meta.className = "breakdown-meta";

    const nameEl = document.createElement("span");
    nameEl.className = "breakdown-name";
    nameEl.textContent = label;

    const countEl = document.createElement("span");
    countEl.className = "breakdown-count";
    countEl.textContent = `${count} (${pct}%)`;

    meta.append(nameEl, countEl);

    const track = document.createElement("div");
    track.className = "breakdown-track";

    const bar = document.createElement("div");
    bar.className = `breakdown-bar ${barClass}`;
    bar.style.width = `${pct}%`;

    track.appendChild(bar);
    row.append(meta, track);
    container.appendChild(row);
  });
}

function renderDashboard() {
  const total = state.tasks.length;
  const todoCount = state.tasks.filter((t) => t.status === "todo").length;
  const progressCount = state.tasks.filter((t) => t.status === "in-progress").length;
  const doneCount = state.tasks.filter((t) => t.status === "done").length;
  const highCount = state.tasks.filter((t) => t.priority === "high").length;
  const mediumCount = state.tasks.filter((t) => t.priority === "medium").length;
  const lowCount = state.tasks.filter((t) => t.priority === "low").length;
  const rate = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  if (dom.kpiTotal) dom.kpiTotal.textContent = String(total);
  if (dom.kpiProgress) dom.kpiProgress.textContent = String(progressCount);
  if (dom.kpiDone) dom.kpiDone.textContent = String(doneCount);
  if (dom.kpiRateNote) dom.kpiRateNote.textContent = `${rate}% completion rate`;
  if (dom.kpiHigh) dom.kpiHigh.textContent = String(highCount);

  renderBreakdown(
    dom.statusBreakdown,
    [
      { label: "To Do", count: todoCount, barClass: "bar-todo" },
      { label: "In Progress", count: progressCount, barClass: "bar-progress" },
      { label: "Done", count: doneCount, barClass: "bar-done" },
    ],
    total
  );

  renderBreakdown(
    dom.priorityBreakdown,
    [
      { label: "High Priority", count: highCount, barClass: "bar-high" },
      { label: "Medium Priority", count: mediumCount, barClass: "bar-medium" },
      { label: "Low Priority", count: lowCount, barClass: "bar-low" },
    ],
    total
  );

  if (dom.upcomingList) {
    dom.upcomingList.innerHTML = "";
    const sorted = [...state.tasks].sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });

    if (sorted.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-column";
      empty.textContent = "No tasks scheduled yet.";
      dom.upcomingList.appendChild(empty);
      return;
    }

    const statusLabels = {
      todo: "To Do",
      "in-progress": "In Progress",
      done: "Done",
    };

    sorted.slice(0, 6).forEach((task) => {
      const item = document.createElement("div");
      item.className = "upcoming-item";

      const left = document.createElement("div");
      left.className = "upcoming-left";

      const badge = document.createElement("span");
      badge.className = `priority-badge priority-${task.priority}`;
      badge.textContent = capitalize(task.priority);

      const title = document.createElement("span");
      title.className = "upcoming-title";
      title.textContent = task.title;

      left.append(badge, title);

      const right = document.createElement("div");
      right.className = "upcoming-right";

      const statusChip = document.createElement("span");
      statusChip.className = "status-chip";
      statusChip.textContent = statusLabels[task.status] || task.status;

      const date = document.createElement("span");
      date.className = "task-date";
      date.textContent = formatDate(task.dueDate);

      right.append(statusChip, date);
      item.append(left, right);
      dom.upcomingList.appendChild(item);
    });
  }
}

function applyAvatarClass(element, colorHex) {
  if (!element) return;
  Object.values(AVATAR_COLOR_CLASSES).forEach((cls) => element.classList.remove(cls));
  element.classList.add(AVATAR_COLOR_CLASSES[colorHex] || "avatar-blue");
}

function renderProfile() {
  const { name, role, email, bio, avatarColor, defaultPriority } = state.profile;
  const initials = getInitials(name);

  if (dom.headerAvatar) {
    dom.headerAvatar.textContent = initials;
    applyAvatarClass(dom.headerAvatar, avatarColor);
  }
  if (dom.headerProfileName) {
    dom.headerProfileName.textContent = name || "Profile";
  }

  if (dom.profileAvatarLarge) {
    dom.profileAvatarLarge.textContent = initials;
    applyAvatarClass(dom.profileAvatarLarge, avatarColor);
  }
  if (dom.profileCardName) dom.profileCardName.textContent = name || "Unnamed User";
  if (dom.profileCardRole) dom.profileCardRole.textContent = role || "Team Member";
  if (dom.profileCardEmail) dom.profileCardEmail.textContent = email || "";
  if (dom.profileCardBio) dom.profileCardBio.textContent = bio || "";

  if (dom.profileStatTotal) dom.profileStatTotal.textContent = String(state.tasks.length);
  if (dom.profileStatActive) {
    dom.profileStatActive.textContent = String(
      state.tasks.filter((t) => t.status === "in-progress").length
    );
  }
  if (dom.profileStatDone) {
    dom.profileStatDone.textContent = String(
      state.tasks.filter((t) => t.status === "done").length
    );
  }

  if (dom.profileNameInput) dom.profileNameInput.value = name || "";
  if (dom.profileRoleInput) dom.profileRoleInput.value = role || "";
  if (dom.profileEmailInput) dom.profileEmailInput.value = email || "";
  if (dom.profileBioInput) dom.profileBioInput.value = bio || "";
  if (dom.profileDefaultPriority) {
    dom.profileDefaultPriority.value = defaultPriority || "medium";
  }
  if (dom.prioritySelect) {
    dom.prioritySelect.value = defaultPriority || "medium";
  }

  dom.colorSwatches.forEach((swatch) => {
    swatch.classList.toggle("is-selected", swatch.dataset.color === avatarColor);
  });
}

async function handleSaveProfile(event) {
  event.preventDefault();
  const name = dom.profileNameInput.value.trim();
  if (!name) return;

  const selectedSwatch = document.querySelector(".color-swatch.is-selected");
  const updated = {
    name,
    role: dom.profileRoleInput.value.trim(),
    email: dom.profileEmailInput.value.trim(),
    bio: dom.profileBioInput.value.trim(),
    defaultPriority: dom.profileDefaultPriority.value,
    avatarColor: selectedSwatch ? selectedSwatch.dataset.color : state.profile.avatarColor,
  };

  dom.saveProfileBtn.disabled = true;
  try {
    if (state.backendOnline) {
      const res = await apiRequest("/api/profile", {
        method: "PUT",
        body: JSON.stringify(updated),
      });
      state.profile = { ...DEFAULT_PROFILE, ...(res.profile || updated) };
    } else {
      state.profile = { ...DEFAULT_PROFILE, ...updated };
    }
    saveLocalJSON(PROFILE_STORAGE_KEY, state.profile);
    renderProfile();
    showToast("Profile & preferences saved");
  } catch (error) {
    showToast(error.message || "Could not save profile", true);
  } finally {
    dom.saveProfileBtn.disabled = false;
  }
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

    saveLocalJSON(STORAGE_KEY, state.tasks);
    renderAll();
    dom.form.reset();
    dom.prioritySelect.value = state.profile.defaultPriority || "medium";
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
  renderAll();

  try {
    if (state.backendOnline) {
      await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
    }
    saveLocalJSON(STORAGE_KEY, state.tasks);
    const labelMap = {
      todo: "To Do",
      "in-progress": "In Progress",
      done: "Done",
    };
    showToast(`Moved to ${labelMap[nextStatus]}`);
  } catch (error) {
    task.status = previousStatus;
    renderAll();
    showToast(error.message || "Failed to update task", true);
  }
}

async function deleteTask(taskId) {
  const index = state.tasks.findIndex((t) => t.id === taskId);
  if (index === -1) return;

  const [removed] = state.tasks.splice(index, 1);
  renderAll();

  try {
    if (state.backendOnline) {
      await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
        method: "DELETE",
      });
    }
    saveLocalJSON(STORAGE_KEY, state.tasks);
    showToast("Task deleted");
  } catch (error) {
    state.tasks.splice(index, 0, removed);
    renderAll();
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

function setupListeners() {
  dom.navTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchView(tab.dataset.view));
  });

  dom.switchViewButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.switchView));
  });

  if (dom.headerProfileBtn) {
    dom.headerProfileBtn.addEventListener("click", () => switchView("profile"));
  }

  if (dom.form) {
    dom.form.addEventListener("submit", handleAddTask);
  }

  if (dom.profileForm) {
    dom.profileForm.addEventListener("submit", handleSaveProfile);
  }

  dom.colorSwatches.forEach((swatch) => {
    swatch.addEventListener("click", () => {
      dom.colorSwatches.forEach((s) => s.classList.remove("is-selected"));
      swatch.classList.add("is-selected");
      state.profile.avatarColor = swatch.dataset.color;
      renderProfile();
    });
  });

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
  setupColumnDropZones();
  setupListeners();
  loadInitialData();
}

document.addEventListener("DOMContentLoaded", init);
