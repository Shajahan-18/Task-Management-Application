const API = "/api";
const $ = (id) => document.getElementById(id);
let token = localStorage.getItem("taskflow_token");
let currentUser = JSON.parse(localStorage.getItem("taskflow_user") || "null");
let tasks = [];
let activeFilter = "all";
let editingId = null;
let isRegister = false;

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) }
  });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && path.startsWith("/tasks")) logout();
    throw new Error(data.message || "Request failed.");
  }
  return data;
}
function showToast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => $("toast").classList.remove("show"), 2600);
}
function showAuth() {
  $("authView").classList.remove("hidden"); $("appView").classList.add("hidden");
}
function showApp() {
  $("authView").classList.add("hidden"); $("appView").classList.remove("hidden");
  $("profileName").textContent = currentUser.name;
  $("profileEmail").textContent = currentUser.email;
  $("avatar").textContent = currentUser.name.charAt(0).toUpperCase();
  $("todayLabel").textContent = new Intl.DateTimeFormat("en", { weekday:"short", month:"short", day:"numeric" }).format(new Date());
}
function setAuthMode(register) {
  isRegister = register;
  $("nameLabel").classList.toggle("hidden", !register);
  $("name").required = register;
  $("authTitle").textContent = register ? "Create your account." : "Welcome back.";
  $("authSubtitle").textContent = register ? "Start organizing your work in one place." : "Sign in to pick up where you left off.";
  $("authSubmit").innerHTML = register ? "Create account <span>→</span>" : "Sign in <span>→</span>";
  $("authSwitch").innerHTML = register
    ? 'Already have an account? <button type="button" class="text-button" id="toggleAuth">Sign in</button>'
    : 'New to TaskFlow? <button type="button" class="text-button" id="toggleAuth">Create an account</button>';
  $("toggleAuth").addEventListener("click", () => setAuthMode(!isRegister));
  $("authError").textContent = "";
}
$("toggleAuth").addEventListener("click", () => setAuthMode(true));
$("authForm").addEventListener("submit", async (event) => {
  event.preventDefault(); $("authError").textContent = "";
  const body = { email: $("email").value.trim(), password: $("password").value };
  if (isRegister) body.name = $("name").value.trim();
  try {
    const result = await api(`/auth/${isRegister ? "register" : "login"}`, { method:"POST", body:JSON.stringify(body) });
    token = result.token; currentUser = result.user;
    localStorage.setItem("taskflow_token", token); localStorage.setItem("taskflow_user", JSON.stringify(currentUser));
    showApp(); await loadTasks();
  } catch (error) { $("authError").textContent = error.message; }
});
function logout() {
  token = null; currentUser = null; tasks = [];
  localStorage.removeItem("taskflow_token"); localStorage.removeItem("taskflow_user");
  showAuth(); $("password").value = "";
}
$("logoutBtn").addEventListener("click", logout);

