// Éveil Visuel — interactions du site
(() => {
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // En-tête et barre de progression
  const entete = document.querySelector(".entete");
  const barre = document.querySelector(".progression");
  const auDefilement = () => {
    const y = window.scrollY;
    entete.classList.toggle("defile", y > 30);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    barre.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  };
  auDefilement();
  window.addEventListener("scroll", auDefilement, { passive: true });

  // Menu sur téléphone
  const burger = document.querySelector(".burger");
  const fermerMenu = () => { document.body.classList.remove("menu-ouvert"); burger.setAttribute("aria-expanded", "false"); };
  burger.addEventListener("click", () => {
    const ouvert = document.body.classList.toggle("menu-ouvert");
    burger.setAttribute("aria-expanded", String(ouvert));
  });
  document.querySelectorAll(".menu a").forEach((a) => a.addEventListener("click", fermerMenu));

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

  // Rail de films : flèches et glisser à la souris
  const rail = document.querySelector(".rail");
  if (rail) {
    const pas = () => rail.querySelector(".film").getBoundingClientRect().width + 22;
    document.querySelector(".fleche.prec").addEventListener("click", () => rail.scrollBy({ left: -pas() * 2, behavior: "smooth" }));
    document.querySelector(".fleche.suiv").addEventListener("click", () => rail.scrollBy({ left: pas() * 2, behavior: "smooth" }));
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
  }

  // Compteurs animés
  const format = (n) => n.toLocaleString("fr-FR").replace(/ | | /g, " ");
  const compter = (el) => {
    const cible = Number(el.dataset.compte);
    if (reduit) { el.firstChild.nodeValue = format(cible); return; }
    const debut = performance.now(), duree = 1800;
    const etape = (t) => {
      const p = Math.min(1, (t - debut) / duree);
      el.firstChild.nodeValue = format(Math.round(cible * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(etape);
    };
    requestAnimationFrame(etape);
  };

  // Apparitions au défilement
  const obs = new IntersectionObserver((entrees) => entrees.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("visible");
    e.target.querySelectorAll("[data-compte]").forEach(compter);
    if (e.target.matches("[data-compte]")) compter(e.target);
    obs.unobserve(e.target);
  }), { threshold: 0.15 });
  document.querySelectorAll(".reveal, .compteurs").forEach((el) => obs.observe(el));

  document.getElementById("annee").textContent = new Date().getFullYear();
})();
