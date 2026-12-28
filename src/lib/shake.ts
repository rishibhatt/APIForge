/** Plays the t-input shake once. Safe to call again while it runs. */
export function shake(el: HTMLElement | null) {
  if (!el) return;
  el.classList.remove("is-shaking");
  void el.offsetWidth;
  el.classList.add("is-shaking");
  el.addEventListener("animationend", () => el.classList.remove("is-shaking"), { once: true });
}
