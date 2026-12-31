// Nouvel An 2027 : compte à rebours, passage à minuit, feux d'artifice et confettis en aplats (comme la vidéo des vœux)
(() => {
  const racine = document.documentElement;
  if (!racine.classList.contains("fetes")) return;
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PAPIERS = ["#fff9e3", "#f08a1d", "#c24b25", "#d9341f", "#ffc145", "#1e8a5a", "#8cc8e6"];
  const FEUX = [["#f08a1d", "#fff9e3"], ["#ffc145", "#fff9e3"], ["#8cc8e6", "#fff9e3"], ["#d9341f", "#ffd06b"]];
  const hasard = (a, b) => a + Math.random() * (b - a);
  const choix = (t) => t[(Math.random() * t.length) | 0];

  // Toile à la bonne finesse, sans dépasser ce qu'un téléphone modeste dessine sans effort
  const toile = (c) => {
    const o = { c, g: c.getContext("2d"), l: 0, h: 0 };
    o.taille = () => {
      const f = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.25 : 1.5), r = c.getBoundingClientRect();
      if (Math.abs(r.width - o.l) < 1 && Math.abs(r.height - o.h) < 1) return;
      o.l = r.width; o.h = r.height; c.width = o.l * f; c.height = o.h * f; o.g.setTransform(f, 0, 0, f, 0, 0);
    };
    o.taille();
    return o;
  };

  // Confettis : petits rectangles qui tournent sur eux-mêmes
  const papier = (l, h, y) => ({ x: hasard(0, l), y: y === undefined ? hasard(-h, 0) : y, t: hasard(5, 10), vx: 0, vy: hasard(38, 80), r: hasard(0, 6), vr: hasard(-1.6, 1.6), p: hasard(0, 6), vp: hasard(2, 5), c: choix(PAPIERS), o: hasard(8, 22) });
  const bouger = (o, dt) => {
    if (o.jet) { o.vy += 620 * dt; o.vx *= 1 - 1.1 * dt; if (o.vy > 70) { o.jet = false; o.vy = 70; } }
    o.p += o.vp * dt; o.r += o.vr * dt; o.x += (o.vx + Math.sin(o.p * .6) * o.o) * dt; o.y += o.vy * dt;
  };
  const dessiner = (g, o) => {
    g.save(); g.translate(o.x, o.y); g.rotate(o.r); g.scale(1, .25 + .75 * Math.abs(Math.cos(o.p))); g.fillStyle = o.c; g.fillRect(-o.t / 2, -o.t * .32, o.t, o.t * .64); g.restore();
  };

  // Gerbe : une fusée monte, puis des rayons géométriques s'ouvrent
  const gerbe = (g, f, t) => {
    const q = (t - f.t0) / 1000;
    if (q < 0) return true;
    if (q < f.m) {
      const a = 1 - Math.pow(1 - q / f.m, 2), y = f.bas + (f.y - f.bas) * a;
      g.strokeStyle = f.c[1]; g.lineWidth = f.r * .03; g.lineCap = "round"; g.globalAlpha = .8;
      g.beginPath(); g.moveTo(f.x, y); g.lineTo(f.x, y + f.r * .3 * (1 - a * .8)); g.stroke(); g.globalAlpha = 1;
      return true;
    }
    const p = (q - f.m) / 1.5;
    if (p >= 1) return false;
    const a = 1 - Math.pow(1 - p, 5), z = Math.max(0, (p - .12) / .88), b = z < .5 ? 4 * z * z * z : 1 - Math.pow(2 - 2 * z, 3) / 2;
    g.lineCap = "round";
    for (let i = 0; i < f.n; i++) {
      const u = (2 * Math.PI * i) / f.n + f.a, k = i % 2 ? .72 : 1, r1 = f.r * k * b, r2 = f.r * k * a, cx = Math.cos(u), cy = Math.sin(u), chute = f.r * .1 * p * p;
      if (r2 - r1 > 1.5) { g.strokeStyle = f.c[i % 2]; g.lineWidth = f.r * .08 * (1 - p * .6); g.beginPath(); g.moveTo(f.x + r1 * cx, f.y + r1 * cy + chute); g.lineTo(f.x + r2 * cx, f.y + r2 * cy + chute); g.stroke(); }
      g.fillStyle = f.c[(i + 1) % 2]; g.beginPath(); g.arc(f.x + r2 * 1.12 * cx, f.y + r2 * 1.12 * cy + chute, f.r * .06 * (1 - p), 0, 7); g.fill();
    }
    return true;
  };

  // Boucle qui s'arrête dès que la zone n'est plus à l'écran
  const boucle = (zone, image) => {
    let id = 0, visible = false, avant = 0;
    const pas = window.innerWidth < 700 ? 30 : 0;
    const tour = (t) => {
      if (t - avant < pas) { id = requestAnimationFrame(tour); return; }
      const dt = Math.min(.05, (t - avant) / 1000 || 0); avant = t;
      id = image(t, dt) === false ? -1 : requestAnimationFrame(tour);
    };
    const regler = () => {
      if (id === -1) return;
      const marche = visible && !document.hidden;
      if (marche && !id) { avant = performance.now(); id = requestAnimationFrame(tour); }
      if (!marche && id) { cancelAnimationFrame(id); id = 0; }
    };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; regler(); }).observe(zone);
    document.addEventListener("visibilitychange", regler);
  };

  // ---------- Accueil
  const hero = document.querySelector(".hero");
  if (hero) {
    const video = hero.querySelector(".hero-video");
    if (video) video.remove();   // la scène du Nouvel An la remplace : rien à télécharger
    const feux = toile(hero.querySelector(".an-feux")), avantPlan = toile(hero.querySelector(".an-confettis"));
    let fusees = [], papiers = [], sale = false, prochaine = performance.now() + 900;
    const petit = () => feux.l < 700;
    const lancer = (t, x, y, r) => fusees.push({ t0: t, m: hasard(.45, .7), x, y, bas: feux.h * .7, r, n: 16, a: hasard(0, 1), c: choix(FEUX) });
    // sur les côtés : jamais derrière les visages
    const auHasard = (t, force = 1) => {
      const cote = Math.random() < .5, bord = petit() ? hasard(.04, .2) : hasard(.06, .27);
      lancer(t, feux.l * (cote ? bord : 1 - bord), feux.h * hasard(.2, .46), (petit() ? hasard(42, 62) : hasard(70, 120)) * force);
    };
    const pluie = (n) => { for (let i = 0; i < n; i++) papiers.push(papier(avantPlan.l, avantPlan.h)); };
    const fete = (t) => {
      for (let i = 0; i < 9; i++) auHasard(t + i * 330, 1.15);
      const n = petit() ? 34 : 70;
      for (let i = 0; i < n * 2; i++) {
        const gauche = i % 2, o = papier(avantPlan.l, avantPlan.h, avantPlan.h * .8);
        o.x = gauche ? -10 : avantPlan.l + 10; o.vx = (gauche ? 1 : -1) * hasard(.25, 1.15) * avantPlan.l; o.vy = -hasard(.75, 1.25) * Math.sqrt(1240 * avantPlan.h * .62); o.jet = true; papiers.push(o);
      }
      pluie(n * .7);
    };
    const jour = () => racine.classList.contains("an-neuf");
    if (jour()) { pluie(petit() ? 34 : 70); [500, 900, 1500].forEach((d) => auHasard(performance.now() + d)); prochaine += 2400; }

    if (reduit) {
      if (jour()) papiers.forEach((o) => { o.y += avantPlan.h; dessiner(avantPlan.g, o); });
    } else {
      window.addEventListener("resize", () => { feux.taille(); avantPlan.taille(); });
      boucle(hero, (t, dt) => {
        if (fusees.length || sale) feux.g.clearRect(0, 0, feux.l, feux.h);
        sale = fusees.length > 0;
        avantPlan.g.clearRect(0, 0, avantPlan.l, avantPlan.h);
        if (t > prochaine) { auHasard(t, jour() ? 1 : .7); prochaine = t + (jour() ? hasard(1700, 3200) : hasard(2600, 4600)); }
        fusees = fusees.filter((f) => gerbe(feux.g, f, t));
        // après l'averse du début, il ne reste que quelques confettis : on doit pouvoir lire
        const garder = petit() ? 11 : 30;
        papiers = papiers.filter((o) => {
          bouger(o, dt);
          if (o.y > avantPlan.h + 12) { if (papiers.length > garder) { o.fini = true; } else { Object.assign(o, papier(avantPlan.l, avantPlan.h, -12)); } }
          if (!o.fini) dessiner(avantPlan.g, o);
          return !o.fini;
        });
      });
    }

    // Compte à rebours jusqu'à minuit à Ouagadougou
    const compte = hero.querySelector(".an-compte");
    if (racine.classList.contains("veille")) {
      const cases = [...compte.querySelectorAll("b")];
      let dernier = -1;
      const tic = () => {
        const reste = Math.ceil((window.evMinuit - Date.now()) / 1000);
        if (reste <= 0) {
          racine.classList.replace("veille", "an-neuf"); racine.classList.add("en-direct");
          if (!reduit) { fusees = []; fete(performance.now()); prochaine = performance.now() + 4200; }
          return;
        }
        if (reste !== dernier) {
          dernier = reste;
          const h = Math.min(99, Math.floor(reste / 3600)), m = Math.floor(reste / 60) % 60, s = reste % 60;
          [h, m, s].flatMap((v) => [Math.floor(v / 10), v % 10]).forEach((v, i) => cases[i].style.setProperty("--n", v));
          if (reste < 10) { compte.classList.add("fin"); compte.classList.remove("bat"); void compte.offsetWidth; compte.classList.add("bat"); }
        }
        setTimeout(tic, 1000 - ((Date.now() - window.evMinuit) % 1000 + 1000) % 1000 + 4);
      };
      tic();
    }
    return;
  }

  // ---------- Autres pages : quelques confettis dans le bandeau, une seule fois par page et par visite
  const bandeau = document.querySelector("[data-confettis] .entree");
  if (!bandeau || reduit || !racine.classList.contains("an-neuf")) return;
  const cle = "ev-an-" + document.body.dataset.page;
  try { if (sessionStorage.getItem(cle)) return; sessionStorage.setItem(cle, "1"); } catch (e) { /* navigation privée */ }
  const c = document.createElement("canvas"); c.className = "pluie"; c.setAttribute("aria-hidden", "true"); bandeau.append(c);
  const t0 = toile(c);
  let papiers = Array.from({ length: t0.l < 700 ? 26 : 60 }, () => papier(t0.l, t0.h * .8));
  papiers.forEach((o) => { o.vy *= 1.5; });
  boucle(bandeau, (t, dt) => {
    t0.g.clearRect(0, 0, t0.l, t0.h);
    papiers = papiers.filter((o) => { bouger(o, dt); t0.g.globalAlpha = Math.max(0, Math.min(1, (t0.h - o.y) / 90)); dessiner(t0.g, o); return o.y < t0.h; });
    if (!papiers.length) { c.remove(); return false; }
  });
})();
