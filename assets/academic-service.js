import { conferences, journals } from "./academic-service-data.js?v=en-links";

const service = document.querySelector("#academic-service");
const journalList = service.querySelector("#service-journals");
const journalToggle = service.querySelector(".journal-toggle");
const conferenceList = service.querySelector("#service-conferences");
const additionalJournals = [];

for (const { name, url, featured } of journals) {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = name;
  item.append(link);
  if (!featured) {
    item.hidden = true;
    additionalJournals.push(item);
  }
  journalList.append(item);
}

for (const { name, roles } of conferences) {
  const item = document.createElement("li");
  const title = document.createElement("h4");
  title.textContent = name;
  item.append(title);

  for (const role of roles) {
    const description = document.createElement("p");
    description.textContent = role;
    item.append(description);
  }

  conferenceList.append(item);
}

journalToggle.hidden = additionalJournals.length === 0;
journalToggle.addEventListener("click", () => {
  const expand = journalToggle.getAttribute("aria-expanded") === "false";
  for (const item of additionalJournals) item.hidden = !expand;
  journalToggle.setAttribute("aria-expanded", String(expand));
  journalToggle.textContent = expand ? "Show less" : "View all journals";
});
service.hidden = false;
