const projectGrid = document.getElementById("project-grid");
const cardTemplate = document.getElementById("project-card-template");
const filters = document.getElementById("filters");
const filterStatus = document.getElementById("filter-status");
const dialog = document.getElementById("project-dialog");
const closeButton = document.getElementById("dialog-close");
const sourceLink = document.getElementById("detail-source");
const relatedButton = document.getElementById("detail-related");
const detailLinks = document.getElementById("detail-links");
const themeButton = document.getElementById("theme");

let returnFocus;
let backdropPointerDown = false;

function fillList(list, items) {
  const entries = items.map((item) => {
    const entry = document.createElement("li");
    entry.textContent = item;
    return entry;
  });

  list.replaceChildren(...entries);
}

function createCard(project) {
  const fragment = cardTemplate.content.cloneNode(true);
  const card = fragment.querySelector(".project-card");
  const openButton = card.querySelector(".project-open");

  card.dataset.groups = project.groups.join(" ");
  card.querySelector(".project-category").textContent = `${project.category} · ${project.status}`;
  card.querySelector(".project-title").textContent = project.title;
  card.querySelector(".project-summary").textContent = project.summary;
  fillList(card.querySelector(".tags"), project.tags);
  openButton.setAttribute("aria-label", `${project.title} 프로젝트 상세 보기`);
  openButton.addEventListener("click", () => openProject(project.id, openButton));

  if (project.evidence) {
    const evidence = card.querySelector(".project-evidence");
    const metrics = evidence.querySelector(".project-metrics");

    card.classList.add("project-card-featured");
    evidence.hidden = false;
    evidence.querySelector(".project-evidence-label").textContent = project.evidence.label;

    for (const metric of project.evidence.metrics) {
      const item = document.createElement("div");
      const label = document.createElement("dt");
      const value = document.createElement("dd");
      label.textContent = metric.label;
      value.textContent = metric.value;
      item.append(label, value);
      metrics.append(item);
    }
  }

  return fragment;
}

function openProject(id, trigger) {
  const project = projects.find((item) => item.id === id);

  if (!project) return;

  document.getElementById("detail-category").textContent = `${project.category} · ${project.status}`;
  document.getElementById("detail-title").textContent = project.title;
  document.getElementById("detail-summary").textContent = project.summary;
  document.getElementById("detail-problem").textContent = project.problem;
  document.getElementById("detail-role-title").textContent = project.roleTitle ?? "담당 역할";
  document.getElementById("detail-role").textContent = project.role;
  fillList(document.getElementById("detail-tags"), project.tags);
  fillList(document.getElementById("detail-flow"), project.flow);
  fillList(document.getElementById("detail-implementation"), project.implementation);
  fillList(document.getElementById("detail-verification"), project.verification);

  sourceLink.hidden = !project.source;
  if (project.source) {
    sourceLink.href = project.source;
  } else {
    sourceLink.removeAttribute("href");
  }

  relatedButton.hidden = !project.related;
  relatedButton.dataset.project = project.related?.id ?? "";
  relatedButton.textContent = project.related?.label ?? "";
  detailLinks.hidden = sourceLink.hidden && relatedButton.hidden;

  if (!dialog.open) {
    returnFocus = trigger;
    dialog.showModal();
  }

  closeButton.focus({ preventScroll: true });
  dialog.scrollTop = 0;
}

function filterProjects(activeFilter) {
  const group = activeFilter.dataset.filter;
  let visibleCount = 0;

  for (const filter of filters.querySelectorAll("[data-filter]")) {
    filter.setAttribute("aria-pressed", String(filter === activeFilter));
  }

  for (const card of projectGrid.children) {
    card.hidden = group !== "all" && !card.dataset.groups.split(" ").includes(group);

    if (!card.hidden) visibleCount += 1;
  }

  filterStatus.textContent = `${activeFilter.textContent} 프로젝트 ${visibleCount}개 표시 중`;
}

projectGrid.append(...projects.map(createCard));
filters.hidden = false;
filters.addEventListener("click", (event) => {
  const activeFilter = event.target.closest("[data-filter]");
  if (activeFilter) filterProjects(activeFilter);
});

closeButton.addEventListener("click", () => dialog.close());
relatedButton.addEventListener("click", () => openProject(relatedButton.dataset.project));
dialog.addEventListener("pointerdown", (event) => {
  backdropPointerDown = event.target === dialog;
});
dialog.addEventListener("click", (event) => {
  if (backdropPointerDown && event.target === dialog) dialog.close();
  backdropPointerDown = false;
});
dialog.addEventListener("close", () => {
  backdropPointerDown = false;
  returnFocus?.focus({ preventScroll: true });
  returnFocus = undefined;
});

themeButton.hidden = false;
themeButton.setAttribute("aria-pressed", String(document.documentElement.dataset.theme === "dark"));
themeButton.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = nextTheme;
  themeButton.setAttribute("aria-pressed", String(nextTheme === "dark"));

  try {
    localStorage.setItem("portfolio-theme", nextTheme);
  } catch {
    // The current page still reflects the selected theme.
  }
});
