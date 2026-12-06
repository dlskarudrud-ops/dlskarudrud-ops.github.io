(() => {
  "use strict";
  const frames = document.querySelectorAll("iframe.workshop-preview__frame");

  for (const frame of frames) {
    let observer;
    const syncTheme = () => {
      const room = frame.contentDocument?.documentElement;
      if (room) room.dataset.theme = document.documentElement.dataset.theme;
    };

    const fit = () => {
      observer?.disconnect();
      const main = frame.contentDocument?.querySelector("main");
      if (!main) return;
      syncTheme();
      const resize = () => {
        frame.style.height = Math.ceil(main.getBoundingClientRect().height) + "px";
      };
      resize();
      if (typeof ResizeObserver === "function") {
        observer = new ResizeObserver(resize);
        observer.observe(main);
      }
    };

    frame.addEventListener("load", fit);
    window.addEventListener("themechange", syncTheme);
    fit();
  }
})();
