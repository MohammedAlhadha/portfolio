const $ = (selector) => document.querySelector(selector);
const phoneNumber = ""; // Optional public number. Leave blank for privacy.
if (phoneNumber)
  document
    .querySelectorAll(".phone")
    .forEach((el) => (el.textContent = phoneNumber));
let projects,
  education,
  activeFilter = "all";
const root = document.documentElement;
function element(tag, classes = "", text = "") {
  const node = document.createElement(tag);
  node.className = classes;
  node.textContent = text;
  return node;
}
// 1. Theme preference
function applyTheme(mode) {
  root.dataset.bsTheme = mode;
  const dark = mode === "dark";
  $("#theme").replaceChildren(
    element("i", dark ? "bi bi-sun" : "bi bi-moon-stars"),
  );
  $("#theme").setAttribute("aria-label", dark ? "Light mode" : "Dark mode");
}
function initialiseTheme() {
  applyTheme(
    localStorage.theme ||
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
  );
  $("#theme").onclick = toggleTheme;
}
function toggleTheme() {
  localStorage.theme = root.dataset.bsTheme === "dark" ? "light" : "dark";
  applyTheme(localStorage.theme);
}
// 2. Filter project cards by category
function filterProjects(category) {
  activeFilter = category;
  document.querySelectorAll("[data-filter]").forEach((button) => {
    const selected = button.dataset.filter === category;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", selected);
  });
  if (Array.isArray(projects)) renderProjects();
}
document
  .querySelectorAll("[data-filter]")
  .forEach(
    (button) => (button.onclick = () => filterProjects(button.dataset.filter)),
  );
