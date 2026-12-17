const form = document.getElementById("form");
const list = document.getElementById("list");

let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

function save() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}

function show() {
  tasks.sort((a, b) =>
    ((a.date || "9999") + a.time).localeCompare((b.date || "9999") + b.time)
  );
  list.innerHTML = "";

  tasks.forEach(function (task, index) {
    const item = document.createElement("li");
    item.textContent = task.title + " | " + (task.date || "no date") + " " + task.time + " ";

    const button = document.createElement("button");
    button.textContent = "Delete";
    button.addEventListener("click", function () {
      tasks.splice(index, 1);
      save();
      show();
    });

    item.appendChild(button);
    list.appendChild(item);
  });
}

form.addEventListener("submit", function (event) {
  event.preventDefault();
  tasks.push({
    title: document.getElementById("title").value,
    date: document.getElementById("date").value,
    time: document.getElementById("time").value
  });
  save();
  show();
  form.reset();
});

show();