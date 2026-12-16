// Éveil Visuel — interactions du site
(() => {
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const racine = document.documentElement;
  const entete = document.querySelector(".entete");
  const barre = document.querySelector(".progression");

  // Menu plein écran (téléphone)
  const burger = document.querySelector(".burger");
  const tiroir = document.getElementById("tiroir");
  const basculer = (ouvrir) => {
    racine.classList.toggle("menu-ouvert", ouvrir);
    burger.setAttribute("aria-expanded", String(ouvrir));
    burger.setAttribute("aria-label", ouvrir ? "Fermer le menu" : "Ouvrir le menu");
    tiroir.setAttribute("aria-hidden", String(!ouvrir));
  };
  burger.addEventListener("click", () => basculer(!racine.classList.contains("menu-ouvert")));
  tiroir.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => basculer(false)));
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") basculer(false); });
  window.matchMedia("(min-width: 1000px)").addEventListener("change", (m) => { if (m.matches) basculer(false); });

  // Vidéo d'accueil : version légère sur téléphone, rien si l'économiseur de données est actif
  const video = document.querySelector(".hero-video");
  if (video) {
    const economie = navigator.connection && navigator.connection.saveData;
    if (reduit || economie) {
      video.remove();
    } else {
      video.src = window.innerWidth < 900 ? video.dataset.petite : video.dataset.grande;
      video.play().catch(() => {});
      new IntersectionObserver(([e]) => (e.isIntersecting ? video.play().catch(() => {}) : video.pause())).observe(video);
    }
  }

  // Lecteur YouTube : rien n'est chargé avant le clic
  const lecteur = document.getElementById("lecteur");
  const cadre = lecteur.querySelector(".cadre");
  document.querySelectorAll("[data-video]").forEach((b) => b.addEventListener("click", () => {
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${b.dataset.video}?autoplay=1&rel=0`;
    iframe.title = b.dataset.titre || "Vidéo Éveil Visuel";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.allowFullscreen = true;
    cadre.replaceChildren(iframe);
    lecteur.showModal();
  }));
  lecteur.addEventListener("close", () => cadre.replaceChildren());
  lecteur.querySelector(".fermer").addEventListener("click", () => lecteur.close());
  lecteur.addEventListener("click", (e) => { if (e.target === lecteur) lecteur.close(); });

  // Boutons d'action : on propose WhatsApp ou e-mail, avec le message déjà rédigé
  const choix = document.getElementById("choix");
  if (choix) {
    const wa = choix.querySelector('[data-canal="whatsapp"]');
    const mail = choix.querySelector('[data-canal="email"]');
    document.querySelectorAll("[data-contact]").forEach((b) => b.addEventListener("click", (ev) => {
      ev.preventDefault();
      const message = b.dataset.message || "";
      wa.href = `https://wa.me/${choix.dataset.whatsapp}?text=${encodeURIComponent(message)}`;
      mail.href = `mailto:${choix.dataset.email}?subject=${encodeURIComponent(b.dataset.sujet || "Éveil Visuel")}&body=${encodeURIComponent(message)}`;
      choix.showModal();
    }));
    choix.querySelector(".fermer-choix").addEventListener("click", () => choix.close());
    choix.addEventListener("click", (e) => { if (e.target === choix) choix.close(); });
    [wa, mail].forEach((a) => a.addEventListener("click", () => setTimeout(() => choix.close(), 150)));
  }

  // Rails de films : flèches et glisser à la souris
  document.querySelectorAll(".rail-fleches").forEach((f) => {
    const rail = document.getElementById(f.dataset.rail);
    if (!rail) return;
    const pas = () => ((rail.querySelector(".film") || rail).getBoundingClientRect().width + 14) * 2;
    f.querySelector(".prec").addEventListener("click", () => rail.scrollBy({ left: -pas(), behavior: "smooth" }));
    f.querySelector(".suiv").addEventListener("click", () => rail.scrollBy({ left: pas(), behavior: "smooth" }));
  });
  document.querySelectorAll(".rail").forEach((rail) => {
    let depart = null, gauche = 0, bouge = false;
    rail.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      depart = e.clientX; gauche = rail.scrollLeft; bouge = false;
    });
    window.addEventListener("pointermove", (e) => {
      if (depart === null) return;
      const d = e.clientX - depart;
      if (Math.abs(d) > 6) { bouge = true; rail.classList.add("glisse"); }
      rail.scrollLeft = gauche - d;
    });
    window.addEventListener("pointerup", () => { depart = null; rail.classList.remove("glisse"); });
    rail.addEventListener("click", (e) => { if (bouge) { e.stopPropagation(); e.preventDefault(); bouge = false; } }, true);
  });

  // Compteurs animés
  const format = (n) => n.toLocaleString("fr-FR").replace(/ | | /g, " ");
  const compter = (el) => {
    const cible = Number(el.dataset.compte);
    if (reduit) { el.textContent = format(cible); return; }
    const debut = performance.now(), duree = 1800;
    const etape = (t) => {
      const p = Math.min(1, (t - debut) / duree);
      el.textContent = format(Math.round(cible * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(etape);
    };
    requestAnimationFrame(etape);
  };

  // Apparitions au défilement
  const obs = new IntersectionObserver((entrees) => entrees.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("visible");
    e.target.querySelectorAll("[data-compte]").forEach(compter);
    obs.unobserve(e.target);
  }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => obs.observe(el));

  // Lumière d'ambiance : la teinte suit la partie au centre de l'écran
  const obsAmbiance = new IntersectionObserver((entrees) => entrees.forEach((e) => {
    if (e.isIntersecting) racine.dataset.ambiance = e.target.dataset.ambiance;
  }), { rootMargin: "-50% 0px -50% 0px" });
  document.querySelectorAll("body [data-ambiance]").forEach((el) => obsAmbiance.observe(el));

  // Formats : halo qui suit le doigt ou la souris
  document.querySelectorAll(".format").forEach((c) => c.addEventListener("pointermove", (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--x", `${e.clientX - r.left}px`);
    c.style.setProperty("--y", `${e.clientY - r.top}px`);
  }));

  // Page Productions : la pastille du format affiché s'allume
  const puces = [...document.querySelectorAll(".puces a")];
  if (puces.length) {
    const ligne = document.querySelector(".puces-ligne");
    const obsP = new IntersectionObserver((entrees) => entrees.forEach((e) => {
      if (!e.isIntersecting) return;
      puces.forEach((a) => a.classList.toggle("actif", a.getAttribute("href") === `#${e.target.id}`));
      const actif = puces.find((a) => a.classList.contains("actif"));
      if (actif) ligne.scrollTo({ left: actif.offsetLeft - ligne.clientWidth / 2 + actif.clientWidth / 2, behavior: "smooth" });
    }), { rootMargin: "-40% 0px -55% 0px" });
    document.querySelectorAll(".format-section").forEach((s) => obsP.observe(s));
  }

  // Au défilement : en-tête, barre de progression, mots du manifeste, profondeur des images
  const mots = [...document.querySelectorAll(".mots")];
  const profondeur = reduit ? [] : [...document.querySelectorAll("[data-parallaxe]")];
  let attente = false;
  const image = () => {
    attente = false;
    const y = window.scrollY, h = window.innerHeight;
    entete.classList.toggle("defile", y > 30);
    const max = racine.scrollHeight - h;
    barre.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    mots.forEach((m) => {
      const r = m.getBoundingClientRect();
      const p = reduit ? 1 : Math.min(1, Math.max(0, (h * 0.88 - r.top) / (h * 0.5 + r.height * 0.4)));
      m.style.setProperty("--p", p.toFixed(3));
    });
    const facteur = window.innerWidth < 700 ? 0.5 : 1;
    profondeur.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -300 || r.top > h + 300) return;
      const d = (r.top + r.height / 2 - h / 2) * parseFloat(el.dataset.parallaxe) * facteur;
      el.style.transform = `translate3d(0, ${(-d).toFixed(1)}px, 0)`;
    });
  };
  window.addEventListener("scroll", () => { if (!attente) { attente = true; requestAnimationFrame(image); } }, { passive: true });
  window.addEventListener("resize", image);
  image();

  document.querySelectorAll(".annee").forEach((s) => { s.textContent = new Date().getFullYear(); });
})();
