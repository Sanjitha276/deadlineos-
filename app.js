const form = document.getElementById("form");
const list = document.getElementById("list");
const titleBox = document.getElementById("title");
const dateBox = document.getElementById("date");
const timeBox = document.getElementById("time");
const typeBox = document.getElementById("type");
const stepsBox = document.getElementById("steps");
const mainButton = document.getElementById("mainButton");
const formTitle = document.getElementById("formTitle");
const emptyMessage = document.getElementById("empty");

// load saved tasks; older tasks get default values for the new fields
let tasks = (JSON.parse(localStorage.getItem("tasks")) || []).map(function (t) {
  return {
    title: t.title,
    date: t.date || "",
    time: t.time || "",
    type: t.type || "Other",
    done: !!t.done,
    steps: t.steps || [],
    worked: t.worked || [],
    createdOn: t.createdOn || todayString()
  };
});
let editing = null;
let currentTab = "pending";


// today's date as YYYY-MM-DD (local time)
function todayString() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

// days since the last progress on a task (or since it was created)
function idleDays(task) {
  const last = task.worked.length ? task.worked.slice().sort().pop() : task.createdOn;
  return -daysLeft(last);
}

// how many days in a row you have worked on something
function currentStreak() {
  const days = new Set();
  tasks.forEach(function (t) { t.worked.forEach(function (d) { days.add(d); }); });
  let count = 0;
  const d = new Date();
  if (!days.has(todayString())) d.setDate(d.getDate() - 1); // today may not be done yet
  while (true) {
    const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    if (!days.has(key)) break;
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

function updateStreak() {
  const n = currentStreak();
  document.getElementById("streak").textContent =
    n > 0 ? "🔥 " + n + "-day streak. Keep it going!" : "Mark a task as worked on today to start a streak.";
}

function save() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}

function resetForm() {
  editing = null;
  form.reset();
  mainButton.textContent = "Add task";
  formTitle.textContent = "New task";
}

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined && text !== "") element.textContent = text;
  return element;
}

function daysLeft(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dateString + "T00:00:00");
  return Math.round((due - today) / 86400000);
}

function status(task) {
  if (task.done) return { cls: "done", label: "Completed" };
  if (!task.date) return { cls: "none", label: "No date" };
  const d = daysLeft(task.date);
  if (d < 0) return { cls: "overdue", label: "Overdue" };
  if (d === 0) return { cls: "today", label: "Due today" };
  if (d === 1) return { cls: "soon", label: "Tomorrow" };
  if (d <= 7) return { cls: "soon", label: "In " + d + " days" };
  return { cls: "later", label: "In " + d + " days" };
}

function percent(task) {
  if (task.done) return 100;
  if (!task.steps.length) return 0;
  const finished = task.steps.filter(function (s) { return s.done; }).length;
  return Math.round((finished / task.steps.length) * 100);
}

function updateStats() {
  let pending = 0, week = 0, overdue = 0;
  for (const task of tasks) {
    if (task.done) continue;
    pending++;
    if (!task.date) continue;
    const d = daysLeft(task.date);
    if (d < 0) overdue++;
    else if (d <= 7) week++;
  }
  document.getElementById("statTotal").textContent = pending;
  document.getElementById("statWeek").textContent = week;
  document.getElementById("statOverdue").textContent = overdue;
  updateStreak();
}

