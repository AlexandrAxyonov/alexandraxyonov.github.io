const backToTop = document.querySelector(".back-to-top");
const pageRoot = document.documentElement;
const viewport = window.visualViewport;

function updateBackToTop() {
  const { clientHeight, scrollHeight, scrollTop } = pageRoot;
  const viewportHeight = viewport?.height ?? clientHeight;
  const atBottom = scrollTop + clientHeight >= scrollHeight - 1;
  const visible = scrollTop > 0 && (scrollTop >= viewportHeight || atBottom);
  backToTop.classList.toggle("is-visible", visible);
  backToTop.inert = !visible;
}

window.addEventListener("scroll", updateBackToTop, { passive: true });
window.addEventListener("resize", updateBackToTop);
viewport?.addEventListener("resize", updateBackToTop);
updateBackToTop();
