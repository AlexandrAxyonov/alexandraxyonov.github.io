const service = document.querySelector("#academic-service");
const journalToggle = service.querySelector(".journal-toggle");
const additionalJournals = service.querySelectorAll("[data-additional-journal]");
const collapsedLabel = journalToggle.textContent;

journalToggle.hidden = additionalJournals.length === 0;
journalToggle.addEventListener("click", () => {
  const expand = journalToggle.getAttribute("aria-expanded") === "false";
  for (const item of additionalJournals) item.hidden = !expand;
  journalToggle.setAttribute("aria-expanded", String(expand));
  journalToggle.textContent = expand ? journalToggle.dataset.expandedLabel : collapsedLabel;
});
