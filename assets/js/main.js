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
  window.matchMedia("(min-width: 1280px)").addEventListener("change", (m) => { if (m.matches) basculer(false); });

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
  // YouTube (format paysage) ou TikTok (format vertical), dans la même fenêtre
  // (délégation : marche aussi pour les vidéos trouvées par la recherche)
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-video], [data-tiktok]");
    if (!b) return;
    const boite = b.closest("dialog");
    if (boite && boite !== lecteur) boite.close();
    const iframe = document.createElement("iframe");
    const tiktok = b.dataset.tiktok;
    iframe.src = tiktok
      ? `https://www.tiktok.com/player/v1/${tiktok}?autoplay=1&description=1&music_info=1&rel=0`
      : `https://www.youtube-nocookie.com/embed/${b.dataset.video}?autoplay=1&rel=0`;
    iframe.title = b.dataset.titre || "Vidéo Éveil Visuel";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.allowFullscreen = true;
    lecteur.classList.toggle("vertical", Boolean(tiktok));
    cadre.replaceChildren(iframe);
    lecteur.showModal();
  });
  lecteur.addEventListener("close", () => { cadre.replaceChildren(); lecteur.classList.remove("vertical"); });
  lecteur.querySelector(".fermer").addEventListener("click", () => lecteur.close());
  lecteur.addEventListener("click", (e) => { if (e.target === lecteur) lecteur.close(); });

  // Journal de tournage : les photos en grand (flèches, glisser du doigt, clavier ← → et Échap).
  // Sans JavaScript, chaque vignette ouvre simplement la photo.
  const galerie = document.querySelector("[data-galerie]");
  if (galerie) {
    const liens = [...galerie.querySelectorAll("a[data-photo]")];
    const fleche = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    const vis = document.createElement("dialog");
    vis.className = "visionneuse";
    vis.setAttribute("aria-label", "Photos du tournage");
    vis.innerHTML = `<figure><img alt=""><figcaption></figcaption></figure>
      <p class="vis-compte" aria-live="polite"></p>
      <button class="fermer" type="button" aria-label="Fermer">×</button>
      <button class="vis-fleche vis-prec" type="button" aria-label="Photo précédente">${fleche("M15 5l-7 7 7 7")}</button>
      <button class="vis-fleche vis-suiv" type="button" aria-label="Photo suivante">${fleche("M9 5l7 7-7 7")}</button>`;
    document.body.append(vis);
    const photo = vis.querySelector("img");
    const legende = vis.querySelector("figcaption");
    const compte = vis.querySelector(".vis-compte");
    let i = 0;
    const montrer = (k, sens = 0) => {
      i = (k + liens.length) % liens.length;
      const a = liens[i];
      photo.classList.remove("prete");
      photo.style.setProperty("--sens", sens);
      photo.onload = () => photo.classList.add("prete");
      photo.src = a.href;
      photo.alt = a.querySelector("img").alt;
      legende.textContent = a.dataset.legende || "";
      legende.hidden = !a.dataset.legende;
      compte.textContent = `${i + 1} / ${liens.length}`;
      if (photo.complete && photo.naturalWidth) photo.classList.add("prete");
      [i + 1, i - 1].forEach((j) => { new Image().src = liens[(j + liens.length) % liens.length].href; });   // les voisines, prêtes
    };
    galerie.addEventListener("click", (ev) => {
      const a = ev.target.closest("a[data-photo]");
      if (!a || ev.ctrlKey || ev.metaKey) return;
      ev.preventDefault();
      montrer(liens.indexOf(a));
      vis.showModal();
      racine.classList.add("visionneuse-ouverte");
    });
    vis.addEventListener("close", () => racine.classList.remove("visionneuse-ouverte"));
    vis.querySelector(".vis-prec").addEventListener("click", () => montrer(i - 1, -1));
    vis.querySelector(".vis-suiv").addEventListener("click", () => montrer(i + 1, 1));
    vis.querySelector(".fermer").addEventListener("click", () => vis.close());
    vis.addEventListener("click", (ev) => { if (ev.target === vis || ev.target.tagName === "FIGURE") vis.close(); });
    vis.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowLeft") montrer(i - 1, -1);
      else if (ev.key === "ArrowRight") montrer(i + 1, 1);
    });
    let depart = null;
    vis.addEventListener("touchstart", (ev) => { depart = ev.touches.length === 1 ? [ev.touches[0].clientX, ev.touches[0].clientY] : null; }, { passive: true });
    vis.addEventListener("touchend", (ev) => {
      if (!depart) return;
      const dx = ev.changedTouches[0].clientX - depart[0];
      const dy = ev.changedTouches[0].clientY - depart[1];
      depart = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) montrer(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) vis.close();   // glisser vers le bas : fermer
    });
  }

  // Recherche dans le site : l'index (recherche.json) n'est chargé qu'à la première ouverture.
  // Sans accents ni majuscules ; tous les mots tapés doivent être trouvés.
  const boiteR = document.getElementById("recherche");
  if (boiteR) {
    const champ = boiteR.querySelector("input");
    const liste = boiteR.querySelector(".resultats");
    const vide = boiteR.querySelector(".resultats-vide");
    const sugg = boiteR.querySelector(".recherche-suggestions");
    const norm = (t) => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const esc = (t) => (t || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    let index = null, attente = null;
    const charger = () => index ? Promise.resolve(index) : (attente = attente || fetch("recherche.json").then((r) => r.json()).then((d) => {
      index = d.map((x) => ({ ...x, nt: norm(x.t), nd: norm(x.d), nx: norm(x.x), nk: norm(x.k) }));
      return index;
    }));
    const surligner = (texte, mots) => {
      const n = texte.normalize("NFC"), nn = norm(n);
      const zones = [];
      mots.forEach((m) => { let i = nn.indexOf(m); while (i >= 0) { zones.push([i, i + m.length]); i = nn.indexOf(m, i + m.length); } });
      zones.sort((a, b) => a[0] - b[0]);
      let out = "", pos = 0;
      zones.forEach(([a, b]) => { if (a < pos) return; out += esc(n.slice(pos, a)) + "<mark>" + esc(n.slice(a, b)) + "</mark>"; pos = b; });
      return out + esc(n.slice(pos));
    };
    const extrait = (x, mots) => {
      const source = (x.d && mots.some((m) => x.nd.includes(m))) || !x.x ? (x.d || "") : x.x;
      if (!source) return "";
      const n = source.normalize("NFC"), nn = norm(n);
      const i = Math.max(0, ...mots.map((m) => nn.indexOf(m)).filter((k) => k >= 0).slice(0, 1));
      const a = Math.max(0, i - 50), b = Math.min(n.length, i + 110);
      return (a > 0 ? "… " : "") + surligner(n.slice(a, b), mots) + (b < n.length ? " …" : "");
    };
    const afficher = () => {
      const mots = norm(champ.value).split(/[^a-z0-9]+/).filter((m) => m.length > 1);
      sugg.hidden = mots.length > 0;
      if (!mots.length) { liste.replaceChildren(); vide.hidden = true; return; }
      const trouves = index.map((x) => {
        const tout = `${x.nt} ${x.nk} ${x.nd} ${x.nx}`;
        if (!mots.every((m) => tout.includes(m))) return null;
        let score = 0;
        mots.forEach((m) => { if (x.nt.includes(m)) score += 6; if (x.nt.startsWith(m)) score += 3; if (x.nd.includes(m)) score += 2; if (x.nk.includes(m)) score += 2; if (x.nx.includes(m)) score += 1; });
        if (x.k === "Page") score += 1;
        return { x, score };
      }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 24);
      vide.hidden = trouves.length > 0;
      vide.textContent = `Aucun résultat pour « ${champ.value.trim()} ». Essayez un autre mot.`;
      liste.innerHTML = trouves.map(({ x }) => {
        const contenu = `<span class="r-type">${esc(x.k)}</span><span class="r-titre">${surligner(x.t, mots)}</span>`
          + (x.v ? "" : `<span class="r-extrait">${extrait(x, mots)}</span>`);
        return x.v
          ? `<li><button type="button" data-video="${esc(x.v)}" data-titre="${esc(x.t)}">${contenu}</button></li>`
          : `<li><a href="${esc(x.u)}">${contenu}</a></li>`;
      }).join("");
    };
    const ouvrir = () => { boiteR.showModal(); champ.focus(); charger().then(afficher).catch(() => {}); };
    document.querySelectorAll("[data-ouvrir-recherche]").forEach((b) => b.addEventListener("click", () => { if (racine.classList.contains("menu-ouvert")) basculer(false); ouvrir(); }));
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && !boiteR.open && !/^(input|textarea|select)$/i.test(document.activeElement.tagName)) { e.preventDefault(); ouvrir(); }
    });
    champ.addEventListener("input", () => charger().then(afficher).catch(() => {}));
    sugg.querySelectorAll("[data-terme]").forEach((b) => b.addEventListener("click", () => { champ.value = b.dataset.terme; champ.focus(); charger().then(afficher); }));
    liste.addEventListener("click", (e) => { if (e.target.closest("a")) boiteR.close(); });
    boiteR.querySelector(".fermer-recherche").addEventListener("click", () => boiteR.close());
    boiteR.addEventListener("click", (e) => { if (e.target === boiteR) boiteR.close(); });
  }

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

  // Formulaires (inscription, don, projet) : les réponses sont mises en forme puis envoyées
  // par WhatsApp ou par e-mail. Rien n'est enregistré sur le site.
  const montantFr = (n) => Number(n).toLocaleString("fr-FR").replace(/ | | /g, " ");
  const redacteurs = {
    inscription: (val, liste) => {
      const l = [`Bonjour Éveil Visuel ! Je suis intéressé(e) et je souhaite ${val("souhait")}. Voici mon formulaire :`, "",
        "*Formulaire d’inscription*", `• Nom et prénom : ${val("nom")}`, `• Âge : ${val("age")} ans`,
        `• Ville et quartier : ${val("ville")}`, `• Numéro WhatsApp : ${val("telephone")}`];
      if (val("occupation")) l.push(`• Occupation : ${val("occupation")}`);
      if (val("experience")) l.push(`• Expérience devant la caméra : ${val("experience")}`);
      if (liste("interets")) l.push(`• Ce qui m’intéresse : ${liste("interets")}`);
      if (liste("dispos")) l.push(`• Disponibilités : ${liste("dispos")}`);
      if (val("pourquoi")) l.push("", "*Pourquoi je veux vous rejoindre :*", val("pourquoi"));
      return l;
    },
    don: (val) => {
      const l = ["Bonjour Éveil Visuel ! Je souhaite faire un don à l’association. Voici mes informations :", "",
        "*Proposition de don*", `• Nom et prénom : ${val("nom")}`, `• Téléphone ou WhatsApp : ${val("telephone")}`,
        `• Je souhaite donner : ${val("type").toLowerCase() === "argent" ? "de l’argent" : val("type").toLowerCase() === "matériel" ? "du matériel" : "autre chose"}`];
      if (val("type") === "Argent" && val("montant")) l.push(`• Montant envisagé : ${montantFr(val("montant"))} FCFA`);
      if (val("type") !== "Argent" && val("description")) l.push(`• Description : ${val("description")}`);
      if (val("message")) l.push("", "*Mon message :*", val("message"));
      l.push("", "Pouvez-vous m’indiquer la procédure pour finaliser mon don ? Merci !");
      return l;
    },
    podcast: (val, liste) => {
      const l = ["Bonjour Éveil Visuel ! Je souhaite passer dans le podcast « Derrière le regard ». Voici ma demande :", "",
        "*Demande de passage au podcast*", `• Nom et prénom : ${val("nom")}`, `• Métier ou activité : ${val("metier")}`,
        `• Téléphone ou WhatsApp : ${val("telephone")}`];
      if (val("email")) l.push(`• E-mail : ${val("email")}`);
      if (val("ville")) l.push(`• Ville : ${val("ville")}`);
      if (val("membre")) l.push(`• Membre d’Éveil Visuel : ${val("membre")}`);
      if (liste("dispos")) l.push(`• Disponibilités : ${liste("dispos")}`);
      if (val("date")) l.push(`• Date souhaitée : ${new Date(val("date") + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`);
      l.push("", "*Mon parcours en quelques mots :*", val("parcours"));
      if (val("theme")) l.push("", `*Un thème dont j’aimerais parler :* ${val("theme")}`);
      if (val("message")) l.push("", "*Le message que j’aimerais transmettre :*", val("message"));
      return l;
    },
    idee: (val) => {
      const l = [`Bonjour Éveil Visuel ! J’ai une idée à vous proposer : ${val("type").toLowerCase()}.`, "", "*Mon idée :*", val("idee")];
      if (val("public")) l.push("", `• Public visé : ${val("public")}`);
      if (val("nom")) l.push(`• Nom : ${val("nom")}`);
      if (val("telephone")) l.push(`• Contact : ${val("telephone")}`);
      return l;
    },
    projet: (val, liste) => {
      const l = ["Bonjour Éveil Visuel ! Je souhaite travailler avec vous sur un projet. Voici les détails :", "",
        "*Proposition de projet*", `• Nom et prénom : ${val("nom")}`];
      if (val("structure")) l.push(`• Structure : ${val("structure")}`);
      l.push(`• Profil : ${val("profil")}`, `• Téléphone ou WhatsApp : ${val("telephone")}`);
      if (val("email")) l.push(`• E-mail : ${val("email")}`);
      l.push(`• Type de projet : ${liste("types")}`);
      if (val("theme")) l.push(`• Thème : ${val("theme")}`);
      if (val("delai")) l.push(`• Délai souhaité : ${val("delai")}`);
      l.push("", "*Le projet :*", val("description"));
      return l;
    },
  };
  // Dons : chaque don lancé depuis le site prévient l'association, par e-mail (FormSubmit) et dans
  // l'espace bureau (Firestore). Don anonyme : seulement le montant, le moyen et l'heure.
  // Le site ne voit pas le paiement lui-même : l'avis dit qu'un don a été lancé, le SMS le confirme.
  const zoneDon = document.querySelector("[data-notif]");
  const reglagesDon = zoneDon ? JSON.parse(zoneDon.dataset.notif) : null;
  const MOYENS = { orange: "Orange Money", wave: "Wave", whatsapp: "WhatsApp", email: "e-mail" };
  const NATURES = { Argent: "De l’argent", Matériel: "Du matériel", Autre: "Autre chose" };
  const entier = (v) => { const n = Math.round(Number(v)); return n >= 1 && n <= 100000000 ? n : null; };
  const idAleatoire = () => Array.from(crypto.getRandomValues(new Uint8Array(20)),
    (o) => "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"[o % 62]).join("");
  function notifierDon(don) {
    if (!reglagesDon) return null;
    if (don.type === "anonyme") {
      // le même don n'est signalé qu'une fois (on peut copier le code puis le composer)
      const cle = `ev-don-${don.moyen}-${don.montant || 0}`;
      try {
        const avant = Number(sessionStorage.getItem(cle));
        if (avant && Date.now() - avant < 30 * 60e3) return null;
        sessionStorage.setItem(cle, String(Date.now()));
      } catch { /* navigation privée : au pire, un avis en double */ }
    }
    const somme = don.montant ? `${montantFr(don.montant)} FCFA` : "non indiqué";
    const heure = new Date().toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Ouagadougou" });
    const champs = don.type === "anonyme" ? {
      _subject: `Don anonyme confirmé : ${somme} par ${MOYENS[don.moyen]}`,
      "Type de don": "Anonyme",
      Moyen: `${MOYENS[don.moyen]} au ${reglagesDon.numero}`,
      Montant: somme,
      ...(don.reference ? { "Référence de la transaction": don.reference } : {}),
      Date: heure,
      "À vérifier": `La personne confirme sur le site avoir envoyé son don. Vérifiez que le SMS ${MOYENS[don.moyen]} de ${somme}${don.reference ? ` (référence ${don.reference})` : ""} est bien arrivé sur le ${reglagesDon.numero}.`,
    } : {
      _subject: `Don avec nom : ${don.nom}${don.montant ? ` (${somme})` : ""}`,
      "Type de don": "Avec nom",
      Nom: don.nom,
      Téléphone: don.telephone,
      "Don proposé": NATURES[don.nature] || don.nature,
      ...(don.nature === "Argent" ? { "Montant envisagé": somme } : {}),
      ...(don.description ? { Description: don.description } : {}),
      ...(don.message ? { Message: don.message } : {}),
      "Envoyé par": don.moyen === "email" ? "E-mail" : "WhatsApp",
      Date: heure,
      "À faire": "Répondre à cette personne avec la procédure pour finaliser son don.",
    };
    champs._template = "table";
    champs._captcha = "false";
    // formulaire simple (pas de pré-vérification CORS) : l'avis part même si la page s'en va
    const envois = [fetch(reglagesDon.email, { method: "POST", keepalive: true, headers: { Accept: "application/json" }, body: new URLSearchParams(champs) })];
    if (reglagesDon.firestore) {
      const fields = {};
      ["type", "moyen", "montant", "reference", "nom", "telephone", "nature", "description", "message"].forEach((k) => {
        const v = don[k];
        if (v === undefined || v === null || v === "") return;
        fields[k] = Number.isInteger(v) ? { integerValue: String(v) } : { stringValue: String(v) };
      });
      envois.push(fetch(reglagesDon.firestore, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ writes: [{
          update: { name: `${reglagesDon.base}/dons/${idAleatoire()}`, fields },
          currentDocument: { exists: false },
          updateTransforms: [{ fieldPath: "cree", setToServerValue: "REQUEST_TIME" }],
        }] }),
      }));
    }
    return Promise.allSettled(envois);
  }

  // ---------------- Registre des demandes (script Google de l'association : Google Sheets + Drive)
  const registre = document.body.dataset.registre || "";
  // Libellé d'une question : son <label> ou la légende de son groupe, sans l'étoile ni les précisions
  const libelle = (el) => {
    const l = (el.id && el.form.querySelector(`label[for="${el.id}"]`)) || el.closest("fieldset")?.querySelector("legend");
    if (!l) return el.name;
    const copie = l.cloneNode(true);
    copie.querySelectorAll("small, .requis").forEach((x) => x.remove());
    return copie.textContent.replace(/\s+/g, " ").trim();
  };
  function champsDemande(formulaire, d) {
    const vus = new Set(), champs = [];
    [...formulaire.elements].forEach((el) => {
      if (!el.name || vus.has(el.name) || el.disabled || ["canal", "media", "site_web"].includes(el.name)) return;
      vus.add(el.name);
      if (el.name === "accord_photo") return champs.push(["Accord pour la photo", d.get(el.name) ? "Oui" : ""]);
      if (el.name === "accord_parent") return champs.push(["Accord d’un parent", d.get(el.name) ? "Oui" : ""]);
      champs.push([libelle(el), d.getAll(el.name).filter((v) => typeof v === "string").join(", ").trim()]);
    });
    return champs.filter((c) => c[1]);
  }
  const lireBase64 = (blob) => new Promise((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1]);
    r.onerror = () => ko(r.error);
    r.readAsDataURL(blob);
  });
  // Photo allégée sur le téléphone avant l'envoi (1600 px, JPEG) : rapide même avec une petite connexion
  async function preparerPhoto(f) {
    try {
      const url = URL.createObjectURL(f), img = new Image();
      img.src = url; await img.decode();
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.85));
      return blob ? { blob, type: "image/jpeg" } : { blob: f, type: f.type };
    } catch { return { blob: f, type: f.type || "image/jpeg" }; }
  }
  async function enregistrerDemande(formulaire, d, fichier, piege) {
    const demande = { type: formulaire.dataset.type, champs: champsDemande(formulaire, d), piege: piege || "" };
    if (fichier) {
      const prep = await preparerPhoto(fichier);
      demande.fichier = { type: prep.type, donnees: await lireBase64(prep.blob) };
    }
    const reponse = await fetch(registre, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(demande) });
    const r = await reponse.json();
    if (!r.ok) throw new Error(r.erreur || "registre");
    return r;
  }
  // Aperçu de la photo choisie (les vidéos sont refusées)
  function controlerMedia(input) {
    const zone = input.form.querySelector(".apercu-media"), f = input.files[0];
    const texte = input.closest(".depot").querySelector(".depot-texte");
    input.setCustomValidity("");
    zone.replaceChildren(); zone.hidden = !f;
    texte.textContent = f ? "Changer de photo" : "Ajouter ma photo";
    if (!f) return;
    if (f.type.startsWith("image/") || !f.type) {
      const img = document.createElement("img"); img.src = URL.createObjectURL(f); img.alt = "Votre photo"; zone.append(img);
    } else {
      input.setCustomValidity("Choisissez une photo (pas de vidéo).");
    }
    afficherErreurMedia(zone, input);
  }
  function afficherErreurMedia(zone, input) {
    zone.querySelector(".erreur-media")?.remove();
    if (input.validationMessage && !input.validity.valueMissing) {
      const p = document.createElement("p"); p.className = "erreur-media"; p.textContent = input.validationMessage; zone.append(p);
    }
  }
  // Pendant l'envoi : boutons bloqués et barre d'attente
  function afficherEnvoi(formulaire, fichier) {
    const boutons = [...formulaire.querySelectorAll('button[type="submit"]')];
    boutons.forEach((b) => { b.disabled = true; });
    const bloc = document.createElement("div");
    bloc.className = "envoi-attente";
    bloc.innerHTML = `<div class="envoi-barre"><i></i></div><p>${fichier ? "Envoi de votre photo…" : "Enregistrement de votre demande…"}</p>`;
    const envoi = formulaire.querySelector(".envoi") || formulaire;
    envoi.append(bloc);
    const debut = Date.now();
    const minuteur = setInterval(() => {
      const s = Math.round((Date.now() - debut) / 1000);
      if (s >= 5) bloc.querySelector("p").textContent = `Envoi en cours… ${s} s. Gardez cette page ouverte.`;
    }, 1000);
    return { fin: () => { clearInterval(minuteur); bloc.remove(); boutons.forEach((b) => { b.disabled = false; }); } };
  }

  // numéro affiché : 22655401095 → +226 55 40 10 95
  const joliTel = (n) => (n.startsWith("226") && n.length === 11 ? `+226 ${n.slice(3).replace(/(\d{2})(?=\d)/g, "$1 ")}` : `+${n}`);

  // numéro WhatsApp international ; Google Sheets a pu enlever le 0 du début (07551314 → 7551314)
  const estTel = (k) => /whatsapp|t[ée]l[ée]phone/i.test(k);
  const numeroWa = (t) => {
    let n = String(t || "").replace(/\D/g, "");
    if (n.startsWith("00")) n = n.slice(2);
    if (n.length === 7) n = `0${n}`;
    if (n.length === 8) n = `226${n}`;
    return n.length >= 10 ? n : "";
  };

  // Message court que le candidat envoie au deuxième numéro (nom, âge) : le lien WhatsApp reste court
  const ficheCourte = (champs, nom) => {
    const age = String((champs.find(([c]) => /^[âa]ge/i.test(c)) || [])[1] || "").trim();
    const ans = age ? (/ans?\b/i.test(age) ? `, ${age}` : `, ${age} ans`) : "";
    return `Bonjour, je suis ${nom || "candidat ou candidate"}${ans}, je souhaite rejoindre votre association et on m’a dit de vous contacter pour la suite.`;
  };
  // encodage pour un lien wa.me : parenthèses, apostrophes et points d'exclamation compris (sinon WhatsApp peut couper le lien)
  const encoderWa = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

  // Lien court du candidat validé (eveilvisuel.com/suite?f=EV-0042&k=…) : un seul bouton ouvre WhatsApp vers le deuxième numéro,
  // avec la fiche du candidat déjà écrite en texte. La photo, il l'envoie lui-même ensuite (le message de validation le lui demande).
  const zoneSuite = document.getElementById("suite");
  if (zoneSuite) {
    const q = new URLSearchParams(location.search), f = q.get("f") || "", k = q.get("k") || "";
    const num = zoneSuite.dataset.numero, texte = zoneSuite.querySelector(".suite-texte"), bouton = document.getElementById("suite-fiche");
    const lien = (lignes) => `https://wa.me/${num}?text=${encodeURIComponent(lignes.join("\n"))}`;
    const bonjour = (nom) => `Bonjour ! Je suis ${nom || "candidat ou candidate"} (dossier ${f}). Éveil Visuel a validé ma candidature `
      + "et m’a demandé de vous écrire pour être guidé(e) dans les prochaines étapes.";
    if (!/^EV-\d{4,}$/.test(f) || !/^[0-9a-f]{16}$/.test(k)) {
      texte.textContent = "Ce lien est incomplet. Touchez-le en entier depuis le message d’Éveil Visuel, ou écrivez-nous directement avec le bouton.";
    } else {
      texte.textContent = `Dossier ${f}. Touchez le bouton : WhatsApp s’ouvre avec votre fiche déjà écrite. Envoyez-la, puis envoyez aussi la même photo que celle de votre demande sur le site.`;
      bouton.href = lien([bonjour(""), "", "Je vous envoie ma photo juste après."]);
      if (registre) {
        // le bouton attend la fiche (au plus 5 secondes) pour ne pas partir sans les informations
        bouton.classList.add("en-attente");
        const pret = () => bouton.classList.remove("en-attente");
        setTimeout(pret, 5000);
        fetch(`${registre}?api=fiche&photo=0&f=${encodeURIComponent(f)}&k=${encodeURIComponent(k)}`, { credentials: "omit" })
          .then((r) => r.json()).then((x) => {
            if (!x.ok) return;
            const lignes = x.champs.filter(([c]) => !/^accord pour la photo/i.test(c))
              .map(([c, v]) => `*${c.replace(/\s*[?:]\s*$/, "")}* : ${estTel(c) && /^\d{7}$/.test(v) ? `0${v}` : v}`);
            bouton.href = lien([bonjour(x.nom), "", "*Ma fiche*", ...lignes, "", "Je vous envoie ma photo juste après."]);
          })
          .catch(() => {})
          .finally(pret);
      }
    }
  }

  // Fiche d'une demande (eveilvisuel.com/fiche?f=EV-0042&k=…) : informations et photo demandées au registre ;
  // l'équipe valide ou refuse avec son code, puis envoie le message prêt au candidat.
  const zoneFiche = document.getElementById("fiche");
  if (zoneFiche && registre) {
    const q = new URLSearchParams(location.search), dossierF = q.get("f") || "", cleF = q.get("k") || "";
    const el = (tag, classe, texte) => { const x = document.createElement(tag); if (classe) x.className = classe; if (texte != null) x.textContent = texte; return x; };
    const introuvable = () => zoneFiche.replaceChildren(el("span", "kicker", "Éveil Visuel"), el("h1", "fiche-nom", "Fiche introuvable"),
      el("p", "fiche-texte", "Ce lien n’est pas valide ou la demande a été supprimée."));
    if (!/^EV-\d{4,}$/.test(dossierF) || !/^[0-9a-f]{16}$/.test(cleF)) introuvable();
    else fetch(`${registre}?api=fiche&f=${encodeURIComponent(dossierF)}&k=${encodeURIComponent(cleF)}`, { credentials: "omit" })
      .then((r) => r.json()).then((x) => {
        if (!x.ok) return introuvable();
        const statut = el("span", `fiche-statut s-${x.statut === "Validé" ? "ok" : x.statut === "Refusé" ? "non" : "attente"}`, x.statut);
        const tete = el("div", "fiche-tete");
        tete.append(el("span", "kicker", `Éveil Visuel · ${x.categorie}`), el("h1", "fiche-nom", x.nom || `Dossier ${x.dossier}`),
          el("p", "fiche-texte", `Dossier ${x.dossier}${x.recue ? ` · reçu le ${x.recue}` : ""}`), statut);
        const morceaux = [tete];
        if (x.photo) { const f = el("figure", "fiche-photo"); const img = el("img"); img.src = x.photo; img.alt = `Photo de ${x.nom || "la personne"}`; f.append(img); morceaux.push(f); }
        const dl = el("dl", "fiche-champs");
        x.champs.forEach(([k, v]) => {
          const d = el("div", "fiche-champ");
          d.append(el("dt", "", k), el("dd", "", estTel(k) && /^\d{7}$/.test(v) ? `0${v}` : v));
          dl.append(d);
        });
        morceaux.push(dl);
        // réservé à l'équipe
        const equipe = el("section", "fiche-equipe");
        const code = el("input"); code.type = "password"; code.inputMode = "numeric"; code.autocomplete = "off"; code.placeholder = "Code de l’équipe";
        code.setAttribute("aria-label", "Code de l’équipe");
        const boutons = el("div", "boutons");
        const valider = el("button", "btn btn-primaire", "Valider"), refuser = el("button", "btn btn-verre", "Refuser");
        valider.type = refuser.type = "button";
        boutons.append(valider, refuser);
        const retour = el("p", "fiche-retour");
        const envoyer = el("a", "btn btn-whatsapp", "Envoyer le message au candidat sur WhatsApp");
        envoyer.target = "_blank"; envoyer.rel = "noopener"; envoyer.hidden = true;
        const suite = zoneFiche.dataset.suite || "";
        equipe.append(el("p", "fiche-texte", x.type === "inscription"
          ? "Réservé à l’équipe : tapez le code, puis touchez Valider ou Refuser. Un bouton vert prépare alors le message pour le candidat."
          : "Réservé à l’équipe : tapez le code pour valider ou refuser cette demande."));
        // statut déjà changé (sur la fiche ou dans le classeur) : on peut toujours envoyer ou renvoyer le message
        if (x.type === "inscription" && x.statut !== "À voir") {
          equipe.append(el("p", "fiche-texte fiche-deja", `Statut actuel : « ${x.statut} ». Pour envoyer ou renvoyer le message au candidat, tapez le code et touchez de nouveau ${x.statut === "Refusé" ? "Refuser" : "Valider"}.`));
        }
        equipe.append(code, boutons, retour, envoyer);
        morceaux.push(equipe);
        zoneFiche.replaceChildren(...morceaux);
        const decider = (s) => {
          retour.className = "fiche-retour"; retour.textContent = "Un instant…"; envoyer.hidden = true;
          [valider, refuser].forEach((b) => { b.disabled = true; });
          fetch(registre, { method: "POST", credentials: "omit", headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: "decider", dossier: dossierF, cle: cleF, code: code.value, statut: s }) })
            .then((r) => r.json()).then((r) => {
              if (!r.ok) throw new Error(r.erreur || "Erreur");
              statut.textContent = r.statut;
              statut.className = `fiche-statut s-${r.statut === "Validé" ? "ok" : "non"}`;
              // Candidature validée : le lien (en fin de message) ouvre directement WhatsApp vers le deuxième numéro,
              // avec la fiche du candidat déjà écrite dans son message
              let texteWa = r.texte || "";
              if (x.type === "inscription" && r.statut === "Validé" && suite) {
                texteWa = `Bonjour${x.nom ? ` ${x.nom}` : ""}, ici Éveil Visuel.\nBonne nouvelle : votre candidature (dossier ${dossierF}) est validée !\n\n`
                  + `Pour être guidé(e) dans les prochaines étapes, écrivez au ${joliTel(suite)} : touchez le lien ci-dessous, votre message est déjà écrit. `
                  + "Envoyez-lui aussi la même photo que celle de votre demande sur le site, elle est nécessaire pour continuer.\n\n"
                  + `https://wa.me/${suite}?text=${encoderWa(ficheCourte(x.champs, x.nom))}`;
              }
              // numéro du candidat : retrouvé sur la fiche (0 remis si Google Sheets l'a enlevé) ; sinon on choisit la conversation dans WhatsApp
              let lienWa = "", sansNumero = false;
              if (texteWa) {
                const tel = numeroWa((x.champs.find(([k]) => estTel(k)) || [])[1]) || ((r.wa || "").match(/wa\.me\/(\d+)/) || [])[1] || "";
                lienWa = `https://wa.me/${tel}?text=${encodeURIComponent(texteWa)}`;
                sansNumero = !tel;
              }
              retour.textContent = !lienWa ? `C’est noté : statut « ${r.statut} ».`
                : sansNumero ? "C’est noté. Le numéro du candidat n’a pas été reconnu : touchez le bouton vert, puis choisissez sa conversation dans WhatsApp."
                : "C’est noté. Touchez le bouton vert pour envoyer le message au candidat.";
              if (lienWa) {
                envoyer.href = lienWa; envoyer.hidden = false;
                envoyer.scrollIntoView({ block: "center", behavior: "smooth" });
              }
            })
            .catch((e) => { retour.className = "fiche-retour erreur"; retour.textContent = e.message || "La connexion n’a pas abouti. Réessayez."; })
            .finally(() => { [valider, refuser].forEach((b) => { b.disabled = false; }); });
        };
        valider.addEventListener("click", () => decider("Validé"));
        refuser.addEventListener("click", () => decider("Refusé"));
      })
      .catch(() => { zoneFiche.replaceChildren(el("h1", "fiche-nom", "Connexion impossible"), el("p", "fiche-texte", "Vérifiez votre connexion, puis rechargez la page.")); });
  }

  const tactile = window.matchMedia("(pointer: coarse)").matches;
  document.querySelectorAll("form.formulaire-wa").forEach((formulaire) => {
    const merci = formulaire.closest(".carte-formulaire").querySelector(".merci");
    const erreur = formulaire.querySelector(".erreur-formulaire");
    // Champs qui n'apparaissent que pour certains choix (ex. : montant si « Argent »)
    const conditionnels = [...formulaire.querySelectorAll("[data-si]")];
    const mineurs = [...formulaire.querySelectorAll(".si-mineur")];
    const activer = (c, visible) => { c.hidden = !visible; c.querySelectorAll("input, textarea, select").forEach((i) => { i.disabled = !visible; }); };
    const majConditions = () => {
      const d = new FormData(formulaire);
      conditionnels.forEach((c) => activer(c, c.dataset.si.split("|").includes(d.get(c.dataset.siChamp) || "")));
      const age = Number(d.get("age"));
      mineurs.forEach((c) => activer(c, registre && age > 0 && age < 18));
    };
    formulaire.addEventListener("input", (e) => { if (e.target.name === "age") majConditions(); });
    // Groupes de cases à cocher dont au moins une est obligatoire
    const groupes = [...formulaire.querySelectorAll("[data-groupe-requis]")];
    const majGroupes = () => groupes.forEach((g) => {
      const cases = g.querySelectorAll("input");
      cases[0].setCustomValidity([...cases].some((c) => c.checked) ? "" : "Choisissez au moins une option.");
    });
    formulaire.addEventListener("change", () => { majConditions(); majGroupes(); });
    // Le message d'erreur disparaît dès que tout est rempli
    formulaire.addEventListener("input", () => { if (!erreur.hidden && formulaire.checkValidity()) erreur.hidden = true; });
    formulaire.addEventListener("change", () => { if (!erreur.hidden && formulaire.checkValidity()) erreur.hidden = true; });
    majConditions(); majGroupes();
    const media = formulaire.querySelector('input[name="media"]');
    if (media) media.addEventListener("change", () => controlerMedia(media));

    formulaire.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      majGroupes();
      formulaire.classList.add("verifie");
      if (!formulaire.checkValidity()) {
        erreur.hidden = false;
        const premier = formulaire.querySelector(":invalid");
        if (premier) { premier.focus({ preventScroll: true }); premier.scrollIntoView({ block: "center", behavior: "smooth" }); }
        return;
      }
      erreur.hidden = true;
      const d = new FormData(formulaire);
      const val = (n) => (d.get(n) || "").toString().trim();
      const liste = (n) => d.getAll(n).join(", ");
      const corps = redacteurs[formulaire.dataset.type](val, liste);
      // Registre de l'association : la demande (et la photo) est enregistrée avant d'ouvrir WhatsApp
      let dossier = null, envoiRate = false;
      const fichier = media && !media.disabled && media.files[0];
      if (registre) {
        const suivi = afficherEnvoi(formulaire, fichier);
        try { dossier = await enregistrerDemande(formulaire, d, fichier, val("site_web")); }
        catch (e) { envoiRate = true; }
        suivi.fin();
      }
      if (dossier && dossier.dossier) corps.unshift(`*Dossier ${dossier.dossier}*`, "");
      if (dossier && dossier.fiche) corps.push("", `${fichier ? "Ma fiche (photo et informations)" : "Ma fiche"} : ${dossier.fiche}`);
      if (envoiRate && fichier) corps.push("", "Je vous envoie ma photo juste après ce message.");
      const message = [...corps, "", "Envoyé depuis le site d’Éveil Visuel."].join("\n");
      const wa = `https://wa.me/${formulaire.dataset.whatsapp}?text=${encodeURIComponent(message)}`;
      const mail = `mailto:${formulaire.dataset.email}?subject=${encodeURIComponent(formulaire.dataset.sujet)}&body=${encodeURIComponent(message.replace(/\*/g, ""))}`;
      const parMail = ev.submitter && ev.submitter.value === "email";

      // Après l'attente du registre, le téléphone ne compte plus l'envoi comme un toucher : l'iPhone afficherait la page web
      // de WhatsApp au lieu d'ouvrir l'appli. La personne touche donc elle-même le bouton qui ouvre WhatsApp (ou l'e-mail).
      const aToucher = !!registre;
      const geste = tactile ? "Touchez" : "Cliquez sur";
      merci.dataset.canal = parMail ? "email" : "whatsapp";
      merci.classList.toggle("a-toucher", aToucher);
      merci.querySelector(".merci-texte").textContent = (dossier && dossier.dossier ? `Votre demande est enregistrée sous le numéro ${dossier.dossier}. ` : "")
        + (aToucher
          ? (parMail
            ? `${geste} le bouton ci-dessous : votre messagerie s’ouvre avec votre message déjà écrit. Appuyez sur Envoyer, et joignez vos documents si vous en avez.`
            : `${geste} le bouton ci-dessous : WhatsApp s’ouvre avec votre message déjà écrit. Il ne reste qu’à appuyer sur Envoyer.`)
          : (parMail
            ? "Votre messagerie s’est ouverte avec votre message déjà écrit. Appuyez sur Envoyer, et joignez vos documents si vous en avez."
            : "WhatsApp s’est ouvert avec votre message déjà écrit. Appuyez sur Envoyer pour nous le faire parvenir."))
        + (envoiRate && fichier ? " Votre photo n’a pas pu partir : envoyez-la dans la conversation." : "");
      const principal = merci.querySelector('[data-lien="principal"]');
      const autre = merci.querySelector('[data-lien="autre"]');
      principal.href = parMail ? mail : wa;
      principal.textContent = aToucher ? (parMail ? "Ouvrir l’e-mail" : "Ouvrir WhatsApp") : (parMail ? "Rouvrir l’e-mail" : "Rouvrir WhatsApp");
      autre.href = parMail ? wa : mail;
      autre.textContent = parMail ? "Envoyer plutôt sur WhatsApp" : "Envoyer plutôt par e-mail";
      [principal, autre].forEach((a) => { if (a.href.startsWith("https:")) a.target = "_blank"; else a.removeAttribute("target"); });

      // Personne connectée à son espace : une copie de la demande est gardée (sauf idée envoyée sans nom)
      const anonyme = formulaire.dataset.type === "idee" && !val("nom");
      const copie = window.evCompte && racine.classList.contains("connecte") && !anonyme
        ? window.evCompte.enregistrer({ type: formulaire.dataset.type, canal: parMail ? "email" : "whatsapp", message }).catch(() => {})
        : null;
      merci.dataset.copie = copie ? "oui" : "non";
      // Don avec nom : l'association est prévenue tout de suite, même si le message n'est jamais envoyé
      const avis = formulaire.dataset.type === "don" ? notifierDon({
        type: "nominatif", moyen: parMail ? "email" : "whatsapp", nom: val("nom"), telephone: val("telephone"),
        nature: val("type"), montant: val("type") === "Argent" ? entier(val("montant")) : null,
        description: val("type") !== "Argent" ? val("description") : "", message: val("message"),
      }) : null;
      const attente = [copie, avis].filter(Boolean);

      formulaire.hidden = true;
      merci.hidden = false;
      merci.focus({ preventScroll: true });
      merci.scrollIntoView({ block: "center" });
      // E-mail : la messagerie s'ouvre. WhatsApp : l'application sur téléphone, WhatsApp Web sur ordinateur.
      // Si une copie ou un avis de don part, on lui laisse jusqu'à 3 secondes avant de quitter la page.
      if (aToucher) return;   // la personne touche « Ouvrir WhatsApp »
      if (parMail || tactile) {
        const partir = () => { window.location.href = parMail ? mail : wa; };
        const delai = (ms) => new Promise((r) => setTimeout(r, ms));
        if (attente.length) Promise.all([delai(250), Promise.race([Promise.all(attente), delai(3000)])]).then(partir);
        else setTimeout(partir, 250);
      } else if (!window.open(wa, "_blank")) window.location.href = wa;
    });
    merci.querySelector(".modifier").addEventListener("click", () => {
      merci.hidden = true;
      formulaire.hidden = false;
      formulaire.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  });
  // Inscription : le bouton cliqué (membre, acteur) coche déjà le bon choix
  const souhaits = document.querySelectorAll('#inscription [name="souhait"]');
  const pour = { membre: 0, acteur: 1, lesdeux: 2 }[new URLSearchParams(location.search).get("pour")];
  if (souhaits.length && pour !== undefined) souhaits[pour].checked = true;

  // Page Don : don anonyme ou avec son nom
  const onglets = [...document.querySelectorAll(".don-option")];
  onglets.forEach((o) => o.addEventListener("click", () => {
    onglets.forEach((x) => {
      x.setAttribute("aria-selected", String(x === o));
      document.getElementById(x.getAttribute("aria-controls")).hidden = x !== o;
    });
  }));
  // Orange Money : le code se complète avec le montant saisi
  const paiement = document.querySelector(".paiement[data-code]");
  if (paiement) {
    const saisie = paiement.querySelector("#montant-om");
    const sortieCode = paiement.querySelector(".code-ussd");
    const composer = paiement.querySelector("#composer");
    const code = (m) => paiement.dataset.code.replace("{numero}", paiement.dataset.numero).replace("{montant}", m);
    const maj = () => {
      const m = Math.round(Number(saisie.value) || 0);
      paiement.querySelectorAll(".montant-rapide").forEach((b) => b.classList.toggle("actif", Number(b.dataset.montant) === m));
      if (m > 0) {
        sortieCode.textContent = code(m);
        composer.href = `tel:${encodeURIComponent(code(m))}`;
        composer.classList.remove("inactif");
        composer.removeAttribute("aria-disabled");
      } else {
        sortieCode.innerHTML = code("<i>montant</i>");
        composer.href = "tel:";
        composer.classList.add("inactif");
        composer.setAttribute("aria-disabled", "true");
      }
    };
    saisie.addEventListener("input", maj);
    paiement.querySelectorAll(".montant-rapide").forEach((b) => b.addEventListener("click", () => { saisie.value = b.dataset.montant; maj(); }));
    composer.addEventListener("click", (ev) => {
      if (composer.classList.contains("inactif")) { ev.preventDefault(); saisie.focus(); return; }
      donLance("orange");
    });
    maj();
  }
  // Wave : les montants rapides remplissent le champ de la carte
  const paiementWave = document.querySelector('.paiement[data-moyen="wave"]');
  if (paiementWave) {
    const saisieWave = paiementWave.querySelector("input");
    const majWave = () => paiementWave.querySelectorAll(".montant-rapide")
      .forEach((b) => b.classList.toggle("actif", Number(b.dataset.montant) === Math.round(Number(saisieWave.value) || 0)));
    saisieWave.addEventListener("input", majWave);
    paiementWave.querySelectorAll(".montant-rapide").forEach((b) => b.addEventListener("click", () => { saisieWave.value = b.dataset.montant; majWave(); }));
  }
  // Don anonyme : composer ou copier n'envoie rien. La dernière étape apparaît, et seul
  // « J'ai envoyé mon don » prévient l'association (montant envoyé + référence du SMS si donnée).
  const confirmation = document.querySelector("[data-confirmer-don]");
  const statutDon = document.querySelector("[data-statut-don]");
  function donLance(moyen) {
    if (!confirmation) return;
    const carte = document.querySelector(`.paiement[data-moyen="${moyen}"]`);
    const montant = entier(carte?.querySelector('input[type="number"]')?.value);
    confirmation.dataset.moyen = moyen;
    confirmation.querySelector("[data-moyen-don]").textContent = moyen === "wave" ? "de Wave" : "d’Orange Money";
    confirmation.querySelector("#cd-montant").value = montant || "";
    confirmation.querySelector("#cd-ref").value = "";
    confirmation.querySelector("[data-erreur-confirmation]").hidden = true;
    statutDon.hidden = true;
    const premiere = confirmation.hidden;
    confirmation.hidden = false;
    // laisser le temps d'ouvrir le clavier d'appel avant de faire défiler
    if (premiere) setTimeout(() => confirmation.scrollIntoView({ block: "center", behavior: reduit ? "auto" : "smooth" }), 700);
  }
  if (confirmation) {
    const montantEnvoye = confirmation.querySelector("#cd-montant");
    const erreurConf = confirmation.querySelector("[data-erreur-confirmation]");
    confirmation.querySelector('[data-action="don-envoye"]').addEventListener("click", () => {
      const montant = entier(montantEnvoye.value);
      if (!montant) { erreurConf.hidden = false; montantEnvoye.focus(); return; }
      notifierDon({ type: "anonyme", moyen: confirmation.dataset.moyen || "orange", montant,
        reference: confirmation.querySelector("#cd-ref").value.trim().slice(0, 40) });
      confirmation.hidden = true;
      statutDon.hidden = false;
      statutDon.focus({ preventScroll: true });
      statutDon.scrollIntoView({ block: "center", behavior: reduit ? "auto" : "smooth" });
    });
    confirmation.querySelector('[data-action="don-pas-encore"]').addEventListener("click", () => { confirmation.hidden = true; });
    montantEnvoye.addEventListener("input", () => { erreurConf.hidden = true; });
  }
  // Boutons « Copier »
  document.querySelectorAll("[data-copier]").forEach((b) => b.addEventListener("click", async () => {
    let texte = b.dataset.copier;
    if (texte === "code") {
      const s = document.querySelector(".code-ussd");
      if (s.querySelector("i")) { document.getElementById("montant-om").focus(); return; }
      texte = s.textContent.trim();
    }
    const libelle = b.textContent;
    try { await navigator.clipboard.writeText(texte); b.textContent = "Copié ✓"; }
    catch { b.textContent = texte; }
    setTimeout(() => { b.textContent = libelle; }, 2200);
    const moyen = b.closest(".paiement")?.dataset.moyen;
    if (moyen) donLance(moyen);
  }));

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

  // Cartes à déplier : un lien vers l'une d'elles (ex. association.html#siege) l'ouvre directement
  const ouvrirAncre = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const carte = id && document.getElementById(id);
    if (!carte || carte.tagName !== "DETAILS") return;
    carte.open = true;
    carte.classList.add("visible");
    setTimeout(() => carte.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "center" }), 250);
  };
  ouvrirAncre();
  window.addEventListener("hashchange", ouvrirAncre);

  // L'équipe : les cartes « Félicitations » se retournent pour révéler la photo
  document.querySelectorAll(".felicitation").forEach((b) => b.addEventListener("click", () => {
    const ouverte = b.classList.toggle("revele");
    b.setAttribute("aria-pressed", ouverte ? "true" : "false");
  }));

  // Mesure d'audience anonyme : un compteur par jour dans Firestore (visites/AAAA-MM-JJ), sans cookie ni donnée
  // personnelle : pages vues, provenance générale (TikTok, Google…) et type d'appareil. Mêmes noms que les règles.
  const mesure = document.body.dataset.mesure;
  if (mesure && location.hostname === "eveilvisuel.com") {
    try {
      const { url, base } = JSON.parse(mesure);
      const jour = new Date().toISOString().slice(0, 10);
      let nouvelle = true;
      try { nouvelle = !sessionStorage.getItem("ev-visite"); sessionStorage.setItem("ev-visite", "1"); } catch (e) { /* navigation privée */ }
      const champs = ["vues", `p_${document.body.dataset.page}`];
      if (nouvelle) {
        const ref = (document.referrer || "").toLowerCase();
        const ua = navigator.userAgent;
        let source = "direct";
        if (/tiktok/.test(ref) || /musical_ly|bytedance|tiktok/i.test(ua)) source = "tiktok";
        else if (/facebook|fb\.|messenger/.test(ref) || /FBAN|FBAV|FB_IAB/.test(ua)) source = "facebook";
        else if (/instagram/.test(ref) || /Instagram/.test(ua)) source = "instagram";
        else if (/whatsapp|wa\.me/.test(ref) || /WhatsApp/i.test(ua)) source = "whatsapp";
        else if (/youtube|youtu\.be/.test(ref)) source = "youtube";
        else if (/google\./.test(ref)) source = "google";
        else if (/bing\.|duckduckgo|yahoo|ecosia|qwant/.test(ref)) source = "moteurs";
        else if (ref && !ref.includes(location.hostname)) source = "autre";
        const mobile = /Mobi|Android|iPhone|iPad/i.test(ua) || window.matchMedia("(max-width: 760px)").matches;
        champs.push("visites", `s_${source}`, mobile ? "d_mobile" : "d_ordinateur");
      }
      fetch(url, {
        method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ writes: [{ transform: { document: `${base}/visites/${jour}`,
          // un nom avec un tiret (p_jeu-harcelement) doit être entre accents graves dans un chemin de champ Firestore
          fieldTransforms: champs.map((c) => ({ fieldPath: /^[A-Za-z_][A-Za-z0-9_]*$/.test(c) ? c : `\`${c}\``, increment: { integerValue: "1" } })) } }] }),
      }).catch(() => {});
    } catch (e) { /* la mesure ne doit jamais gêner la page */ }
  }
})();
