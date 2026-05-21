const config = window.APP_CONFIG || {};
const hasSupabaseConfig = Boolean(config.supabaseUrl && config.supabaseAnonKey);
const client = hasSupabaseConfig
  ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey)
  : null;

const els = {
  form: document.querySelector("#taskForm"),
  title: document.querySelector("#taskTitle"),
  due: document.querySelector("#taskDue"),
  priority: document.querySelector("#taskPriority"),
  list: document.querySelector("#taskList"),
  empty: document.querySelector("#emptyState"),
  status: document.querySelector("#syncStatus"),
  filters: document.querySelectorAll(".filter-btn"),
  search: document.querySelector("#searchInput"),
  total: document.querySelector("#totalCount"),
  active: document.querySelector("#activeCount"),
  done: document.querySelector("#doneCount"),
};

let tasks = [];
let currentFilter = "all";
let searchTerm = "";

function localTasks() {
  try {
    return JSON.parse(localStorage.getItem("taskline_tasks") || "[]");
  } catch {
    return [];
  }
}

function saveLocalTasks() {
  localStorage.setItem("taskline_tasks", JSON.stringify(tasks));
}

function setStatus(type, message) {
  els.status.className = `sync-card ${type ? `is-${type}` : ""}`;
  els.status.innerHTML = `<i data-lucide="${type === "online" ? "cloud" : "database"}"></i><span>${message}</span>`;
  lucide.createIcons();
}

async function loadTasks() {
  if (!client) {
    tasks = localTasks();
    setStatus("offline", "Local demo mode");
    render();
    return;
  }

  const { data, error } = await client
    .from("todos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    tasks = localTasks();
    setStatus("offline", "Using local fallback");
    render();
    return;
  }

  tasks = data || [];
  setStatus("online", "Synced with Supabase");
  render();
}

async function createTask(payload) {
  if (!client) {
    const nextTask = {
      id: crypto.randomUUID(),
      title: payload.title,
      due_date: payload.due_date,
      priority: payload.priority,
      is_complete: false,
      created_at: new Date().toISOString(),
    };
    tasks = [nextTask, ...tasks];
    saveLocalTasks();
    render();
    return;
  }

  const { data, error } = await client.from("todos").insert(payload).select().single();
  if (error) {
    setStatus("offline", error.message);
    return;
  }

  tasks = [data, ...tasks];
  render();
}

async function updateTask(id, patch) {
  const original = [...tasks];
  tasks = tasks.map((task) => (task.id === id ? { ...task, ...patch } : task));
  render();

  if (!client) {
    saveLocalTasks();
    return;
  }

  const { error } = await client.from("todos").update(patch).eq("id", id);
  if (error) {
    tasks = original;
    setStatus("offline", error.message);
    render();
  }
}

async function deleteTask(id) {
  const original = [...tasks];
  tasks = tasks.filter((task) => task.id !== id);
  render();

  if (!client) {
    saveLocalTasks();
    return;
  }

  const { error } = await client.from("todos").delete().eq("id", id);
  if (error) {
    tasks = original;
    setStatus("offline", error.message);
    render();
  }
}

function visibleTasks() {
  return tasks.filter((task) => {
    const matchesFilter =
      currentFilter === "all" ||
      (currentFilter === "active" && !task.is_complete) ||
      (currentFilter === "completed" && task.is_complete);
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });
}

function formatDueDate(value) {
  if (!value) return "No due date";
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function renderMetrics() {
  const done = tasks.filter((task) => task.is_complete).length;
  els.total.textContent = tasks.length;
  els.active.textContent = tasks.length - done;
  els.done.textContent = done;
}

function render() {
  const items = visibleTasks();
  els.list.innerHTML = "";
  els.empty.classList.toggle("is-visible", items.length === 0);

  for (const task of items) {
    const item = document.createElement("li");
    item.className = `task-item ${task.is_complete ? "is-complete" : ""}`;
    item.dataset.id = task.id;
    item.innerHTML = `
      <button class="check-btn" type="button" aria-label="${task.is_complete ? "Mark active" : "Mark complete"}">
        <i data-lucide="check"></i>
      </button>
      <div class="task-content">
        <span class="task-title"></span>
        <div class="task-meta">
          <span class="pill ${task.priority}">${task.priority}</span>
          <span class="pill">${formatDueDate(task.due_date)}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-btn edit" type="button" aria-label="Edit task"><i data-lucide="pencil"></i></button>
        <button class="icon-btn delete" type="button" aria-label="Delete task"><i data-lucide="trash-2"></i></button>
      </div>
    `;
    item.querySelector(".task-title").textContent = task.title;
    els.list.appendChild(item);
  }

  renderMetrics();
  lucide.createIcons();
}

els.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = els.title.value.trim();
  if (!title) return;

  await createTask({
    title,
    due_date: els.due.value || null,
    priority: els.priority.value,
    is_complete: false,
  });

  els.form.reset();
  els.priority.value = "normal";
  els.title.focus();
});

els.list.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  const item = event.target.closest(".task-item");
  if (!button || !item) return;

  const task = tasks.find((candidate) => candidate.id === item.dataset.id);
  if (!task) return;

  if (button.classList.contains("check-btn")) {
    await updateTask(task.id, { is_complete: !task.is_complete });
  }

  if (button.classList.contains("delete")) {
    await deleteTask(task.id);
  }

  if (button.classList.contains("edit")) {
    const title = window.prompt("Update task title", task.title);
    if (title && title.trim()) {
      await updateTask(task.id, { title: title.trim() });
    }
  }
});

els.filters.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    els.filters.forEach((filter) => filter.classList.toggle("is-active", filter === button));
    render();
  });
});

els.search.addEventListener("input", (event) => {
  searchTerm = event.target.value;
  render();
});

window.addEventListener("DOMContentLoaded", () => {
  lucide.createIcons();
  loadTasks();
});
