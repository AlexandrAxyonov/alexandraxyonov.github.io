const backToTop = document.querySelector(".back-to-top");
const pageRoot = document.documentElement;

function updateBackToTop() {
  const { clientHeight, scrollHeight, scrollTop } = pageRoot;
  const threshold = Math.min(clientHeight, (scrollHeight - clientHeight) / 2);
  backToTop.hidden = scrollTop === 0 || scrollTop < threshold;
}

window.addEventListener("scroll", updateBackToTop, { passive: true });
window.addEventListener("resize", updateBackToTop);
updateBackToTop();
