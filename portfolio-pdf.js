(() => {
  const openButton = document.getElementById("portfolio-pdf-open");
  const dialog = document.getElementById("portfolio-pdf-dialog");
  const deck = document.getElementById("pdf-deck");
  const preview = document.getElementById("pdf-preview");
  const previous = document.getElementById("pdf-previous");
  const next = document.getElementById("pdf-next");
  const position = document.getElementById("pdf-page-position");
  const save = document.getElementById("pdf-save");
  const status = document.getElementById("pdf-save-status");
  let currentPage = 0;

  new ResizeObserver(([entry]) => {
    preview.style.setProperty("--pdf-preview-scale", entry.contentRect.width / deckSlideWidth);
  }).observe(preview);
  const deckSlideWidth = 1056;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function appendSlide(title, subtitle, content, className = "") {
    const slide = element("article", null, "pdf-slide");
    slide.dataset.title = title;
    if (className) slide.classList.add(className);

    const header = element("header", null, "pdf-slide-header");
    header.append(element("p", subtitle), element("h2", title));
    const footer = element("footer", null, "pdf-slide-footer");
    const website = document.createElement("a");
    website.href = document.querySelector('meta[property="og:url"]').content;
    website.textContent = website.hostname;
    footer.append(website, element("span", String(deck.children.length + 1).padStart(2, "0")));
    slide.append(header, content, footer);
    deck.append(slide);
  }

  function buildDeck() {
    const profile = document.querySelector(".hero-profile");
    const cover = element("div", null, "pdf-cover-content");
    const introduction = element("div");
    const heading = document.querySelector(".hero h1").cloneNode(true);
    heading.removeAttribute("id");
    introduction.append(heading, document.querySelector(".hero-lead").cloneNode(true));
    const github = document.querySelector(".contact-panel a").cloneNode(true);
    github.removeAttribute("class");
    github.textContent = github.hostname + github.pathname;
    introduction.append(github);
    cover.append(introduction, profile.querySelector("img").cloneNode(true));
    appendSlide(profile.querySelector("strong").textContent, "AI · SW 개발 포트폴리오", cover, "pdf-cover-slide");

    for (const project of projects) {
      const content = element("div", null, "pdf-project-content");
      const details = element("div", null, "pdf-project-details");
      details.append(element("p", project.summary, "pdf-project-summary"));
      details.append(element("h3", "담당 역할"), element("p", project.overviewRole ?? project.role));
      if (project.outcomes?.length) {
        const outcomes = element("ul");
        fillList(outcomes, project.outcomes);
        details.append(element("h3", "주요 성과"), outcomes);
      }

      const visual = element("div", null, "pdf-project-visual");
      if (project.preview) {
        const image = element("img");
        image.src = project.preview;
        image.alt = `${project.title} 대표 화면`;
        visual.append(image);
      }
      const tags = element("ul", null, "pdf-tags");
      fillList(tags, project.tags);
      visual.append(tags);
      const link = element("a", "웹에서 프로젝트 상세 보기");
      const projectUrl = new URL(document.querySelector('meta[property="og:url"]').content);
      projectUrl.hash = project.id;
      link.href = projectUrl.href;
      link.setAttribute("aria-label", `${project.title} 프로젝트 상세 보기`);
      visual.append(link);
      content.append(details, visual);
      const subtitle = [project.category, project.status, project.overviewPeriod?.label].filter(Boolean).join(" · ");
      appendSlide(project.title, subtitle, content);
    }

    const skills = document.querySelector(".skill-grid").cloneNode(true);
    skills.className = "pdf-skills";
    for (const tags of skills.querySelectorAll(".tags")) tags.className = "pdf-tags";
    appendSlide("Skills", "프로젝트와 SKALA 실습에서 사용한 기술", skills);

    const experience = document.querySelector(".experience-groups").cloneNode(true);
    experience.className = "pdf-experience";
    for (const node of experience.querySelectorAll("[id], [aria-labelledby]")) {
      node.removeAttribute("id");
      node.removeAttribute("aria-labelledby");
    }
    appendSlide(document.getElementById("experience-title").textContent, "김서영 · AI·SW 개발 포트폴리오", experience);
  }

  function showPage(index) {
    currentPage = index;
    const slide = deck.children[index];
    preview.replaceChildren(slide.cloneNode(true));
    position.textContent = `${index + 1} / ${deck.children.length}`;
    position.setAttribute("aria-label", `${deck.children.length}페이지 중 ${index + 1}페이지, ${slide.dataset.title}`);
    previous.setAttribute("aria-disabled", String(index === 0));
    next.setAttribute("aria-disabled", String(index === deck.children.length - 1));
  }

  openButton.addEventListener("click", () => {
    if (!deck.children.length) buildDeck();
    document.getElementById("pdf-page-count").textContent = deck.children.length;
    showPage(0);
    dialog.showModal();
  });

  previous.addEventListener("click", () => {
    if (currentPage > 0) showPage(currentPage - 1);
  });
  next.addEventListener("click", () => {
    if (currentPage < deck.children.length - 1) showPage(currentPage + 1);
  });

  save.addEventListener("click", async () => {
    if (save.getAttribute("aria-disabled") === "true") return;
    save.setAttribute("aria-disabled", "true");
    status.textContent = "PDF를 준비하고 있습니다.";
    try {
      await Promise.allSettled([
        document.fonts.ready,
        ...Array.from(deck.querySelectorAll("img"), (image) => image.decode()),
      ]);
      if (dialog.open) window.print();
    } finally {
      status.textContent = "";
      save.removeAttribute("aria-disabled");
    }
  });

  openButton.hidden = false;
})();