async function loadTasks() {
  try { tasks = await api("/tasks"); render(); }
  catch (error) { showToast(error.message); }
}
function render() {
  const counts = {
    all: tasks.length,
    todo: tasks.filter(t => t.status === "todo").length,
    in_progress: tasks.filter(t => t.status === "in_progress").length,
    done: tasks.filter(t => t.status === "done").length
  };
  $("allCount").textContent = counts.all; $("todoCount").textContent = counts.todo;
  $("progressCount").textContent = counts.in_progress; $("doneCount").textContent = counts.done;
  $("totalStat").textContent = counts.all; $("progressStat").textContent = counts.in_progress;
  $("completedStat").textContent = counts.done;
  $("rateStat").textContent = `${counts.all ? Math.round(counts.done / counts.all * 100) : 0}%`;

  const labels = { all:"All tasks", todo:"To do", in_progress:"In progress", done:"Completed" };
  $("breadcrumbName").textContent = labels[activeFilter]; $("pageTitle").innerHTML = `${labels[activeFilter]}<span class="heading-period">.</span>`;
  let filtered = tasks.filter(t => activeFilter === "all" || t.status === activeFilter);
  const query = $("searchInput").value.toLowerCase().trim();
  const priority = $("priorityFilter").value;
  filtered = filtered.filter(t => (!query || `${t.title} ${t.description || ""}`.toLowerCase().includes(query)) && (priority === "all" || t.priority === priority));
  $("visibleCount").textContent = filtered.length;
  $("taskList").innerHTML = filtered.map(task => {
    const due = task.due_date ? new Date(`${String(task.due_date).slice(0,10)}T00:00:00`).toLocaleDateString("en", { month:"short", day:"numeric" }) : "";
    const statusLabel = { todo:"To do", in_progress:"In progress", done:"Completed" }[task.status];
    return `<article class="task-row ${task.status === "done" ? "is-done" : ""}">
      <button class="task-check ${task.status === "done" ? "done" : ""}" data-action="complete" data-id="${task.id}" title="Mark complete">${task.status === "done" ? "✓" : ""}</button>
      <div class="task-main"><p class="task-title">${escapeHTML(task.title)}</p>${task.description ? `<p class="task-description">${escapeHTML(task.description)}</p>` : ""}</div>
      <div class="task-meta"><span class="badge priority-${task.priority}">${task.priority.toUpperCase()}</span>${due ? `<span class="due-date">Due ${due}</span>` : ""}<select class="status-select" data-action="status" data-id="${task.id}" aria-label="Task status"><option value="todo" ${task.status==="todo"?"selected":""}>To do</option><option value="in_progress" ${task.status==="in_progress"?"selected":""}>In progress</option><option value="done" ${task.status==="done"?"selected":""}>Completed</option></select></div>
      <div class="task-actions"><button class="task-action" data-action="edit" data-id="${task.id}" title="Edit task">✎</button><button class="task-action" data-action="delete" data-id="${task.id}" title="Delete task">⌫</button></div>
    </article>`;
  }).join("");
  $("emptyState").classList.toggle("hidden", filtered.length > 0);
  $("taskList").classList.toggle("hidden", filtered.length === 0);
}
document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => {
  activeFilter = button.dataset.filter;
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b === button));
  render();
}));
$("searchInput").addEventListener("input", render);
$("priorityFilter").addEventListener("change", render);

function openModal(task = null) {
  editingId = task ? task.id : null;
  $("modalTitle").textContent = task ? "Edit task" : "Create a task";
  $("saveTaskBtn").textContent = task ? "Save changes" : "Create task";
  $("taskTitle").value = task?.title || ""; $("taskDescription").value = task?.description || "";
  $("taskStatus").value = task?.status || "todo"; $("taskPriority").value = task?.priority || "medium";
  $("taskDueDate").value = task?.due_date ? String(task.due_date).slice(0,10) : "";
  $("taskError").textContent = ""; $("taskModal").classList.remove("hidden"); $("taskTitle").focus();
}
function closeModal() { $("taskModal").classList.add("hidden"); }
$("addTaskBtn").addEventListener("click", () => openModal());
$("emptyAddBtn").addEventListener("click", () => openModal());
$("closeModal").addEventListener("click", closeModal);
$("cancelModal").addEventListener("click", closeModal);
$("taskModal").addEventListener("click", e => { if (e.target === $("taskModal")) closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

$("taskForm").addEventListener("submit", async event => {
  event.preventDefault(); $("taskError").textContent = "";
  const body = {
    title: $("taskTitle").value.trim(), description: $("taskDescription").value.trim(),
    status: $("taskStatus").value, priority: $("taskPriority").value, due_date: $("taskDueDate").value || null
  };
  try {
    await api(editingId ? `/tasks/${editingId}` : "/tasks", { method:editingId ? "PUT" : "POST", body:JSON.stringify(body) });
    closeModal(); await loadTasks(); showToast(editingId ? "Task updated." : "Task created.");
  } catch (error) { $("taskError").textContent = error.message; }
});

$("taskList").addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id), action = button.dataset.action, task = tasks.find(t => t.id === id);
  if (action === "complete") {
    const status = task.status === "done" ? "todo" : "done";
    try { await api(`/tasks/${id}/status`, { method:"PATCH", body:JSON.stringify({ status }) }); await loadTasks(); }
    catch (error) { showToast(error.message); }
  }
  if (action === "edit") openModal(task);
  if (action === "delete") {
    if (!confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    try { await api(`/tasks/${id}`, { method:"DELETE" }); await loadTasks(); showToast("Task deleted."); }
    catch (error) { showToast(error.message); }
  }
});
$("taskList").addEventListener("change", async event => {
  const select = event.target.closest('[data-action="status"]');
  if (!select) return;
  try { await api(`/tasks/${select.dataset.id}/status`, { method:"PATCH", body:JSON.stringify({ status:select.value }) }); await loadTasks(); showToast("Status updated."); }
  catch (error) { showToast(error.message); }
});

setAuthMode(false);
if (token && currentUser) { showApp(); loadTasks(); } else { showAuth(); }
