const caseList = document.getElementById("case-list");
const caseTemplate = document.getElementById("case-template");
const projectSection = document.getElementById("projects");
const projectGrid = document.getElementById("project-grid");
const projectCardTemplate = document.getElementById("project-card-template");
const projectDialog = document.getElementById("project-detail");
const projectClose = projectDialog.querySelector(".project-close");
const highlightTemplate = document.getElementById("case-highlight-template");
const screenshotTemplate = document.getElementById("case-screenshot-template");
const troubleshootingTemplate = document.getElementById("case-troubleshooting-template");
const screenshotDialog = document.querySelector(".screenshot-dialog");
const previousScreenshot = screenshotDialog.querySelector(".screenshot-previous");
const nextScreenshot = screenshotDialog.querySelector(".screenshot-next");
const screenshotPosition = screenshotDialog.querySelector(".screenshot-position");
const filters = document.getElementById("filters");
const filterStatus = document.getElementById("filter-status");
const themeButton = document.getElementById("theme");
const navToggle = document.getElementById("nav-toggle");
const navLinks = document.getElementById("nav-links");
const backToTop = document.querySelector(".back-to-top");

let activeScreenshots = [];
let activeScreenshotIndex = 0;
let openProject = null;
let projectOpener = null;
let backdropPointerDown = false;

function fillList(list, items) {
  list.replaceChildren(...items.map((item) => {
    const entry = document.createElement("li");
    entry.textContent = item;
    return entry;
  }));
}

function fillFacts(list, facts) {
  list.replaceChildren(...facts.map(({ label, value }) => {
    const pair = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    pair.append(term, description);
    return pair;
  }));
}

function setupWorkbench(article, scenes) {
  const options = article.querySelector(".workbench-options");
  const title = article.querySelector(".scene-title");
  const summary = article.querySelector(".scene-summary");
  const facts = article.querySelector(".scene-facts");
  const buttons = scenes.map((scene) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = scene.label;
    button.addEventListener("click", () => selectScene(scene, button));
    return button;
  });

  function selectScene(scene, activeButton) {
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button === activeButton));
    }

    title.textContent = scene.title;
    summary.textContent = scene.summary;
    fillFacts(facts, scene.facts);
  }

  options.append(...buttons);
  selectScene(scenes[0], buttons[0]);
}

function setupCaseOverview(article, project) {
  article.classList.add("case-featured");
  article.querySelector(".project-category").hidden = true;
  if (project.painPoints?.length) {
    const problem = article.querySelector(".case-problem-section");
    const painPoints = problem.querySelector(".case-pain-points");
    fillFacts(painPoints, project.painPoints);
    painPoints.hidden = false;
    article.querySelector(".case-summary").after(problem);
  }
  article.querySelector(".case-overview-status").textContent = project.status;
  article.querySelector(".case-overview-role").textContent = project.overviewRole;
  if (project.overviewPeriod) {
    const period = article.querySelector(".case-overview-period");
    const time = period.querySelector("time");
    time.dateTime = project.overviewPeriod.dateTime;
    time.textContent = project.overviewPeriod.label;
    period.hidden = false;
  }
  article.querySelector(".case-overview-tags").append(article.querySelector(".tags"));
  if (project.outcomes?.length) {
    const outcomes = article.querySelector(".case-overview-outcomes");
    fillList(outcomes.querySelector("ul"), project.outcomes);
    outcomes.hidden = false;
  }
  article.querySelector(".case-overview").hidden = false;
  article.querySelector(".workbench").hidden = true;

  const highlights = article.querySelector(".case-highlights");
  for (const scene of project.scenes) {
    const card = highlightTemplate.content.cloneNode(true);
    card.querySelector("h5").textContent = scene.label;
    card.querySelector("p").textContent = scene.summary;
    fillFacts(card.querySelector("dl"), scene.facts);
    highlights.querySelector(".case-highlight-grid").append(card);
  }
  highlights.hidden = false;
}

function showScreenshot(index) {
  activeScreenshotIndex = index;
  const { title, src, alt } = activeScreenshots[index];
  screenshotDialog.querySelector("h2").textContent = title;
  screenshotDialog.querySelector(".screenshot-original").href = src;
  const image = screenshotDialog.querySelector("img");
  image.alt = alt;
  image.src = src;
  screenshotPosition.textContent = `${index + 1} / ${activeScreenshots.length}`;
}

function moveScreenshot(direction) {
  const count = activeScreenshots.length;
  showScreenshot((activeScreenshotIndex + direction + count) % count);
}

previousScreenshot.addEventListener("click", () => moveScreenshot(-1));
nextScreenshot.addEventListener("click", () => moveScreenshot(1));
screenshotDialog.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    screenshotDialog.close();
    return;
  }
  if (activeScreenshots.length < 2 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!direction) return;

  event.preventDefault();
  moveScreenshot(direction);
});