function updateProjectCount(n) {
  $("#count").textContent = n
    ? "Projects shown" + " · " + n
    : "No matching projects";
}
function renderProjects() {
  const matches = projects.filter(
    (p) => activeFilter === "all" || p.categories.includes(activeFilter),
  );
  $("#cards").replaceChildren();
  updateProjectCount(matches.length);
  for (const p of matches) {
    const column = element("article", "col-md-6 col-lg-4");
    const card = element("div", "card p-4 h-100");
    const title = p.title;
    const category = p.categories
      .map(
        (key) =>
          document.querySelector('[data-filter="' + key + '"]').textContent,
      )
      .join(" · ");
    card.append(
      element("i", "bi bi-" + p.icon),
      element("small", "mb-2", category),
      element("h3", "", title),
      element("p", "", p.summary),
    );
    const tags = element("div", "mb-4");
    p.technologies.forEach((tag) =>
      tags.append(element("span", "badge text-bg-secondary me-1 mb-1", tag)),
    );
    const button = element(
      "button",
      "btn btn-outline-primary mt-auto align-self-start",
      "View Details",
    );
    button.setAttribute("aria-label", button.textContent + " · " + title);
    button.onclick = () => {
      $("#projectTitle").textContent = title;
      $("#projectModal .modal-body").textContent = p.summary + " " + p.detail;
      bootstrap.Modal.getOrCreateInstance($("#projectModal")).show();
      $("#projectModal").addEventListener(
        "hidden.bs.modal",
        () => button.focus(),
        { once: true },
      );
    };
    card.append(tags, button);
    column.append(card);
    $("#cards").append(column);
  }
}
function renderEducation() {
  const open = $("#years .show")?.id;
  $("#years").replaceChildren();
  for (const year of education) {
    const id = "year" + year.year;
    const expanded = id === open;
    const item = element("div", "accordion-item");
    const heading = element("h3", "accordion-header");
    let label = "Year" + " " + year.year;
    if (year.overall) label += " · " + "Overall grade" + " " + year.overall;
    if (!year.modules.length) label += " · " + "In progress";
    const button = element(
      "button",
      "accordion-button" + (expanded ? "" : " collapsed"),
      label,
    );
    button.dataset.bsToggle = "collapse";
    button.dataset.bsTarget = "#" + id;
    button.setAttribute("aria-controls", id);
    button.setAttribute("aria-expanded", expanded);
    heading.append(button);
    const body = element(
      "div",
      "accordion-collapse collapse" + (expanded ? " show" : ""),
    );
    body.id = id;
    body.dataset.bsParent = "#years";
    const wrapper = element("div", "table-responsive");
    const table = element("table", "table table-striped mb-0");
    const header = table.createTHead().insertRow();
    header.append(element("th", "", "Module"), element("th", "", "Grade"));
    const rows = table.createTBody();
    for (const [moduleName, grade] of year.modules) {
      const row = rows.insertRow();
      row.insertCell().textContent = moduleName;
      const badge = element("span", "badge text-bg-secondary me-1 mb-1", grade);
      row.insertCell().append(badge);
    }
    if (year.modules.length) wrapper.append(table);
    else wrapper.append(element("p", "p-3", "In progress"));
    body.append(wrapper);
    item.append(heading, body);
    $("#years").append(item);
  }
}
// 3. Each file loads independently and can be retried
async function readFile(name, target, retry) {
  target.setAttribute("role", "status");
  target.replaceChildren(
    element("span", "spinner-border"),
    element("span", "", "Loading…"),
  );
  try {
    // Chrome blocks fetch for local files opened from Finder.
    let data;
    if (location.protocol === "file:") {
      data = filePreview[name];
    } else {
      const response = await fetch("data/" + name + ".json");
      if (!response.ok) throw Error(response.status);
      data = await response.json();
    }
    target.replaceChildren();
    target.removeAttribute("role");
    return data;
  } catch {
    const button = element("button", "btn btn-primary", "Retry");
    button.onclick = retry;
    const warning = element("p", "alert alert-warning");
    warning.textContent = "Could not load data. Check your connection.";
    target.replaceChildren(warning, button);
    return null;
  }
}
async function loadProjects() {
  projects = await readFile("projects", $("#cards"), loadProjects);
  if (projects) renderProjects();
}
async function loadEducation() {
  education = await readFile("education", $("#years"), loadEducation);
  if (education) renderEducation();
}
// Supporting behaviour: validate before opening the visitor's mail app
const form = $("form");
function validate(field) {
  field.setCustomValidity(
    field.value.trim().length < (field.minLength > 0 ? field.minLength : 1)
      ? "Invalid"
      : "",
  );
  field.setAttribute("aria-invalid", !field.validity.valid);
}
form.oninput = (e) => {
  $(".alert-info").hidden = true;
  if (form.classList.contains("was-validated")) validate(e.target);
};
form.onsubmit = (e) => {
  e.preventDefault();
  form.querySelectorAll(".form-control").forEach(validate);
  form.classList.add("was-validated");
  if (!form.checkValidity()) {
    form.querySelector(":invalid").focus();
    return;
  }
  $(".alert-info").hidden = false;
  const body =
    $("#message").value + "\n\n" + $("#full").value + "\n" + $("#email").value;
  location.href =
    "mailto:Malhadha24@gmail.com?subject=" +
    encodeURIComponent($("#subject").value) +
    "&body=" +
    encodeURIComponent(body);
};
$("#menu").onclick = (e) => {
  const link = e.target.closest("a");
  if (link && $("#menu").classList.contains("show")) {
    e.preventDefault();
    $("#menu").addEventListener(
      "hidden.bs.collapse",
      () => {
        location.hash = link.hash;
        $(link.hash).scrollIntoView();
      },
      { once: true },
    );
    bootstrap.Collapse.getOrCreateInstance($("#menu"), {
      toggle: false,
    }).hide();
  }
};
initialiseTheme();
filterProjects("all");
loadProjects();
loadEducation();
new bootstrap.ScrollSpy(document.body, {
  target: "#menu",
  rootMargin: "-80px 0px -55%",
});
