const query = document.querySelector("#publication-query");
const count = document.querySelector("#publication-count");
const yearNavigation = document.querySelector(".year-nav");
const yearLinks = new Map([...yearNavigation.querySelectorAll("a")].map(link => [link.hash.slice(1), link]));
const messages = JSON.parse(document.querySelector("#publication-messages").textContent);
const plural = new Intl.PluralRules(document.documentElement.lang);

function searchWords(text) {
  return text.toLowerCase().normalize("NFKD").replace(/\p{M}+/gu, "").match(/[\p{L}\p{N}]+/gu) ?? [];
}

const groups = [...document.querySelectorAll(".publication-year")].map(section => ({
  section,
  link: yearLinks.get(section.id),
  papers: [...section.querySelectorAll(".publication")].map(paper => ({
    paper,
    text: searchWords([
      ...[...paper.querySelectorAll("h3, .publication-authors, .publication-venue")].map(field => field.textContent),
      paper.dataset.searchAlias ?? "",
    ].join(" ")).join(" "),
  })),
}));

let activeYear;
let yearUpdatePending = false;

function updateActiveYear() {
  yearUpdatePending = false;
  const visible = groups.map(({ section }) => section).filter(section => !section.hidden);
  let current = visible[0];
  if (current) {
    const root = document.documentElement;
    const anchorOffset = parseFloat(getComputedStyle(root).scrollPaddingTop)
      + parseFloat(getComputedStyle(current).scrollMarginTop);
    const focusLine = Math.max(anchorOffset + 1, root.clientHeight * 0.28);
    for (const section of visible) {
      if (section.getBoundingClientRect().top > focusLine) break;
      current = section;
    }
    if (window.scrollY > 0 && window.scrollY + root.clientHeight >= root.scrollHeight - 1) {
      current = visible.at(-1);
    }
  }
  if (current === activeYear) return;
  activeYear?.classList.remove("is-active-year");
  current?.classList.add("is-active-year");
  activeYear = current;
}

function scheduleYearUpdate() {
  if (yearUpdatePending) return;
  yearUpdatePending = true;
  requestAnimationFrame(updateActiveYear);
}

function filterPublications() {
  const words = searchWords(query.value);
  let matches = 0;
  for (const { section, link, papers } of groups) {
    let visible = false;
    for (const { paper, text } of papers) {
      const matched = words.every(word => text.includes(word));
      paper.hidden = !matched;
      visible ||= matched;
      if (matched) matches += 1;
    }
    section.hidden = !visible;
    link.hidden = !visible;
  }
  yearNavigation.hidden = matches === 0;
  const labels = words.length ? messages.results : messages.publications;
  count.textContent = matches ? `${matches} ${labels[plural.select(matches)]}` : messages.empty;
  scheduleYearUpdate();
}

query.addEventListener("input", filterPublications);
window.addEventListener("scroll", scheduleYearUpdate, { passive: true });
window.addEventListener("resize", scheduleYearUpdate);
query.closest(".publication-search").hidden = false;
filterPublications();

const dialog = document.querySelector("#citation-dialog");
const citationText = document.querySelector("#citation-text");
const copyButton = document.querySelector("#copy-citation");
const citationStatus = document.querySelector("#citation-status");

if (typeof dialog.showModal === "function") {
  for (const button of document.querySelectorAll(".publication-bibtex")) {
    button.hidden = false;
    button.addEventListener("click", () => {
      citationText.textContent = button.dataset.citation;
      citationStatus.textContent = "";
      dialog.showModal();
    });
  }
}

copyButton.hidden = !navigator.clipboard?.writeText;
copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(citationText.textContent);
    citationStatus.textContent = messages.copied;
  } catch {
    citationStatus.textContent = messages.copy_failed;
  }
});
