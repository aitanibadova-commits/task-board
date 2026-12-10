(() => {
  "use strict";

  const KEY = "task-board-v1";
  const STATUSES = ["todo", "doing", "done"];

  const board = document.getElementById("board");
  const tpl = document.getElementById("card-tpl");
  const form = document.getElementById("new-task");
  const search = document.getElementById("search");

  let tasks = load();

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(saved)) return saved;
    } catch { /* storage blocked or corrupt */ }
    return [
      { id: uid(), title: "Drag me to «In progress»", priority: "medium", status: "todo", due: "" },
      { id: uid(), title: "Click a title to edit it", priority: "low", status: "todo", due: "" },
      { id: uid(), title: "Set up the board", priority: "high", status: "done", due: "" }
    ];
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(tasks)); } catch { /* ignore */ }
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function isLate(task) {
    if (!task.due || task.status === "done") return false;
    return task.due < new Date().toISOString().slice(0, 10);
  }

  function formatDue(due) {
    if (!due) return "";
    return new Date(due + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }

  function cardFor(task) {
    const li = tpl.content.firstElementChild.cloneNode(true);
    li.dataset.id = task.id;
    li.dataset.priority = task.priority;
    li.querySelector(".badge").textContent = task.priority;
    li.querySelector(".card-title").textContent = task.title;
    const due = li.querySelector(".due");
    due.textContent = formatDue(task.due);
    due.classList.toggle("late", isLate(task));
    return li;
  }

  function render() {
    const query = search.value.trim().toLowerCase();
    for (const column of board.querySelectorAll(".column")) {
      const status = column.dataset.status;
      const list = column.querySelector(".list");
      const items = tasks.filter((t) => t.status === status);
      list.replaceChildren(...items.map(cardFor));
      if (query) {
        list.querySelectorAll(".card").forEach((card) => {
          card.classList.toggle("hidden", !card.textContent.toLowerCase().includes(query));
        });
      }
      column.querySelector(".count").textContent = items.length;
    }
  }

  function update(id, changes) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    Object.assign(task, changes);
    save();
    render();
  }

  function shift(id, step) {
    const task = tasks.find((t) => t.id === id);
    const next = STATUSES[STATUSES.indexOf(task.status) + step];
    if (next) update(id, { status: next });
  }

  // --- adding -------------------------------------------------------------
  const titleInput = document.getElementById("title");
  const priorityInput = document.getElementById("priority");
  const dueInput = document.getElementById("due");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    if (!title) return;
    tasks.unshift({ id: uid(), title, priority: priorityInput.value, status: "todo", due: dueInput.value });
    save();
    render();
    form.reset();
    priorityInput.value = "medium";
    titleInput.focus();
  });

  // --- card buttons and inline editing --------------------------------------
  board.addEventListener("click", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    const id = card.dataset.id;
    if (e.target.matches(".delete")) {
      tasks = tasks.filter((t) => t.id !== id);
      save();
      render();
    } else if (e.target.matches(".prev")) {
      shift(id, -1);
    } else if (e.target.matches(".next")) {
      shift(id, +1);
    }
  });

  board.addEventListener("keydown", (e) => {
    if (e.target.matches(".card-title") && e.key === "Enter") {
      e.preventDefault();
      e.target.blur();
    }
  });

  board.addEventListener("focusout", (e) => {
    if (!e.target.matches(".card-title")) return;
    const id = e.target.closest(".card").dataset.id;
    const title = e.target.textContent.trim();
    if (title) update(id, { title });
    else render();
  });

  // --- drag and drop --------------------------------------------------------
  let dragged = null;

  board.addEventListener("dragstart", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    dragged = card.dataset.id;
    card.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
  });

  board.addEventListener("dragend", (e) => {
    e.target.closest(".card")?.classList.remove("dragging");
    board.querySelectorAll(".over").forEach((c) => c.classList.remove("over"));
    dragged = null;
  });

  board.addEventListener("dragover", (e) => {
    const column = e.target.closest(".column");
    if (!column || !dragged) return;
    e.preventDefault();
    board.querySelectorAll(".over").forEach((c) => c !== column && c.classList.remove("over"));
    column.classList.add("over");
  });

  board.addEventListener("drop", (e) => {
    const column = e.target.closest(".column");
    if (!column || !dragged) return;
    e.preventDefault();

    const task = tasks.find((t) => t.id === dragged);
    task.status = column.dataset.status;

    // Drop position: before the card under the cursor, otherwise at the end.
    const target = e.target.closest(".card");
    tasks = tasks.filter((t) => t.id !== task.id);
    const index = target ? tasks.findIndex((t) => t.id === target.dataset.id) : -1;
    if (index === -1) tasks.push(task);
    else tasks.splice(index, 0, task);

    save();
    render();
  });

  // --- search, export, import -----------------------------------------------
  search.addEventListener("input", render);

  document.getElementById("export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(blob),
      download: `tasks-${new Date().toISOString().slice(0, 10)}.json`
    });
    a.click();
    URL.revokeObjectURL(a.href);
  });

  document.getElementById("import").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data)) throw new Error("not a list");
      tasks = data
        .filter((t) => t && typeof t.title === "string")
        .map((t) => ({
          id: t.id || uid(),
          title: t.title.slice(0, 140),
          priority: ["low", "medium", "high"].includes(t.priority) ? t.priority : "medium",
          status: STATUSES.includes(t.status) ? t.status : "todo",
          due: /^\d{4}-\d{2}-\d{2}$/.test(t.due) ? t.due : ""
        }));
      save();
      render();
    } catch (err) {
      console.error("Import failed:", err);
    }
    e.target.value = "";
  });

  render();
})();