function show() {
  tasks.sort(function (a, b) {
    return ((a.date || "9999") + a.time).localeCompare((b.date || "9999") + b.time);
  });

  const visible = tasks.filter(function (t) {
    return currentTab === "done" ? t.done : !t.done;
  });

  list.innerHTML = "";
  emptyMessage.style.display = visible.length ? "none" : "block";
  emptyMessage.textContent = currentTab === "done"
    ? "Nothing completed yet. Tick the circle on a task when you finish it."
    : "No pending tasks. Add your next deadline above.";

  for (const task of visible) {
    const s = status(task);
    const item = make("li", "task " + s.cls + (task.done ? " is-done" : ""));

    // done button
    const check = make("button", "check", task.done ? "✓" : "");
    check.title = task.done ? "Mark as not done" : "Mark as done";
    check.addEventListener("click", function () {
      task.done = !task.done;
      save();
      show();
    });

    // date box
    const dateBoxEl = make("div", "date-box");
    if (task.date) {
      const d = new Date(task.date + "T00:00:00");
      dateBoxEl.appendChild(make("strong", "", String(d.getDate())));
      dateBoxEl.appendChild(make("small", "", d.toLocaleString("en-IN", { month: "short" })));
    } else {
      dateBoxEl.classList.add("none");
      dateBoxEl.appendChild(make("strong", "", "–"));
      dateBoxEl.appendChild(make("small", "", "none"));
    }

    // title and labels
    const info = make("div", "info");
    info.appendChild(make("h3", "", task.title));
    const meta = make("div", "meta");
    meta.appendChild(make("span", "badge " + s.cls, s.label));
    meta.appendChild(make("span", "tag", task.type));
    if (task.time) meta.appendChild(make("span", "time", "⏰ " + task.time));
    if (!task.done && idleDays(task) >= 2 && (!task.date || daysLeft(task.date) <= 7)) {
      meta.appendChild(make("span", "badge overdue", "⚠ No progress for " + idleDays(task) + " days"));
    }
    info.appendChild(meta);

    if (!task.done) {
      const workedToday = task.worked.indexOf(todayString()) !== -1;
      const workButton = make("button", "work-btn" + (workedToday ? " on" : ""),
        workedToday ? "✓ Worked on this today" : "💪 I worked on this today");
      workButton.addEventListener("click", function () {
        const i = task.worked.indexOf(todayString());
        if (i === -1) task.worked.push(todayString());
        else task.worked.splice(i, 1);
        save();
        show();
      });
      info.appendChild(workButton);
    }

    // progress bar and steps
    if (task.steps.length) {
      const p = percent(task);
      const progress = make("div", "progress");
      const bar = make("div", "bar");
      const fill = make("div", "bar-fill");
      fill.style.width = p + "%";
      bar.appendChild(fill);
      progress.appendChild(bar);
      progress.appendChild(make("small", "", p + "%"));
      info.appendChild(progress);

      const stepList = make("ul", "steps");
      for (const step of task.steps) {
        const row = make("li");
        const label = make("label", step.done ? "finished" : "");
        const box = document.createElement("input");
        box.type = "checkbox";
        box.className = "step-box";
        box.checked = step.done;
        box.addEventListener("change", function () {
          step.done = box.checked;
          save();
          show();
        });
        label.appendChild(box);
        label.appendChild(make("span", "", step.text));
        row.appendChild(label);
        stepList.appendChild(row);
      }
      info.appendChild(stepList);
    }

    // edit and delete
    const actions = make("div", "actions");

    const editButton = make("button", "icon-btn", "✏️");
    editButton.title = "Edit";
    editButton.addEventListener("click", function () {
      editing = task;
      titleBox.value = task.title;
      dateBox.value = task.date;
      timeBox.value = task.time;
      typeBox.value = task.type;
      stepsBox.value = task.steps.map(function (s) { return s.text; }).join("\n");
      mainButton.textContent = "Save changes";
      formTitle.textContent = "Edit task";
      window.scrollTo({ top: 0, behavior: "smooth" });
      titleBox.focus();
    });

    const deleteButton = make("button", "icon-btn delete", "🗑️");
    deleteButton.title = "Delete";
    deleteButton.addEventListener("click", function () {
      tasks.splice(tasks.indexOf(task), 1);
      if (editing === task) resetForm();
      save();
      show();
    });

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);

    item.appendChild(check);
    item.appendChild(dateBoxEl);
    item.appendChild(info);
    item.appendChild(actions);
    list.appendChild(item);
  }

  updateStats();
}

// tabs: Pending / Completed
document.querySelectorAll(".tab").forEach(function (tab) {
  tab.addEventListener("click", function () {
    currentTab = tab.dataset.tab;
    document.querySelectorAll(".tab").forEach(function (t) { t.classList.remove("active"); });
    tab.classList.add("active");
    show();
  });
});

form.addEventListener("submit", function (event) {
  event.preventDefault();

  // turn the textarea lines into steps, keeping ticks on steps that already existed
  const oldSteps = editing ? editing.steps : [];
  const steps = stepsBox.value
    .split("\n")
    .map(function (line) { return line.trim(); })
    .filter(function (line) { return line !== ""; })
    .map(function (text) {
      const match = oldSteps.find(function (s) { return s.text === text; });
      return { text: text, done: match ? match.done : false };
    });

  const values = {
    title: titleBox.value,
    date: dateBox.value,
    time: timeBox.value,
    type: typeBox.value,
    steps: steps
  };

  if (editing) {
    Object.assign(editing, values);
  } else {
    tasks.push(Object.assign({ done: false, worked: [], createdOn: todayString() }, values));
  }

  save();
  resetForm();
  show();
});

show();
