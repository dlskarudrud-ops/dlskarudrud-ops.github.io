// Each sheet has three real GIFs, timed in 40 ms exposures. Keep only the
// visible shot animated. A still supplies the stop pose and reduced-motion view.
(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const preload = new Set();

  function prepare(img) {
    if (preload.has(img.src) || navigator.connection?.saveData) return;
    preload.add(img.src);
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = img.src;
    document.head.append(link);
    // Preload the next GIF, not a hidden running animation.
    link.onload = link.onerror = () => link.remove();
  }

  function init(sheet) {
    const reel = sheet.querySelector(".combat-reel");
    const screen = reel.querySelector(".combat-reel__screen");
    const frames = [...screen.querySelectorAll("picture")];
    const buttons = [...reel.querySelectorAll(".combat-reel__chapters button")];
    const cards = [...sheet.querySelectorAll(".combat-scene__play")];
    const lines = [...sheet.querySelectorAll(".combat-sequence li")];
    const play = reel.querySelector(".combat-reel__toggle");
    const mode = reel.querySelector(".combat-reel__mode");
    function reveal() {
      const bounds = screen.getBoundingClientRect();
      const viewTop = document.querySelector("[data-nav]")?.getBoundingClientRect().bottom || 0;
      const overlap = Math.min(innerHeight, bounds.bottom) - Math.max(viewTop, bounds.top);
      if (overlap < Math.min(bounds.height, innerHeight - viewTop) * .55) {
        screen.scrollIntoView({ block: "center", behavior: motion.matches ? "instant" : "smooth" });
      }
    }
    let index = 0;
    let continuous = true;
    let enabled = !motion.matches;
    let visible = false;
    let timer, slow, revision = 0;

    function select(next, repeat = false) {
      if (repeat) {
        continuous = false;
        enabled = true;
      }
      index = next;
      sync();
    }

    function sync() {
      const id = ++revision;
      clearTimeout(timer);
      clearTimeout(slow);
      const active = visible && enabled && !document.hidden;
      screen.classList.remove("is-waiting");
      mode.setAttribute("aria-pressed", continuous);
      play.textContent = enabled ? "정지" : "재생";
      play.classList.toggle("is-stopped", !enabled);
      frames.forEach((picture, i) => {
        const chosen = i === index;
        const still = picture.querySelector("source");
        const img = picture.querySelector("img");
        img.onload = img.onerror = null;
        if (!chosen || !active) still.media = "all";
        picture.hidden = !chosen;
        picture.classList.toggle("is-current", chosen);
        buttons[i].setAttribute("aria-pressed", chosen);
        cards[i].setAttribute("aria-pressed", chosen);
        lines[i].classList.toggle("is-playing", chosen);
      });
      if (!active) return;

      const frame = frames[index];
      const img = frame.querySelector("img");
      const after = (index + 1) % frames.length;
      // Reset from frame one, including when the same card is picked again.
      slow = setTimeout(() => screen.classList.add("is-waiting"), 350);
      img.onload = () => {
        if (id !== revision || img.currentSrc !== img.src) return;
        clearTimeout(slow);
        screen.classList.remove("is-waiting");
        if (continuous) {
          prepare(frames[after].querySelector("img"));
          timer = setTimeout(() => select(after), Number(frame.dataset.duration));
        }
      };
      img.onerror = () => {
        if (id !== revision) return;
        enabled = false;
        sync();
        play.textContent = "다시 재생";
      };
      img.loading = "eager";
      frame.querySelector("source").media = "not all";
      img.src = img.src;
    }

    cards.forEach((card, i) => {
      card.hidden = false;
      function repeatShot() {
        select(i, true);
        reveal();
      }
      card.addEventListener("click", repeatShot);
      buttons[i].addEventListener("click", repeatShot);
    });
    play.addEventListener("click", () => {
      enabled = !enabled;
      sync();
      if (enabled) reveal();
    });
    mode.addEventListener("click", () => {
      continuous = !continuous;
      enabled = true;
      select(continuous ? 0 : index);
      reveal();
    });
    motion.addEventListener("change", event => {
      enabled = !event.matches;
      sync();
    });
    document.addEventListener("visibilitychange", sync);
    reel.querySelector("figcaption").hidden = false;
    sync();
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        const entry = entries.at(-1);
        const threshold = entry.rootBounds && entry.rootBounds.height < entry.boundingClientRect.height
          ? .25 : .5;
        const onScreen = entry.isIntersecting && entry.intersectionRatio >= threshold;
        if (visible === onScreen) return;
        visible = onScreen;
        sync();
      }, { rootMargin: "-68px 0px 0px 0px", threshold: [.25, .5] });
      observer.observe(screen);
    } else {
      visible = true;
      sync();
    }
  }
  document.querySelectorAll(".combat-sheet").forEach(init);
})();
