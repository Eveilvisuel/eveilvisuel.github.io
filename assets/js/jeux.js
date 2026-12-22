// Éveil Visuel — jeux « Joue. Réfléchis. Agis. » (chargé seulement sur la rubrique et les pages des jeux)
// Trois moteurs : décision (harcèlement), vrai ou faux (santé mentale), observation (citoyenneté et environnement).
// Les textes viennent de la balise JSON #jeu-donnees (jeux_contenus.py) ; rien n'est envoyé : le record reste sur l'appareil.
(() => {
  "use strict";
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CLE_RECORDS = "ev-jeux";
  const FLECHE = '<svg class="fl" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const melanger = (liste) => {
    const a = liste.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const lireRecords = () => { try { return JSON.parse(localStorage.getItem(CLE_RECORDS)) || {}; } catch (e) { return {}; } };
  const garderRecord = (cle, score, max) => {
    const r = lireRecords();
    const nouveau = !r[cle] || score > r[cle].meilleur;
    if (nouveau) r[cle] = { meilleur: score, max };
    try { localStorage.setItem(CLE_RECORDS, JSON.stringify(r)); } catch (e) { /* navigation privée : pas de record */ }
    return nouveau;
  };
  const afficherRecords = () => document.querySelectorAll("[data-record]").forEach((el) => {
    const r = lireRecords()[el.dataset.record];
    if (r) { el.textContent = `Ton record : ${r.meilleur} / ${r.max}`; el.hidden = false; }
  });
  afficherRecords();

  const jeu = document.querySelector(".jeu[data-jeu]");
  if (!jeu) return;
  const D = JSON.parse(document.getElementById("jeu-donnees").textContent);
  const ecran = jeu.querySelector(".jeu-ecran");
  const barre = jeu.querySelector(".jeu-barre");
  // les textes passent par typo_fr (espaces insécables) : on retrouve le dessin avec des espaces simples
  const bh = (mot, classe = "") => `<span class="bh-mot ${classe}" aria-hidden="true">${D.bh[mot] || D.bh[mot.replace(/\u00a0/g, " ")] || esc(mot)}</span>`;
  const chiffres = (n, classe = "") => `<span class="bh-chiffres ${classe}" aria-hidden="true">${String(n).split("").map((c) => D.bh[c] || esc(c)).join("")}</span>`;

  // ---------------- son (synthétisé, rien à télécharger) et vibration
  let audio = null;
  let sonActif = (() => { try { return localStorage.getItem("ev-jeux-son") !== "0"; } catch (e) { return true; } })();
  const boutonSon = jeu.querySelector(".jeu-son");
  const majSon = () => {
    boutonSon.setAttribute("aria-pressed", String(sonActif));
    boutonSon.setAttribute("aria-label", sonActif ? "Couper le son" : "Activer le son");
    boutonSon.classList.toggle("coupe", !sonActif);
  };
  const NOTES = {
    bon: [[659, 0, .1], [988, .08, .2]], moyen: [[523, 0, .12], [587, .1, .16]],
    faux: [[233, 0, .2, "square", .045], [175, .12, .28, "square", .045]], clic: [[880, 0, .05, "sine", .08]],
    trouve: [[784, 0, .08], [1175, .06, .1], [1568, .12, .18]], rate: [[330, 0, .07, "triangle", .1], [247, .06, .12, "triangle", .1]],
    tic: [[1320, 0, .03, "square", .025]], fin: [[523, 0, .14], [659, .13, .14], [784, .26, .14], [1047, .39, .4]],
  };
  const son = (nom) => {
    if (!sonActif) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      const t0 = audio.currentTime + .01;
      for (const [freq, debut, duree, forme = "sine", vol = .11] of NOTES[nom]) {
        const o = audio.createOscillator();
        const g = audio.createGain();
        o.type = forme;
        o.frequency.value = freq;
        g.gain.setValueAtTime(0, t0 + debut);
        g.gain.linearRampToValueAtTime(vol, t0 + debut + .012);
        g.gain.exponentialRampToValueAtTime(.0001, t0 + debut + duree);
        o.connect(g).connect(audio.destination);
        o.start(t0 + debut);
        o.stop(t0 + debut + duree + .03);
      }
    } catch (e) { /* pas de son sur ce navigateur */ }
  };
  const vibrer = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* rien */ } };
  majSon();
  boutonSon.addEventListener("click", () => {
    sonActif = !sonActif;
    try { localStorage.setItem("ev-jeux-son", sonActif ? "1" : "0"); } catch (e) { /* rien */ }
    majSon();
    son("clic");
  });

  // ---------------- écrans, barre du haut, défilement
  const afficher = (html, apres) => {
    const ancien = ecran.firstElementChild;
    const nouveau = document.createElement("div");
    nouveau.className = "ecran-contenu";
    nouveau.innerHTML = html;
    const poser = () => {
      ecran.replaceChildren(nouveau);
      requestAnimationFrame(() => requestAnimationFrame(() => nouveau.classList.add("entre")));
      if (apres) apres(nouveau);
      const titre = nouveau.querySelector("[data-focus]");
      if (titre) titre.focus({ preventScroll: true });
    };
    if (ancien && !reduit) { ancien.classList.add("sortie"); setTimeout(poser, 200); } else poser();
  };
  const recentrer = () => {
    const r = jeu.getBoundingClientRect();
    const haut = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--entete")) || 62;
    if (r.top < haut - 4 || r.top > window.innerHeight * .3) jeu.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "start" });
  };
  const majBarre = (etape, part, score) => {
    barre.hidden = false;
    barre.querySelector(".jeu-etape").textContent = etape;
    barre.querySelector(".jeu-score").innerHTML = score;
    barre.querySelector(".jeu-progression i").style.transform = `scaleX(${Math.max(0, Math.min(1, part))})`;
  };
  const compter = (el, cible, duree = 900) => {   // chiffres qui défilent jusqu'au score
    if (reduit || cible === 0) { el.innerHTML = chiffres(cible); return; }
    const t0 = performance.now();
    const pas = (t) => {
      const k = Math.min(1, (t - t0) / duree);
      el.innerHTML = chiffres(Math.round(cible * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  };
  const partager = async (texte) => {
    const url = location.origin + location.pathname;
    if (navigator.share) {
      try { await navigator.share({ title: D.nom + " · Éveil Visuel", text: texte, url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(texte + " " + url)}`, "_blank", "noopener");
  };
  const lancer = (fn) => {
    const btn = jeu.querySelector("[data-commencer]");
    btn.disabled = false;
    btn.addEventListener("click", () => { son("clic"); fn(); recentrer(); });
  };
  const blocFin = (record, texteRecord) => (record ? `<p class="nouveau-record">${esc(texteRecord)}</p>` : "");
  const actionsFin = (el, rejouer, texte) => {
    el.querySelector(".rejouer").addEventListener("click", () => { son("clic"); rejouer(); recentrer(); });
    el.querySelector(".partager").addEventListener("click", () => partager(texte));
  };
  const boutonsFin = `<div class="boutons fin-actions"><button class="btn btn-primaire rejouer" type="button">Rejouer</button>
    <button class="btn btn-verre partager" type="button">Partager le jeu</button><a class="lien" href="jeux.html">Les autres jeux${FLECHE}</a></div>`;
  const listeRetenir = (titre, liste) => `<h3 class="fin-sous">${esc(titre)}</h3><ol class="a-retenir dans-jeu">${liste.map(([t, p]) => `<li><b>${esc(t)}</b><span>${esc(p)}</span></li>`).join("")}</ol>`;

  // =============================================================== 1. ET TOI, TU FERAIS QUOI ?
  const jeuDecision = () => {
    const S = D.situations;
    let i = 0;
    let score = 0;
    const niveauDe = (pts) => (pts === 3 ? "bon" : pts > 0 ? "moyen" : "mauvais");
    const VERDICT = { bon: "BON RÉFLEXE !", moyen: "PRESQUE…", mauvais: "ATTENTION !" };
    const discussion = (s) => `<div class="discussion" aria-label="Conversation du groupe ${esc(s.groupe)}">
      <p class="discussion-groupe">${esc(s.groupe)}</p>
      ${s.messages.map(([nom, texte], k) => texte.startsWith("[photo]")
        ? `<p class="msg photo" style="--k:${k}"><b>${esc(nom)}</b><span class="photo-floue" aria-hidden="true"></span><span class="legende">${esc(texte.slice(8))}</span></p>`
        : `<p class="msg${nom === "Inconnu" && texte.startsWith("Transféré") ? " transfere" : ""}" style="--k:${k}">${nom === "Inconnu" ? "" : `<b>${esc(nom)}</b>`}${esc(texte)}</p>`).join("")}
    </div>`;
    const situation = () => {
      const s = S[i];
      const ordre = melanger(s.choix.map((_, k) => k));
      majBarre(`Situation ${i + 1} / ${S.length}`, i / S.length, `<b>${score}</b> pts`);
      afficher(`<div class="situation">
        <p class="situation-lieu">${esc(s.lieu)}</p>
        <h2 class="situation-titre" tabindex="-1" data-focus>${esc(s.titre)}</h2>
        ${s.type === "discussion" ? discussion(s) : ""}
        <p class="situation-recit">${esc(s.recit)}</p>
        <p class="question-bh">${bh("ET TOI, TU FERAIS QUOI ?")}<span class="sr-only">Et toi, tu ferais quoi ?</span></p>
        <div class="choix-liste" role="group" aria-label="Choisis ta réaction">
          ${ordre.map((k, n) => `<button class="choix-btn" type="button" data-k="${k}" style="--k:${n}"><span class="lettre" aria-hidden="true">${"ABCD"[n]}</span><span class="choix-texte">${esc(s.choix[k][0])}</span></button>`).join("")}
        </div>
        <div class="retour" aria-live="polite"></div>
      </div>`, (el) => el.querySelectorAll(".choix-btn").forEach((b) => b.addEventListener("click", () => choisir(el, Number(b.dataset.k)))));
    };
    const choisir = (el, k) => {
      if (el.dataset.fait) return;
      el.dataset.fait = "1";
      const s = S[i];
      const [, pts, explication] = s.choix[k];
      const niveau = niveauDe(pts);
      const meilleur = s.choix.findIndex((c) => c[1] === 3);
      score += pts;
      el.querySelectorAll(".choix-btn").forEach((b) => {
        b.disabled = true;
        const kk = Number(b.dataset.k);
        if (kk === k) b.classList.add("choisi", niveau);
        else if (kk === meilleur) b.classList.add("meilleur");
        else b.classList.add("eteint");
      });
      son(niveau === "bon" ? "bon" : niveau === "moyen" ? "moyen" : "faux");
      if (niveau === "mauvais") vibrer(70);
      const dernier = i === S.length - 1;
      const retour = el.querySelector(".retour");
      retour.innerHTML = `<div class="verdict ${niveau}">
        <div class="verdict-tete"><p class="verdict-mot">${bh(VERDICT[niveau])}<span class="sr-only">${esc(VERDICT[niveau])}</span></p>
        <p class="verdict-points">+${pts}&nbsp;${pts > 1 ? "points" : "point"}</p></div>
        <p>${esc(explication)}</p>
        ${niveau !== "bon" ? `<p class="verdict-mieux"><b>Le meilleur réflexe</b>${esc(s.choix[meilleur][0])}</p>` : ""}
        <button class="btn btn-primaire jeu-suite" type="button">${dernier ? "Voir mon résultat" : "Situation suivante"}${FLECHE}</button>
      </div>`;
      majBarre(`Situation ${i + 1} / ${S.length}`, (i + 1) / S.length, `<b>${score}</b> pts`);
      const suite = retour.querySelector(".jeu-suite");
      suite.addEventListener("click", () => { son("clic"); i += 1; if (dernier) resultat(); else situation(); recentrer(); });
      suite.focus({ preventScroll: true });
      setTimeout(() => retour.querySelector(".verdict").scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "nearest" }), 60);
    };
    const resultat = () => {
      const profil = D.profils.find((p) => score >= p[0]);
      const record = garderRecord(D.cle, score, D.max);
      son("fin");
      majBarre("Résultat", 1, `<b>${score}</b> / ${D.max}`);
      afficher(`<div class="fin">
        <p class="fin-kicker">Ton profil</p>
        <h2 class="fin-titre" tabindex="-1" data-focus>${bh(profil[1])}<span class="sr-only">${esc(profil[1].replace("\n", " "))}</span></h2>
        <div class="jauge" style="--p:${score / D.max}" role="img" aria-label="${score} points sur ${D.max}">
          <span class="jauge-valeur"><span class="compteur"></span><small>/ ${D.max}</small></span>
        </div>
        <p class="fin-phrase">${esc(profil[2])}</p>
        ${blocFin(record, "Nouveau record sur cet appareil !")}
        ${listeRetenir("Les 5 réflexes à retenir", D.reflexes)}
        <p class="aide-encadre">${esc(D.aide)}</p>
        ${boutonsFin}
      </div>`, (el) => {
        compter(el.querySelector(".compteur"), score);
        actionsFin(el, debut, `J’ai fait ${score}/${D.max} au jeu « Et toi, tu ferais quoi ? » d’Éveil Visuel sur le harcèlement. Et toi, tu ferais quoi ?`);
        afficherRecords();
      });
    };
    const debut = () => { i = 0; score = 0; situation(); };
    lancer(debut);
  };

  // =============================================================== 2. VRAI OU FAUX ?
  const jeuQuiz = () => {
    let liste = [];
    let etats = [];
    let i = 0;
    let score = 0;
    let serie = 0;
    const question = () => {
      const q = liste[i];
      majBarre(`Question ${i + 1} / ${liste.length}`, i / liste.length, `<b>${score}</b> bonne${score > 1 ? "s" : ""} réponse${score > 1 ? "s" : ""}`);
      afficher(`<div class="quiz">
        <ol class="points-quiz" aria-hidden="true">${liste.map((_, k) => `<li class="${k < i ? (etats[k] ? "ok" : "ko") : k === i ? "actuel" : ""}"></li>`).join("")}</ol>
        <div class="carte-q">
          <p class="q-num">Vrai ou faux ?</p>
          <h2 class="q-texte" tabindex="-1" data-focus>${esc(q[0])}</h2>
          <span class="tampon" aria-hidden="true"></span>
        </div>
        <div class="vf-boutons" role="group" aria-label="Ta réponse">
          <button class="vf vrai" type="button" data-r="1">${bh("VRAI")}<span class="sr-only">Vrai</span><kbd aria-hidden="true">V</kbd></button>
          <button class="vf faux" type="button" data-r="0">${bh("FAUX")}<span class="sr-only">Faux</span><kbd aria-hidden="true">F</kbd></button>
        </div>
        <div class="explication" aria-live="polite"></div>
      </div>`, (el) => el.querySelectorAll(".vf").forEach((b) => b.addEventListener("click", () => repondre(el, b.dataset.r === "1"))));
    };
    const repondre = (el, reponse) => {
      if (el.dataset.fait) return;
      el.dataset.fait = "1";
      const q = liste[i];
      const juste = reponse === q[1];
      etats[i] = juste;
      if (juste) { score += 1; serie += 1; } else serie = 0;
      el.querySelectorAll(".vf").forEach((b) => {
        b.disabled = true;
        const r = b.dataset.r === "1";
        b.classList.add(r === reponse ? "choisi" : "autre", r === q[1] ? "juste" : "fausse");
      });
      el.classList.add("repondu");
      const carte = el.querySelector(".carte-q");
      carte.classList.add(juste ? "reussi" : "rate");
      carte.querySelector(".tampon").innerHTML = bh(q[1] ? "C’EST VRAI" : "C’EST FAUX");
      carte.querySelector(".tampon").classList.add(q[1] ? "vrai" : "faux");
      const point = el.querySelectorAll(".points-quiz li")[i];
      point.className = juste ? "ok" : "ko";
      son(juste ? "bon" : "faux");
      if (!juste) vibrer(70);
      const dernier = i === liste.length - 1;
      const exp = el.querySelector(".explication");
      exp.innerHTML = `<div class="verdict ${juste ? "bon" : "mauvais"}">
        <p class="statut">${juste ? (serie >= 3 ? `Bonne réponse ! ${serie} d’affilée` : "Bonne réponse !") : "Raté…"} <span>La réponse : ${q[1] ? "vrai" : "faux"}.</span></p>
        <p>${esc(q[2])}</p>
        <button class="btn btn-primaire jeu-suite" type="button">${dernier ? "Voir mon score" : "Question suivante"}${FLECHE}</button>
      </div>`;
      majBarre(`Question ${i + 1} / ${liste.length}`, (i + 1) / liste.length, `<b>${score}</b> bonne${score > 1 ? "s" : ""} réponse${score > 1 ? "s" : ""}`);
      const suite = exp.querySelector(".jeu-suite");
      suite.addEventListener("click", () => { son("clic"); i += 1; if (dernier) resultat(); else question(); recentrer(); });
      suite.focus({ preventScroll: true });
      setTimeout(() => exp.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "nearest" }), 60);
    };
    const resultat = () => {
      const verdict = D.verdicts.find((v) => score >= v[0]);
      const record = garderRecord(D.cle, score, D.max);
      son("fin");
      majBarre("Résultat", 1, `<b>${score}</b> / ${liste.length}`);
      afficher(`<div class="fin">
        <p class="fin-kicker">Ton score</p>
        <div class="score-geant" role="img" aria-label="${score} sur ${liste.length}"><span class="compteur"></span>${chiffres("/")}${chiffres(liste.length, "total")}</div>
        <h2 class="fin-titre petit" tabindex="-1" data-focus>${bh(verdict[1])}<span class="sr-only">${esc(verdict[1])}</span></h2>
        <ol class="points-quiz fin-points" aria-hidden="true">${etats.map((ok) => `<li class="${ok ? "ok" : "ko"}"></li>`).join("")}</ol>
        <p class="fin-phrase">${esc(verdict[2])}</p>
        ${blocFin(record, "Nouveau record sur cet appareil !")}
        ${listeRetenir("À retenir", D.retenir)}
        <p class="aide-encadre">${esc(D.aide)}</p>
        <div class="fin-film"><button class="btn btn-verre" type="button" data-video="${esc(D.film)}" data-titre="Tu vas bien ?"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>Regarder notre film « Tu vas bien ? »</button></div>
        ${boutonsFin}
      </div>`, (el) => {
        compter(el.querySelector(".compteur"), score, 700);
        actionsFin(el, debut, `J’ai eu ${score}/${liste.length} au quiz « Vrai ou faux ? » d’Éveil Visuel sur la santé mentale. Et toi ?`);
        afficherRecords();
      });
    };
    const debut = () => { liste = melanger(D.questions).slice(0, D.nombre); etats = []; i = 0; score = 0; serie = 0; question(); };
    document.addEventListener("keydown", (ev) => {
      const el = ecran.querySelector(".quiz");
      if (!el || ev.altKey || ev.ctrlKey || ev.metaKey || /input|textarea/i.test(ev.target.tagName)) return;
      const t = ev.key.toLowerCase();
      if (t === "v" || t === "f") { const b = el.querySelector(`.vf.${t === "v" ? "vrai" : "faux"}`); if (b && !b.disabled) b.click(); }
    });
    lancer(debut);
  };

  // =============================================================== 3. OUVRE LES YEUX
  const jeuObservation = () => {
    const L = D.lieux;
    const W = D.largeur;
    const H = D.hauteur;
    let n = 0;            // lieu en cours
    let total = 0;        // erreurs trouvées sur toute la partie
    let points = 0;
    let bilans = [];
    let minuteur = null;
    const tactile = window.matchMedia("(pointer: coarse)").matches;
    const ids = (lieu) => [...new Set(lieu.zones.map((z) => z.id))];
    const precharger = (k) => { if (L[k]) { const im = new Image(); im.srcset = L[k].srcset; im.sizes = "(max-width: 760px) 1100px, 1100px"; } };

    const scene = () => {
      const lieu = L[n];
      const liste = ids(lieu);
      const trouvees = new Set();
      let restant = D.duree * 1000;
      let dernier = performance.now();
      let fini = false;
      let dernierTic = Math.ceil(restant / 1000);
      let dernierRate = 0;
      majBarre(`Lieu ${n + 1} / ${L.length}`, n / L.length, `<b>${points}</b> pts`);
      afficher(`<div class="obs">
        <div class="obs-tete">
          <div><p class="obs-lieu">${esc(lieu.lieu)}</p><h2 class="obs-nom" tabindex="-1" data-focus>${bh(lieu.nom)}<span class="sr-only">${esc(lieu.nom)}</span></h2></div>
          <button class="btn btn-verre btn-petit obs-indice" type="button">Indice <small>−${D.indice} s</small></button>
        </div>
        <div class="obs-infos">
          <p class="obs-trouves"><span class="pastilles" aria-hidden="true">${liste.map(() => "<i></i>").join("")}</span><span><b>0</b> / ${liste.length}<span class="sr-only"> erreurs trouvées</span></span></p>
          <p class="obs-temps" role="timer" aria-live="off"><b>${D.duree}</b> s</p>
        </div>
        <div class="obs-chrono" aria-hidden="true"><i></i></div>
        <div class="obs-cadre">
          <div class="obs-scene">
            <img src="${esc(lieu.src)}" srcset="${esc(lieu.srcset)}" sizes="(max-width: 760px) 1100px, 1100px" width="${W}" height="${H}" alt="${esc(lieu.lieu)} : une scène dessinée où se cachent ${liste.length} erreurs." draggable="false">
            <div class="obs-marques"></div>
          </div>
        </div>
        <p class="obs-aide">Fais glisser la scène pour tout voir.</p>
        <div class="obs-toast" aria-live="polite"></div>
        <div class="obs-fin" hidden></div>
      </div>`, (el) => {
        const cadre = el.querySelector(".obs-cadre");
        const sceneEl = el.querySelector(".obs-scene");
        const marques = el.querySelector(".obs-marques");
        const toast = el.querySelector(".obs-toast");
        const tempsEl = el.querySelector(".obs-temps");
        const chrono = el.querySelector(".obs-chrono i");
        const aide = el.querySelector(".obs-aide");
        const indice = el.querySelector(".obs-indice");
        let toastMinuteur = null;
        // sur téléphone, la scène est plus large que l'écran : on part du milieu, on glisse pour explorer
        requestAnimationFrame(() => {
          const debord = cadre.scrollWidth - cadre.clientWidth;
          if (debord > 4) { cadre.scrollLeft = debord / 2; el.classList.add("glisser"); } else aide.hidden = true;
        });
        cadre.addEventListener("scroll", () => el.classList.add("explore"), { passive: true, once: true });
        precharger(n + 1);

        const marque = (z, classe, html = "") => {
          const m = document.createElement("span");
          m.className = `obs-marque ${classe}`;
          m.style.left = `${(z.x / W) * 100}%`;
          m.style.top = `${(z.y / H) * 100}%`;
          m.style.width = `${((z.r * 2) / W) * 100}%`;
          m.innerHTML = html;
          marques.appendChild(m);
          return m;
        };
        const montrerToast = (html, classe = "") => {
          toast.innerHTML = `<div class="toast ${classe}">${html}</div>`;
          clearTimeout(toastMinuteur);
          toastMinuteur = setTimeout(() => { const t = toast.firstElementChild; if (t) t.classList.add("part"); }, 3600);
        };
        const majCompte = () => {
          el.querySelector(".obs-trouves b").textContent = trouvees.size;
          el.querySelectorAll(".pastilles i").forEach((p, k) => p.classList.toggle("on", k < trouvees.size));
        };
        const majTemps = () => {
          const s = Math.max(0, Math.ceil(restant / 1000));
          tempsEl.querySelector("b").textContent = s;
          tempsEl.classList.toggle("urgent", s <= 10);
          chrono.style.transform = `scaleX(${Math.max(0, restant / (D.duree * 1000))})`;
          if (s <= 10 && s < dernierTic && s > 0) son("tic");
          dernierTic = s;
        };
        const terminer = (tout) => {
          if (fini) return;
          fini = true;
          clearInterval(minuteur);
          document.removeEventListener("visibilitychange", pause);
          const secondes = Math.max(0, Math.ceil(restant / 1000));
          const bonus = tout ? secondes * 2 : 0;
          points += trouvees.size * 100 + bonus;
          total += trouvees.size;
          bilans[n] = { trouvees: new Set(trouvees), bonus };
          // les erreurs manquées apparaissent en pointillés
          lieu.zones.filter((z) => !trouvees.has(z.id)).forEach((z) => marque(z, "manquee", "<b>?</b>"));
          indice.disabled = true;
          sceneEl.classList.add("terminee");
          son(tout ? "fin" : "rate");
          majBarre(`Lieu ${n + 1} / ${L.length}`, (n + 1) / L.length, `<b>${points}</b> pts`);
          const fin = el.querySelector(".obs-fin");
          fin.innerHTML = `<p class="obs-fin-mot">${bh(tout ? "BRAVO !" : "TEMPS ÉCOULÉ")}<span class="sr-only">${tout ? "Bravo !" : "Temps écoulé"}</span></p>
            <p>${trouvees.size} / ${liste.length} erreurs trouvées${bonus ? ` · +${bonus} points de temps` : ""}</p>
            <button class="btn btn-primaire voir-bilan" type="button">Voir le bilan${FLECHE}</button>`;
          fin.hidden = false;
          const voir = fin.querySelector(".voir-bilan");
          voir.addEventListener("click", () => { son("clic"); bilan(); recentrer(); });
          voir.focus({ preventScroll: true });
        };
        const pause = () => { if (document.hidden) dernier = null; else dernier = performance.now(); };
        document.addEventListener("visibilitychange", pause);
        minuteur = setInterval(() => {
          if (fini || dernier === null) return;
          const t = performance.now();
          restant -= t - dernier;
          dernier = t;
          majTemps();
          if (restant <= 0) terminer(false);
        }, 200);

        sceneEl.addEventListener("click", (ev) => {
          if (fini) return;
          const r = sceneEl.getBoundingClientRect();
          const x = ((ev.clientX - r.left) / r.width) * W;
          const y = ((ev.clientY - r.top) / r.height) * H;
          const tolerance = tactile ? 1.3 : 1.12;
          let meilleure = null;
          for (const z of lieu.zones) {
            const d = Math.hypot(x - z.x, y - z.y) / (z.r * tolerance);
            if (d <= 1 && (!meilleure || d < meilleure.d)) meilleure = { z, d };
          }
          if (meilleure && trouvees.has(meilleure.z.id)) return;   // déjà trouvée : ni gain ni pénalité
          if (meilleure) {
            const id = meilleure.z.id;
            trouvees.add(id);
            lieu.zones.filter((z) => z.id === id).forEach((z) => marque(z, "trouvee", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'));
            const [titre, , geste] = D.erreurs[id];
            montrerToast(`<b>${esc(titre)}</b><span>${esc(geste)}</span>`, "bon");
            son("trouve");
            majCompte();
            if (trouvees.size === liste.length) setTimeout(() => terminer(true), 500);
            return;
          }
          const t = performance.now();
          if (t - dernierRate < 450) return;
          dernierRate = t;
          restant -= D.penalite * 1000;
          majTemps();
          const m = document.createElement("span");
          m.className = "obs-rate";
          m.style.left = `${(x / W) * 100}%`;
          m.style.top = `${(y / H) * 100}%`;
          m.innerHTML = `<i></i><b>−${D.penalite} s</b>`;
          marques.appendChild(m);
          setTimeout(() => m.remove(), 1100);
          son("rate");
          vibrer(40);
          if (restant <= 0) terminer(false);
        });

        indice.addEventListener("click", () => {
          if (fini) return;
          const reste = lieu.zones.filter((z) => !trouvees.has(z.id));
          if (!reste.length) return;
          const z = reste[Math.floor(Math.random() * reste.length)];
          restant -= D.indice * 1000;
          majTemps();
          // un grand cercle autour de la zone, décalé pour ne pas tout donner
          const a = Math.random() * Math.PI * 2;
          const m = marque({ x: z.x + Math.cos(a) * z.r * .6, y: z.y + Math.sin(a) * z.r * .6, r: z.r * 2.4 }, "indice");
          setTimeout(() => m.remove(), 2600);
          const debord = cadre.scrollWidth - cadre.clientWidth;
          if (debord > 4) cadre.scrollTo({ left: Math.max(0, Math.min(debord, (z.x / W) * cadre.scrollWidth - cadre.clientWidth / 2)), behavior: reduit ? "auto" : "smooth" });
          son("clic");
          if (restant <= 0) terminer(false);
        });
        majTemps();
      });
    };

    const vignette = (lieu, z) => {   // la zone de l'erreur, découpée dans la petite image de la scène
      const cote = 88;
      const k = cote / (z.r * 2.6);
      return `background-image:url('${lieu.petite}');background-size:${(W * k).toFixed(1)}px ${(H * k).toFixed(1)}px;background-position:${(-(z.x - z.r * 1.3) * k).toFixed(1)}px ${(-(z.y - z.r * 1.3) * k).toFixed(1)}px`;
    };
    const bilan = () => {
      const lieu = L[n];
      const b = bilans[n];
      const liste = ids(lieu);
      const dernier = n === L.length - 1;
      afficher(`<div class="bilan">
        <p class="fin-kicker">Bilan · ${esc(lieu.lieu)}</p>
        <h2 class="fin-titre petit" tabindex="-1" data-focus>${bh(lieu.nom)}<span class="sr-only">${esc(lieu.nom)}</span></h2>
        <p class="bilan-score"><b>${b.trouvees.size} / ${liste.length}</b> erreurs trouvées${b.bonus ? ` · +${b.bonus} points de temps` : ""}</p>
        <ul class="bilan-liste">${liste.map((id) => {
          const z = lieu.zones.find((zz) => zz.id === id);
          const [titre, pourquoi, geste] = D.erreurs[id];
          const ok = b.trouvees.has(id);
          return `<li class="${ok ? "trouvee" : "manquee"}"><span class="vignette-erreur" style="${vignette(lieu, z)}" aria-hidden="true"></span>
            <div><p class="etat">${ok ? "Trouvée" : "À repérer la prochaine fois"}</p><h3>${esc(titre)}</h3><p>${esc(pourquoi)}</p><p class="geste"><b>Le bon geste</b>${esc(geste)}</p></div></li>`;
        }).join("")}</ul>
        <button class="btn btn-primaire jeu-suite" type="button">${dernier ? "Voir mon résultat" : `Lieu suivant : ${esc(L[n + 1].nom.charAt(0) + L[n + 1].nom.slice(1).toLowerCase())}`}${FLECHE}</button>
      </div>`, (el) => el.querySelector(".jeu-suite").addEventListener("click", () => { son("clic"); n += 1; if (dernier) resultat(); else scene(); recentrer(); }));
    };
    const resultat = () => {
      const rang = D.rangs.find((r) => total >= r[0]);
      const record = garderRecord(D.cle, total, D.max);
      son("fin");
      majBarre("Résultat", 1, `<b>${points}</b> pts`);
      afficher(`<div class="fin">
        <p class="fin-kicker">Ton regard</p>
        <h2 class="fin-titre" tabindex="-1" data-focus>${bh(rang[1])}<span class="sr-only">${esc(rang[1].replace("\n", " "))}</span></h2>
        <div class="score-geant" role="img" aria-label="${total} erreurs trouvées sur ${D.max}"><span class="compteur"></span>${chiffres("/")}${chiffres(D.max, "total")}</div>
        <p class="fin-detail">erreurs trouvées · <b>${points}</b> points</p>
        <ul class="fin-lieux">${L.map((l, k) => `<li><span>${esc(l.nom.charAt(0) + l.nom.slice(1).toLowerCase())}</span><b>${bilans[k] ? bilans[k].trouvees.size : 0} / ${ids(l).length}</b></li>`).join("")}</ul>
        <p class="fin-phrase">${esc(rang[2])}</p>
        ${blocFin(record, "Nouveau record sur cet appareil !")}
        ${listeRetenir("3 gestes à retenir", D.gestes)}
        ${boutonsFin}
      </div>`, (el) => {
        compter(el.querySelector(".compteur"), total, 800);
        actionsFin(el, debut, `J’ai trouvé ${total}/${D.max} erreurs au jeu « Ouvre les yeux » d’Éveil Visuel. Et toi, tu as l’œil ?`);
        afficherRecords();
      });
    };
    const debut = () => { clearInterval(minuteur); n = 0; total = 0; points = 0; bilans = []; scene(); };
    precharger(0);
    lancer(debut);
  };

  ({ decision: jeuDecision, vraifaux: jeuQuiz, observation: jeuObservation })[jeu.dataset.jeu]();
})();