function createScreenshot(screenshots, index) {
  const { src, width, height, alt, title, caption } = screenshots[index];
  const card = screenshotTemplate.content.cloneNode(true);
  const image = card.querySelector("img");
  image.width = width;
  image.height = height;
  image.alt = alt;
  image.src = src;
  card.querySelector(".case-screenshot-title").textContent = title;
  card.querySelector(".case-screenshot-caption").textContent = caption;

  const link = card.querySelector(".case-screenshot-link");
  link.href = src;
  link.setAttribute("aria-label", `${title} 화면 크게 보기`);
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();

    activeScreenshots = screenshots;
    const singleImage = screenshots.length === 1;
    previousScreenshot.hidden = singleImage;
    nextScreenshot.hidden = singleImage;
    screenshotPosition.hidden = singleImage;
    showScreenshot(index);
    screenshotDialog.showModal();
  });
  return card;
}

function createTroubleshootingItem({ title, problem, solution, verification }, index) {
  const fragment = troubleshootingTemplate.content.cloneNode(true);
  const item = fragment.querySelector("details");
  item.open = index === 0;
  item.querySelector("summary").textContent = title;
  fillFacts(item.querySelector("dl"), [
    { label: "문제", value: problem },
    { label: "해결", value: solution },
    { label: "검증", value: verification },
  ]);
  return fragment;
}

function setupWalkthrough(article, project) {
  const section = article.querySelector(".case-video");
  const video = section.querySelector("video");
  const toggle = section.querySelector(".case-video-toggle");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let inView = false;
  let playbackPreference = null;

  video.id = `${project.id}-walkthrough`;
  video.src = project.walkthrough.src;
  video.poster = project.walkthrough.poster;
  video.setAttribute("aria-label", `${project.title} 이용 방법 시연`);
  toggle.setAttribute("aria-controls", video.id);
  section.querySelector("p").textContent = project.walkthrough.description;
  section.hidden = false;

  function playVideo() {
    video.play().catch(() => {
      // Browser autoplay restrictions can require the play button.
    });
  }

  function updatePlayback() {
    if (inView && (playbackPreference ?? !reducedMotion.matches)) {
      playVideo();
    } else {
      video.pause();
    }
  }

  video.addEventListener("play", () => { toggle.textContent = "일시정지"; });
  video.addEventListener("pause", () => { toggle.textContent = "재생"; });
  toggle.addEventListener("click", () => {
    playbackPreference = video.paused;
    if (playbackPreference) playVideo();
    else video.pause();
  });
  reducedMotion.addEventListener("change", updatePlayback);

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.25;
    updatePlayback();
  }, { threshold: 0.25 });
  observer.observe(video);
}

function createCase(project) {
  const fragment = caseTemplate.content.cloneNode(true);
  const article = fragment.querySelector(".case");
  const title = article.querySelector(".case-title");

  article.id = project.id;
  article.setAttribute("aria-labelledby", `${project.id}-title`);
  title.id = `${project.id}-title`;
  title.textContent = project.title;
  article.querySelector(".project-category").textContent = `${project.category} · ${project.status}`;
  article.querySelector(".case-summary").textContent = project.summary;
  article.querySelector(".case-problem").textContent = project.problem;
  article.querySelector(".case-role-title").textContent = project.roleTitle ?? "담당 역할";
  article.querySelector(".case-role").textContent = project.role;

  fillList(article.querySelector(".tags"), project.tags);
  fillList(article.querySelector(".case-flow"), project.flow);
  fillList(article.querySelector(".case-implementation"), project.implementation);
  fillList(article.querySelector(".case-verification"), project.verification);

  if (project.metrics) {
    const metrics = article.querySelector(".case-metrics");
    fillFacts(metrics, project.metrics);
    metrics.hidden = false;
  }

  const actions = article.querySelector(".case-actions");
  if (project.demo) {
    const link = actions.querySelector(".case-demo");
    link.href = project.demo;
    link.setAttribute("aria-label", `${project.title} 배포 사이트 보기`);
    link.hidden = false;
    actions.hidden = false;
  }

  if (project.source) {
    const link = article.querySelector(".case-source");
    link.href = project.source;
    link.hidden = false;
    link.setAttribute("aria-label", `${project.title} GitHub 소스 보기`);
    if (project.overviewRole) {
      actions.prepend(link);
      actions.hidden = false;
    }
  }

  if (project.overviewRole) {
    setupCaseOverview(article, project);
  } else {
    setupWorkbench(article, project.scenes);
  }
  if (project.screenshots?.length) {
    const gallery = article.querySelector(".case-gallery");
    gallery.querySelector(".case-gallery-grid").append(...project.screenshots.map((_, index, screenshots) => createScreenshot(screenshots, index)));
    gallery.hidden = false;
  }
  if (project.walkthrough) setupWalkthrough(article, project);
  if (project.troubleshooting?.length) {
    const troubleshooting = article.querySelector(".case-troubleshooting");
    troubleshooting.querySelector(".case-troubleshooting-list").append(...project.troubleshooting.map(createTroubleshootingItem));
    troubleshooting.hidden = false;
  }

  return fragment;
}

