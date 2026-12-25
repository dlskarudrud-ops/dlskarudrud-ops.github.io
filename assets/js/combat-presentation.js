// Each GIF runs once. The reel owns the replay so a short clip cannot
// rewind while the browser is still loading the next pose.
(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const preload = new Map();

  function prepare(src) {
    if (navigator.connection?.saveData) return;
    if (!preload.has(src)) {
      preload.set(src, new Promise(resolve => {
        const link = document.createElement("link");
        link.rel = "preload";
        link.as = "image";
        link.href = src;
        link.onload = link.onerror = event => {
          link.remove();
          if (event.type === "error") preload.delete(src);
          resolve();
        };
        document.head.append(link);
      }));
    }
    return preload.get(src);
  }

  function init(sheet) {
    const reel = sheet.querySelector(".combat-reel");
    const screen = reel.querySelector(".combat-reel__screen");
    const frames = [...screen.querySelectorAll("picture")];
    const sources = frames.map(picture => picture.querySelector("img").src);
    const runs = frames.map(() => 0);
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
    let timer, slow, transition, revision = 0;

    function select(next, repeat = false) {
      if (repeat) {
        continuous = false;
        enabled = true;
      }
      index = next;
      sync();
    }

    function fade(picture, from, to, duration) {
      transition = picture.animate([{ opacity: from }, { opacity: to }], {
        duration, easing: "ease-in-out", fill: "forwards"
      });
    }

    function sync(fadeIn = 0) {
      const id = ++revision;
      clearTimeout(timer);
      clearTimeout(slow);
      transition?.cancel();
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
      if (fadeIn) fade(frame, 0, 1, fadeIn);
      // Reset from frame one, including when the same card is picked again.
      slow = setTimeout(() => screen.classList.add("is-waiting"), 350);
      img.onload = () => {
        // Cached responses may report the URL without its replay fragment.
        if (id !== revision || img.currentSrc.split("#")[0] !== sources[index]) return;
        img.onload = null;
        clearTimeout(slow);
        screen.classList.remove("is-waiting");
        const ready = continuous && prepare(sources[after]);
        timer = setTimeout(async () => {
          await ready;
          if (id !== revision) return;
          const death = screen.id === "reel-states" && index === 2;
          const jump = !continuous && (screen.id === "reel-skill" ||
            (screen.id === "reel-states" && index === 1));
          // Preserve the grounded hold. Never blend a kneeling body into
          // a standing one. Adjacent poses otherwise cut on the same beat.
          const cut = !motion.matches && frame.animate && (death ? 210 : jump ? 105 : 0);
          if (cut) {
            fade(frame, 1, 0, cut);
            try { await transition.finished; } catch { return; }
            if (id !== revision) return;
          }
          if (continuous) index = after;
          sync(cut);
        }, Number(frame.dataset.duration));
      };
      img.onerror = () => {
        if (id !== revision) return;
        enabled = false;
        sync();
        play.textContent = "다시 재생";
      };
      img.loading = "eager";
      // Give each replay a fresh animation timeline, including in Firefox.
      // A fragment is local to the browser and keeps the HTTP URL unchanged.
      img.src = sources[index] + (runs[index]++ ? "#play-" + id : "");
      frame.querySelector("source").media = "not all";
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
    document.addEventListener("visibilitychange", () => sync());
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
