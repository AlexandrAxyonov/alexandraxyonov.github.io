const backToTop = document.querySelector(".back-to-top");
const pageRoot = document.documentElement;
const viewport = window.visualViewport;

function updateBackToTop() {
  const viewportHeight = viewport?.height ?? pageRoot.clientHeight;
  const visible = pageRoot.scrollTop >= viewportHeight;
  backToTop.classList.toggle("is-visible", visible);
  backToTop.inert = !visible;
}

window.addEventListener("scroll", updateBackToTop, { passive: true });
window.addEventListener("resize", updateBackToTop);
viewport?.addEventListener("resize", updateBackToTop);
updateBackToTop();