function createProjectCard(project) {
  const fragment = projectCardTemplate.content.cloneNode(true);
  const card = fragment.querySelector("li");
  const link = card.querySelector("a");
  const title = card.querySelector("h3");
  card.dataset.groups = project.groups.join(" ");
  link.id = `card-${project.id}`;
  link.href = `#${project.id}`;
  link.setAttribute("aria-haspopup", "dialog");
  title.id = `card-${project.id}-title`;
  title.textContent = project.title;
  link.setAttribute("aria-labelledby", title.id);
  card.querySelector(".project-card-category").textContent = `${project.category} · ${project.status}`;
  card.querySelector(".project-card-summary").textContent = project.cardSummary ?? project.summary;

  const preview = project.preview;
  if (preview) {
    const image = card.querySelector("img");
    image.src = preview;
    image.hidden = false;
  }

  return fragment;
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

function showProjectRoute() {
  const target = document.getElementById(window.location.hash.slice(1));
  const article = target?.parentElement === caseList ? target : null;
  if (article === openProject) return;
  openProject = article;

  if (screenshotDialog.open) screenshotDialog.close();
  for (const entry of caseList.children) entry.hidden = entry !== article;

  if (article) {
    const title = article.querySelector(".case-title");
    projectClose.disabled = false;
    projectDialog.setAttribute("aria-labelledby", title.id);
    if (!projectDialog.open) {
      const scrollPosition = window.scrollY;
      projectDialog.showModal();
      window.scrollTo({ top: scrollPosition, behavior: "instant" });
    }
    caseList.scrollTo({ top: 0, behavior: "instant" });
    title.focus({ preventScroll: true });
  } else {
    projectDialog.close();
    const returnTarget = projectOpener?.getClientRects().length ? projectOpener : document.getElementById("projects-title");
    requestAnimationFrame(() => {
      if (!projectDialog.open) returnTarget.focus({ preventScroll: true });
    });
  }
}

function openProjectFromLink(event) {
  const link = event.target.closest("a");
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  event.preventDefault();
  projectOpener = link;
  link.focus({ preventScroll: true });
  history.pushState({ portfolioProject: true }, "", link.hash);
  showProjectRoute();
}

function closeProject() {
  if (!projectDialog.open || projectClose.disabled) return;
  projectClose.disabled = true;
  if (history.state?.portfolioProject) {
    history.back();
  } else {
    history.replaceState(null, "", "#projects");
    showProjectRoute();
    projectSection.scrollIntoView();
  }
}

caseList.append(...projects.map(createCase));
projectGrid.append(...projects.map(createProjectCard));
filters.hidden = false;

filters.addEventListener("click", (event) => {
  const activeFilter = event.target.closest("[data-filter]");
  if (activeFilter) filterProjects(activeFilter);
});
projectGrid.addEventListener("click", openProjectFromLink);
projectClose.addEventListener("click", closeProject);
projectDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeProject();
});
projectDialog.addEventListener("pointerdown", (event) => {
  backdropPointerDown = event.target === projectDialog;
});
projectDialog.addEventListener("click", (event) => {
  if (backdropPointerDown && event.target === projectDialog) closeProject();
  backdropPointerDown = false;
});
window.addEventListener("popstate", showProjectRoute);
window.addEventListener("hashchange", showProjectRoute);
showProjectRoute();

function updateBackToTop() {
  backToTop.hidden = window.scrollY < Math.min(window.innerHeight / 2, 360);
}

window.addEventListener("scroll", updateBackToTop, { passive: true });
window.addEventListener("resize", updateBackToTop);
window.addEventListener("pageshow", updateBackToTop);
updateBackToTop();

navToggle.hidden = false;
navToggle.addEventListener("click", () => {
  navToggle.setAttribute("aria-expanded", String(navToggle.getAttribute("aria-expanded") !== "true"));
});
navLinks.addEventListener("click", event => {
  if (event.target.closest("a")) navToggle.setAttribute("aria-expanded", "false");
});
document.querySelector(".navigation").addEventListener("keydown", event => {
  if (event.key !== "Escape" || navToggle.getAttribute("aria-expanded") !== "true") return;
  navToggle.setAttribute("aria-expanded", "false");
  navToggle.focus();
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
