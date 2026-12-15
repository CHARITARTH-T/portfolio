(function () {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasFinePointer = window.matchMedia("(pointer: fine)").matches;

  const menuToggle = document.getElementById("menu-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");
  const toast = document.getElementById("toast");
  const scrollProgress = document.getElementById("scroll-progress");
  const cursorGlow = document.getElementById("cursor-glow");
  const navLinks = Array.from(document.querySelectorAll(".nav-links .nav-link"));
  const railItems = Array.from(document.querySelectorAll(".section-rail .rail-item"));
  const sections = Array.from(document.querySelectorAll("main section.portfolio-section[id]"));

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => {
      toast.classList.remove("visible");
    }, 2200);
  }

  // --------------------------------------------------------------------------
  // 1. Mobile Navigation Drawer
  // --------------------------------------------------------------------------
  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mobileDrawer.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileDrawer.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // --------------------------------------------------------------------------
  // 2. Active Section Highlighting + Scroll Progress Bar
  // --------------------------------------------------------------------------
  function setActiveSection(id) {
    sections.forEach((sec) => {
      sec.classList.toggle("is-active", sec.id === id);
    });
    navLinks.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
    });
    railItems.forEach((item) => {
      item.classList.toggle("active", item.getAttribute("href") === `#${id}`);
    });
  }

  function updateActiveSectionFromScroll() {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollProgress && docHeight > 0) {
      const ratio = Math.min(1, Math.max(0, window.scrollY / docHeight));
      scrollProgress.style.transform = `scaleX(${ratio})`;
    }

    const anchorY = window.innerHeight * 0.34;
    let current = sections[0]?.id;
    for (const sec of sections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= anchorY) {
        current = sec.id;
      }
    }
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24) {
      current = sections[sections.length - 1]?.id || current;
    }
    if (current) setActiveSection(current);
  }

  let scrollTicking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        updateActiveSectionFromScroll();
        scrollTicking = false;
      });
    },
    { passive: true }
  );
  updateActiveSectionFromScroll();

  // Immediately highlight target section on nav / rail click
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const targetId = anchor.getAttribute("href").slice(1);
      const targetSec = sections.find((s) => s.id === targetId);
      if (targetSec) {
        e.preventDefault();
        scrollToSection(targetSec);
      }
    });
  });

  // Smooth 1-scroll full-section navigation on desktop
  const navHeight = 74;
  let snapLocked = false;
  let snapTimer = null;

  function getActiveSectionIndex() {
    const anchorY = window.innerHeight * 0.4;
    let idx = 0;
    sections.forEach((sec, i) => {
      if (sec.getBoundingClientRect().top <= anchorY) idx = i;
    });
    return idx;
  }

  function scrollToSection(sec) {
    if (!sec) return;
    snapLocked = true;
    setActiveSection(sec.id);
    const top = sec.id === "hero" ? 0 : Math.max(0, sec.offsetTop - navHeight);
    window.scrollTo({ top, behavior: prefersReducedMotion ? "auto" : "smooth" });
    window.clearTimeout(snapTimer);
    snapTimer = window.setTimeout(() => {
      snapLocked = false;
    }, 650);
  }

  window.addEventListener(
    "wheel",
    (e) => {
      if (window.innerWidth <= 1060 || prefersReducedMotion) return;
      if (document.getElementById("cmd-modal")?.classList.contains("open")) return;
      if (Math.abs(e.deltaY) < 16) return;

      const idx = getActiveSectionIndex();
      const activeSec = sections[idx];
      if (!activeSec) return;

      const rect = activeSec.getBoundingClientRect();
      const availHeight = window.innerHeight - navHeight;
      const fitsInViewport = rect.height <= availHeight + 20;
      const goingDown = e.deltaY > 0;

      if (!fitsInViewport) {
        const atBottom = rect.bottom <= window.innerHeight + 12;
        const atTop = rect.top >= navHeight - 12;
        if (goingDown && !atBottom) return;
        if (!goingDown && !atTop) return;
      }

      const nextIdx = goingDown ? idx + 1 : idx - 1;
      if (nextIdx < 0 || nextIdx >= sections.length) return;

      e.preventDefault();
      if (snapLocked) return;
      scrollToSection(sections[nextIdx]);
    },
    { passive: false }
  );

  document.addEventListener("keydown", (e) => {
    if (window.innerWidth <= 1060) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (document.getElementById("cmd-modal")?.classList.contains("open")) return;

    if (e.key === "ArrowDown" || e.key === "PageDown") {
      const idx = getActiveSectionIndex();
      if (idx + 1 < sections.length) {
        e.preventDefault();
        scrollToSection(sections[idx + 1]);
      }
    } else if (e.key === "ArrowUp" || e.key === "PageUp") {
      const idx = getActiveSectionIndex();
      if (idx - 1 >= 0) {
        e.preventDefault();
        scrollToSection(sections[idx - 1]);
      }
    }
  });

  // --------------------------------------------------------------------------
  // 3. Mouse Animations: Ambient Spotlight, Card 3D Tilt/Glow, Magnetic CTAs
  // --------------------------------------------------------------------------
  const mouse = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.3, active: false };

  if (hasFinePointer && !prefersReducedMotion) {
    const glowPos = { x: mouse.x, y: mouse.y };

    window.addEventListener(
      "pointermove",
      (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        if (!mouse.active) {
          mouse.active = true;
          document.body.classList.add("pointer-active");
        }
      },
      { passive: true }
    );

    document.addEventListener("mouseleave", () => {
      mouse.active = false;
      document.body.classList.remove("pointer-active");
    });

    function animateSpotlight() {
      glowPos.x += (mouse.x - glowPos.x) * 0.14;
      glowPos.y += (mouse.y - glowPos.y) * 0.14;
      if (cursorGlow) {
        cursorGlow.style.transform = `translate3d(${glowPos.x}px, ${glowPos.y}px, 0) translate3d(-50%, -50%, 0)`;
      }
      window.requestAnimationFrame(animateSpotlight);
    }
    window.requestAnimationFrame(animateSpotlight);

    // Interactive Card Radial Glow + Subtle 3D Tilt
    document.querySelectorAll(".interactive-card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty("--mx", `${x}px`);
        card.style.setProperty("--my", `${y}px`);

        const rotateY = ((x / rect.width) - 0.5) * 4;
        const rotateX = ((y / rect.height) - 0.5) * -4;
        card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-2px)`;
      });

      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
    });

    // Magnetic CTA Buttons
    document.querySelectorAll(".btn-magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "";
      });
    });
  }

  // --------------------------------------------------------------------------
  // 4. Interactive Cloud-Node Canvas Mesh
  // --------------------------------------------------------------------------
  const canvas = document.getElementById("mesh-canvas");
  if (canvas && !prefersReducedMotion) {
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let nodes = [];

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(52, Math.max(22, Math.floor((width * height) / 30000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.34,
        vy: (Math.random() - 0.5) * 0.34,
        r: Math.random() * 1.5 + 1,
      }));
    }

    function drawMesh() {
      if (document.hidden) {
        window.requestAnimationFrame(drawMesh);
        return;
      }
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;

        // Gentle mouse attraction
        if (mouse.active) {
          const dx = mouse.x - n.x;
          const dy = mouse.y - n.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 190 && dist > 1) {
            n.x += (dx / dist) * 0.35;
            n.y += (dy / dist) * 0.35;
          }
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const d = Math.hypot(n.x - m.x, n.y - m.y);
          if (d < 140) {
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle = `rgba(16, 185, 129, ${(1 - d / 140) * 0.14})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        if (mouse.active) {
          const dm = Math.hypot(n.x - mouse.x, n.y - mouse.y);
          if (dm < 175) {
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - dm / 175) * 0.28})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      window.requestAnimationFrame(drawMesh);
    }

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    window.requestAnimationFrame(drawMesh);
  }

  // --------------------------------------------------------------------------
  // 5. Interactive Terminal Tabs
  // --------------------------------------------------------------------------
  const termTabs = Array.from(document.querySelectorAll(".terminal-tab"));
  const termPanels = Array.from(document.querySelectorAll(".telemetry-panel"));
  const termCmd = document.getElementById("terminal-cmd");
  const termCopy = document.getElementById("terminal-copy");

  termTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.getAttribute("data-tab");
      const cmd = tab.getAttribute("data-cmd") || "";
      termTabs.forEach((t) => t.classList.toggle("active", t === tab));
      termPanels.forEach((p) => p.classList.toggle("active", p.getAttribute("data-panel") === target));
      if (termCmd) termCmd.textContent = `$ ${cmd}`;
      if (termCopy) termCopy.setAttribute("data-copy", cmd);
    });
  });

  // --------------------------------------------------------------------------
  // 6. Technical Skills Filtering & Live Search
  // --------------------------------------------------------------------------
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));
  const skillCards = Array.from(document.querySelectorAll(".skill-card"));
  const skillSearch = document.getElementById("skill-search");
  let activeCategory = "all";

  function applySkillFilters() {
    const query = (skillSearch?.value || "").trim().toLowerCase();

    skillCards.forEach((card) => {
      const category = card.getAttribute("data-category") || "";
      const pills = Array.from(card.querySelectorAll(".skill-pill"));
      const catMatches = activeCategory === "all" || category === activeCategory;

      let anyPillMatch = false;
      pills.forEach((pill) => {
        const text = pill.textContent.toLowerCase();
        const match = query.length > 0 && text.includes(query);
        pill.classList.toggle("is-match", match);
        if (query.length === 0 || text.includes(query)) anyPillMatch = true;
      });

      const cardTitleMatch = card.querySelector("h3")?.textContent.toLowerCase().includes(query);
      const visible = catMatches && (query.length === 0 || anyPillMatch || cardTitleMatch);
      card.classList.toggle("is-hidden", !visible);
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.getAttribute("data-filter") || "all";
      filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      applySkillFilters();
    });
  });

  if (skillSearch) {
    skillSearch.addEventListener("input", applySkillFilters);
  }

  // --------------------------------------------------------------------------
  // 7. Animated KPI Counters & Progressive Scroll Reveal
  // --------------------------------------------------------------------------
  function animateCounter(el) {
    const target = parseFloat(el.getAttribute("data-count") || "");
    if (Number.isNaN(target)) return;
    const prefix = el.getAttribute("data-prefix") || "";
    const suffix = el.getAttribute("data-suffix") || "";
    const decimals = Number(el.getAttribute("data-decimals") || "0");
    if (prefersReducedMotion) {
      el.textContent = `${prefix}${target.toFixed(decimals)}${suffix}`;
      return;
    }

    const duration = 900;
    const start = performance.now();
    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = (target * eased).toFixed(decimals);
      el.textContent = `${prefix}${val}${suffix}`;
      if (progress < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  const revealNodes = document.querySelectorAll("[data-reveal]");
  if (revealNodes.length && "IntersectionObserver" in window && !prefersReducedMotion) {
    revealNodes.forEach((el) => el.classList.add("reveal"));
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          entry.target.querySelectorAll("[data-count]").forEach(animateCounter);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08 }
    );
    revealNodes.forEach((el) => revealObserver.observe(el));
  } else {
    document.querySelectorAll("[data-count]").forEach(animateCounter);
  }

  // --------------------------------------------------------------------------
  // 8. Copy-to-Clipboard & Command Palette (Ctrl/Cmd + K)
  // --------------------------------------------------------------------------
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.getAttribute("data-copy");
      const label = btn.getAttribute("data-copy-label") || "Copied to clipboard";
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        showToast(label);
      } catch {
        showToast(value);
      }
    });
  });

  const cmdModal = document.getElementById("cmd-modal");
  const cmdInput = document.getElementById("cmd-input");
  const cmdOpenBtn = document.getElementById("cmd-open");
  const cmdItems = Array.from(document.querySelectorAll(".cmd-item"));

  function openCmd() {
    if (!cmdModal) return;
    cmdModal.classList.add("open");
    if (cmdInput) {
      cmdInput.value = "";
      cmdItems.forEach((item) => (item.style.display = "flex"));
      window.setTimeout(() => cmdInput.focus(), 20);
    }
  }

  function closeCmd() {
    if (cmdModal) cmdModal.classList.remove("open");
  }

  if (cmdOpenBtn) cmdOpenBtn.addEventListener("click", openCmd);
  if (cmdModal) {
    cmdModal.addEventListener("click", (e) => {
      if (e.target === cmdModal) closeCmd();
    });
  }

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdModal?.classList.contains("open")) closeCmd();
      else openCmd();
    } else if (e.key === "Escape") {
      closeCmd();
    }
  });

  if (cmdInput) {
    cmdInput.addEventListener("input", () => {
      const q = cmdInput.value.trim().toLowerCase();
      cmdItems.forEach((item) => {
        const match = item.textContent.toLowerCase().includes(q);
        item.style.display = match ? "flex" : "none";
      });
    });
  }

  cmdItems.forEach((item) => {
    item.addEventListener("click", () => {
      const action = item.getAttribute("data-action");
      const target = item.getAttribute("data-target");
      closeCmd();
      if (action === "scroll" && target) {
        document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
        setActiveSection(target.slice(1));
      } else if (action === "copy" && target) {
        navigator.clipboard?.writeText(target).then(() => showToast(`Copied ${target}`));
      } else if (action === "download") {
        document.getElementById("nav-resume-link")?.click();
      } else if (action === "url" && target) {
        window.open(target, "_blank", "noopener,noreferrer");
      }
    });
  });
})();
