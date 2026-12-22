// Éveil Visuel — compte membre : connexion Google (Firebase Authentication) et base Firestore.
// Ce script est léger : le SDK Firebase n'est téléchargé que si la personne a déjà un compte
// (pour enregistrer ses demandes) ou ouvre « Mon espace » / « Espace bureau ».
// Les règles de sécurité de la base sont dans firestore.rules (console Firebase).
const R = {"firebase": {"apiKey": "AIzaSyB-yQ5K7FKABmOG-6yJWkLKj6fbmsVNasM", "authDomain": "eveil-visuel.firebaseapp.com", "projectId": "eveil-visuel", "storageBucket": "eveil-visuel.firebasestorage.app", "messagingSenderId": "980666403274", "appId": "1:980666403274:web:a0bdaf2fbe9115b23a6733"}, "version": "13.5.1", "bureau": "eveilvisuel@gmail.com", "whatsapp": "22605569966", "interets": ["Jouer la comédie", "Technique (caméra, son, montage)", "Écrire des scénarios", "Aider l’association", "Suivre l’actualité"], "visites": {"p_index": "Accueil", "p_association": "L’association", "p_actualites": "Actualités", "p_productions": "Nos productions", "p_activites": "Nos activités", "p_confidentialite": "Confidentialité", "p_podcast": "Derrière le regard, le podcast", "p_programme": "Un film par acteur", "p_equipe": "L’équipe", "p_inscription": "Inscription", "p_don": "Faire un don", "p_contact": "Contact", "p_en": "About Éveil Visuel", "p_projet": "Travailler avec nous", "p_jeux": "Joue. Réfléchis. Agis.", "p_jeu-harcelement": "Et toi, tu ferais quoi ?", "p_jeu-sante-mentale": "Vrai ou faux ?", "p_jeu-ouvre-les-yeux": "Ouvre les yeux", "p_tournages": "Journal de tournage", "s_tiktok": "TikTok", "s_facebook": "Facebook", "s_instagram": "Instagram", "s_whatsapp": "WhatsApp", "s_youtube": "YouTube", "s_google": "Google", "s_moteurs": "Autres moteurs de recherche", "s_autre": "Autres sites", "s_direct": "Adresse tapée ou lien direct", "d_mobile": "Téléphone", "d_ordinateur": "Ordinateur"}};
const CDN = `https://www.gstatic.com/firebasejs/${R.version}/`;
const CLE = "ev-compte";
const racine = document.documentElement;
const zoneEspace = document.querySelector("[data-espace]");
const ICONE_PERSONNE = document.querySelector(".compte-avatar")?.innerHTML || "";
const TYPES = { inscription: "Inscription", don: "Proposition de don", projet: "Projet", podcast: "Demande de podcast", idee: "Idée" };

// ---------------------------------------------------------------- mémoire locale
// Elle permet d'afficher le compte tout de suite, sans attendre Firebase.
const lireCache = () => { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } };
function ecrireCache(c) {
  try { if (c) localStorage.setItem(CLE, JSON.stringify(c)); else localStorage.removeItem(CLE); } catch { /* navigation privée */ }
  racine.classList.toggle("connecte", Boolean(c));
  majEntete(c);
}

const initiales = (nom) => (nom || "?").trim().split(/\s+/).slice(0, 2).map((m) => m[0] || "").join("").toUpperCase();
// Prénom : le premier mot qui n'est pas écrit en majuscules (« OUÉDRAOGO Awa » → Awa, « Awa OUÉDRAOGO » → Awa)
const prenom = (nom) => {
  const mots = (nom || "").trim().split(/\s+/).filter(Boolean);
  return mots.find((m) => m !== m.toUpperCase()) || mots[0] || "";
};
function remplirAvatar(zone, c, defaut = "") {
  if (!zone) return;
  zone.replaceChildren();
  zone.classList.toggle("avec-lettres", false);
  if (!c) { zone.innerHTML = defaut; return; }
  const lettres = () => {
    zone.classList.add("avec-lettres");
    const s = document.createElement("span");
    s.className = "initiales";
    s.textContent = initiales(c.nom);
    return s;
  };
  if (c.photo) {
    const i = new Image();
    i.alt = "";
    i.referrerPolicy = "no-referrer";
    i.decoding = "async";
    i.addEventListener("error", () => zone.replaceChildren(lettres()));
    i.src = c.photo;
    zone.append(i);
  } else {
    zone.append(lettres());
  }
}
function majEntete(c) {
  document.querySelectorAll(".compte-btn").forEach((b) => {
    b.classList.toggle("connecte", Boolean(c));
    b.setAttribute("aria-label", c ? `Mon espace (${c.nom || "connecté"})` : "Mon espace : se connecter avec Google");
    b.title = c ? "Mon espace" : "Se connecter";
    remplirAvatar(b.querySelector(".compte-avatar"), c, ICONE_PERSONNE);
  });
}

// ---------------------------------------------------------------- Firebase (chargé à la demande)
let promesseFb = null;
let fb = null;   // une fois prêt : { Au, F, auth, db }
function firebase() {
  promesseFb ??= (async () => {
    const [A, Au, F] = await Promise.all(["app", "auth", "firestore-lite"].map((m) => import(`${CDN}firebase-${m}.js`)));
    const app = A.initializeApp(R.firebase);
    const auth = Au.getAuth(app);
    auth.languageCode = "fr";
    const db = F.getFirestore(app);
    await auth.authStateReady();
    fb = { Au, F, auth, db };
    return fb;
  })().catch((err) => { promesseFb = null; throw err; });
  return promesseFb;
}

const docMembre = (uid) => fb.F.doc(fb.db, "membres", uid);
async function lireProfil(u) {
  const s = await fb.F.getDoc(docMembre(u.uid));
  return s.exists() ? s.data() : null;
}
async function estBureau(u) {
  const email = (u.email || "").toLowerCase();
  if (!email || !u.emailVerified) return false;
  if (email === R.bureau) return true;
  try { return (await fb.F.getDoc(fb.F.doc(fb.db, "bureau", email))).exists(); } catch { return false; }
}
const cacheDepuis = (u, profil, bureau) => ({
  uid: u.uid, nom: profil?.nom || u.displayName || "", photo: u.photoURL || "", email: u.email || "",
  whatsapp: profil?.whatsapp || "", ville: profil?.ville || "", profil: Boolean(profil), bureau: Boolean(bureau),
});
const fournisseurGoogle = (indice) => {
  const p = new fb.Au.GoogleAuthProvider();
  p.setCustomParameters(indice ? { prompt: "select_account", login_hint: indice } : { prompt: "select_account" });
  return p;
};

const dateFr = (t, heure = false) => {
  const d = t && typeof t.toDate === "function" ? t.toDate() : null;
  if (!d) return "";
  return heure
    ? d.toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
};
const sansGras = (m) => String(m || "").replace(/\*/g, "");   // les *astérisques* du gras WhatsApp
const quand = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : 0);
const el = (balise, classe, texte) => {
  const n = document.createElement(balise);
  if (classe) n.className = classe;
  if (texte !== undefined) n.textContent = texte;
  return n;
};
// Lien WhatsApp vers un numéro saisi librement (8 chiffres burkinabè → indicatif 226 ajouté)
const lienWhatsapp = (tel) => {
  let n = String(tel || "").replace(/[^\d+]/g, "");
  if (n.startsWith("+")) n = n.slice(1);
  else if (n.startsWith("00")) n = n.slice(2);
  else if (n.length === 8) n = "226" + n;
  return n.length >= 8 ? `https://wa.me/${n}` : "";
};

// ---------------------------------------------------------------- enregistrement des demandes (utilisé par main.js)
window.evCompte = {
  async enregistrer({ type, canal, message }) {
    if (!lireCache() || !TYPES[type]) return;
    await firebase();
    const u = fb.auth.currentUser;
    if (!u) return;
    await fb.F.addDoc(fb.F.collection(fb.db, "demandes"), {
      uid: u.uid,
      nom: String(lireCache()?.nom || u.displayName || "").slice(0, 80),
      type,
      canal: canal === "email" ? "email" : "whatsapp",
      message: String(message).slice(0, 5000),
      cree: fb.F.serverTimestamp(),
    });
  },
};

// Formulaires du site : nom, numéro, ville et e-mail déjà remplis
function preremplir(c) {
  if (!c) return;
  const valeurs = { nom: c.nom, telephone: c.whatsapp, ville: c.ville, email: c.email };
  document.querySelectorAll("form.formulaire-wa").forEach((f) => {
    Object.entries(valeurs).forEach(([nom, v]) => {
      const champ = f.querySelector(`input[name="${nom}"]`);
      if (champ && v && !champ.value) champ.value = v;
    });
  });
}

// ---------------------------------------------------------------- connexion (commune aux deux espaces)
const navigateurIntegre = /FBAN|FBAV|FB_IAB|FBIOS|Instagram|musical_ly|Bytedance|TikTok|trill|Snapchat|Line\/|WhatsApp|; wv\)/i
  .test(navigator.userAgent);

function messageErreur(err) {
  const code = (err && err.code) || "";
  if (/popup-closed-by-user|cancelled-popup-request|user-cancelled/.test(code)) return "";
  if (code.includes("popup-blocked")) return "Votre navigateur a bloqué la fenêtre de Google. Autorisez les fenêtres pour ce site, puis réessayez.";
  if (code.includes("unauthorized-domain")) return "Ce site n’est pas encore autorisé dans Firebase (Authentication → Settings → Authorized domains).";
  if (code.includes("operation-not-allowed")) return "La connexion Google n’est pas encore activée dans Firebase (Authentication → Sign-in method).";
  if (code.includes("network-request-failed")) return "Pas de connexion internet. Vérifiez votre réseau, puis réessayez.";
  if (code.includes("user-mismatch")) return "Choisissez le même compte Google que celui de votre espace.";
  if (code.includes("permission-denied")) return "Accès refusé par la base de données. Les règles Firestore sont-elles bien publiées ?";
  if (code.includes("web-storage-unsupported") || code.includes("internal-error"))
    return "Votre navigateur bloque la connexion (navigation privée ?). Essayez dans Chrome ou Safari.";
  return `La connexion n’a pas abouti. Réessayez dans un instant.${code ? ` (${code})` : ""}`;
}

function preparerEspace(apresConnexion) {
  const montrer = (etat) => {
    zoneEspace.querySelectorAll("[data-etat]").forEach((x) => { x.hidden = x.dataset.etat !== etat; });
    zoneEspace.querySelectorAll("[data-etat-avec]").forEach((x) => { x.hidden = !x.dataset.etatAvec.split(" ").includes(etat); });
  };
  const chargement = zoneEspace.querySelector('[data-etat="chargement"] .chargement');
  const panne = (texte) => {
    montrer("chargement");
    chargement.classList.add("en-panne");
    chargement.textContent = texte;
  };
  const erreurConnexion = zoneEspace.querySelector("[data-erreur]");
  const boutonGoogle = zoneEspace.querySelector('[data-action="connexion"]');
  const montrerConnexion = (note = "") => {
    montrer(navigateurIntegre ? "integre" : "connexion");
    erreurConnexion.hidden = !note;
    erreurConnexion.textContent = note;
  };

  boutonGoogle.disabled = true;
  boutonGoogle.addEventListener("click", async () => {
    if (!fb) return;
    erreurConnexion.hidden = true;
    try {
      await fb.Au.signInWithPopup(fb.auth, fournisseurGoogle());   // la fenêtre s'ouvre dans le geste de l'utilisateur
      boutonGoogle.disabled = true;
      await apresConnexion(fb.auth.currentUser);
    } catch (err) {
      const m = messageErreur(err);
      if (fb.auth.currentUser && err.code !== "auth/popup-closed-by-user") panne(m || "Une erreur est survenue. Rechargez la page.");
      else { erreurConnexion.textContent = m; erreurConnexion.hidden = !m; }
    } finally {
      boutonGoogle.disabled = false;
    }
  });

  // Navigateur intégré (TikTok, WhatsApp, Facebook…) : Google y refuse la connexion
  const chrome = zoneEspace.querySelector("[data-chrome]");
  if (chrome && /Android/i.test(navigator.userAgent)) {
    chrome.href = `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=com.android.chrome;end`;
    chrome.hidden = false;
  }
  zoneEspace.querySelector('[data-action="forcer"]')?.addEventListener("click", () => {
    montrer("connexion");
    erreurConnexion.hidden = true;
  });
  zoneEspace.querySelector('[data-action="copier-lien"]')?.addEventListener("click", async (ev) => {
    const b = ev.currentTarget;
    const libelle = b.textContent;
    try { await navigator.clipboard.writeText(location.href); b.textContent = "Lien copié ✓"; } catch { b.textContent = location.href; }
    setTimeout(() => { b.textContent = libelle; }, 2500);
  });

  zoneEspace.querySelectorAll('[data-action="deconnexion"]').forEach((b) => b.addEventListener("click", async () => {
    await fb.Au.signOut(fb.auth);
    ecrireCache(null);
    montrerConnexion();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }));

  const demarrer = async () => {
    try {
      await firebase();
    } catch {
      panne("Impossible de charger votre espace. Vérifiez votre connexion internet, puis rechargez la page.");
      return;
    }
    boutonGoogle.disabled = false;
    const u = fb.auth.currentUser;
    if (!u) { ecrireCache(null); montrerConnexion(); return; }
    try { await apresConnexion(u); } catch (err) { panne(messageErreur(err) || "Une erreur est survenue. Rechargez la page."); }
  };
  return { montrer, montrerConnexion, panne, demarrer };
}

// ---------------------------------------------------------------- « Mon espace »
function espaceMembre() {
  const ui = preparerEspace(async (u) => charger(u));
  const formulaire = zoneEspace.querySelector("#profil");
  const erreurProfil = formulaire.querySelector(".erreur-formulaire");
  const boutonProfil = formulaire.querySelector('[type="submit"]');
  const annuler = formulaire.querySelector('[data-action="annuler-profil"]');
  let profil = null;
  let bureau = false;

  async function charger(u) {
    [profil, bureau] = await Promise.all([lireProfil(u), estBureau(u)]);
    ecrireCache(cacheDepuis(u, profil, bureau));
    if (!profil) ouvrirProfil(u);
    else await tableau(u);
  }

  function ouvrirProfil(u) {
    const c = lireCache();
    remplirAvatar(formulaire.querySelector("[data-avatar]"), c);
    formulaire.querySelector("[data-profil-titre]").textContent =
      profil ? "Modifier mon profil" : `Bienvenue${prenom(u.displayName) ? `, ${prenom(u.displayName)}` : ""} !`;
    formulaire.querySelector("[data-profil-sous]").textContent =
      profil ? "Mettez à jour vos informations." : "Complétez votre profil : 20 secondes, une seule fois.";
    formulaire.elements.nom.value = profil?.nom || u.displayName || "";
    formulaire.elements.whatsapp.value = profil?.whatsapp || "";
    formulaire.elements.ville.value = profil?.ville || "";
    formulaire.querySelectorAll('[name="interets"]').forEach((x) => { x.checked = (profil?.interets || []).includes(x.value); });
    formulaire.elements.prevenir.checked = profil ? Boolean(profil.prevenir) : false;
    formulaire.classList.remove("verifie");
    erreurProfil.hidden = true;
    annuler.hidden = !profil;
    ui.montrer("profil");
  }

  formulaire.addEventListener("input", () => { if (!erreurProfil.hidden && formulaire.checkValidity()) erreurProfil.hidden = true; });
  formulaire.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const u = fb.auth.currentUser;
    if (!u) { ui.montrerConnexion(); return; }
    formulaire.classList.add("verifie");
    if (!formulaire.checkValidity()) {
      erreurProfil.textContent = "Merci d’indiquer votre nom et votre numéro WhatsApp.";
      erreurProfil.hidden = false;
      formulaire.querySelector(":invalid")?.focus();
      return;
    }
    const d = new FormData(formulaire);
    const texte = (n, max) => String(d.get(n) || "").trim().slice(0, max);
    const donnees = {
      nom: texte("nom", 80), email: (u.email || "").slice(0, 120), photo: (u.photoURL || "").slice(0, 500),
      whatsapp: texte("whatsapp", 25), ville: texte("ville", 80),
      interets: d.getAll("interets").filter((x) => R.interets.includes(x)).slice(0, 6),
      prevenir: d.get("prevenir") === "on", maj: fb.F.serverTimestamp(),
    };
    if (!profil) donnees.cree = fb.F.serverTimestamp();
    const libelle = boutonProfil.textContent;
    boutonProfil.disabled = true;
    boutonProfil.textContent = "Enregistrement…";
    try {
      await fb.F.setDoc(docMembre(u.uid), donnees, { merge: true });
      profil = await lireProfil(u);
      ecrireCache(cacheDepuis(u, profil, bureau));
      await tableau(u);
      zoneEspace.querySelector("[data-bonjour]").focus({ preventScroll: true });
      window.scrollTo({ top: zoneEspace.offsetTop - 90, behavior: "smooth" });
    } catch (err) {
      erreurProfil.textContent = messageErreur(err) || "L’enregistrement n’a pas abouti. Réessayez.";
      erreurProfil.hidden = false;
    } finally {
      boutonProfil.disabled = false;
      boutonProfil.textContent = libelle;
    }
  });
  annuler.addEventListener("click", () => tableau(fb.auth.currentUser));
  zoneEspace.querySelector('[data-action="modifier-profil"]').addEventListener("click", () => {
    ouvrirProfil(fb.auth.currentUser);
    window.scrollTo({ top: zoneEspace.offsetTop - 90, behavior: "smooth" });
  });

  async function tableau(u) {
    const c = lireCache();
    remplirAvatar(zoneEspace.querySelector('[data-etat="tableau"] [data-avatar]'), c);
    zoneEspace.querySelector("[data-bonjour]").textContent = `Bonjour${prenom(profil.nom) ? ` ${prenom(profil.nom)}` : ""} !`;
    zoneEspace.querySelector("[data-details]").textContent =
      [u.email, profil.ville, profil.cree ? `membre depuis le ${dateFr(profil.cree)}` : ""].filter(Boolean).join(" · ");
    const tags = zoneEspace.querySelector("[data-interets]");
    tags.replaceChildren(...(profil.interets || []).map((t) => el("span", "etiquette", t)));
    const prev = zoneEspace.querySelector("[data-prevenir]");
    prev.classList.toggle("oui", Boolean(profil.prevenir));
    prev.textContent = profil.prevenir
      ? "✓ Vous serez prévenu(e) sur WhatsApp des castings, lives et activités."
      : "Vous ne recevez pas nos annonces. Vous pouvez l’activer dans votre profil.";
    zoneEspace.querySelector("[data-bureau]").hidden = !bureau;
    ui.montrer("tableau");
    await mesDemandes(u);
  }

  async function mesDemandes(u) {
    const liste = zoneEspace.querySelector("[data-demandes]");
    const vide = zoneEspace.querySelector("[data-demandes-vide]");
    try {
      const r = await fb.F.getDocs(fb.F.query(fb.F.collection(fb.db, "demandes"), fb.F.where("uid", "==", u.uid)));
      const demandes = r.docs.map((x) => x.data()).sort((a, b) => quand(b.cree) - quand(a.cree));
      liste.replaceChildren(...demandes.map(ficheDemande));
      vide.hidden = demandes.length > 0;
    } catch {
      liste.replaceChildren();
      vide.textContent = "Impossible d’afficher vos demandes pour le moment.";
      vide.hidden = false;
    }
  }

  // Suppression du compte : Google redemande le compte (sécurité), puis tout est effacé
  const dialogue = zoneEspace.querySelector("#confirmer-suppression");
  const erreurSuppr = dialogue.querySelector("[data-erreur-suppression]");
  const confirmer = dialogue.querySelector('[data-action="confirmer-suppression"]');
  zoneEspace.querySelector('[data-action="supprimer"]').addEventListener("click", () => {
    erreurSuppr.hidden = true;
    dialogue.showModal();
  });
  dialogue.querySelector('[data-action="fermer"]').addEventListener("click", () => dialogue.close());
  dialogue.addEventListener("click", (e) => { if (e.target === dialogue) dialogue.close(); });
  confirmer.addEventListener("click", async () => {
    const u = fb.auth.currentUser;
    if (!u) return;
    erreurSuppr.hidden = true;
    const libelle = confirmer.textContent;
    try {
      await fb.Au.reauthenticateWithPopup(u, fournisseurGoogle(u.email || ""));
      confirmer.disabled = true;
      confirmer.textContent = "Suppression…";
      const r = await fb.F.getDocs(fb.F.query(fb.F.collection(fb.db, "demandes"), fb.F.where("uid", "==", u.uid)));
      await Promise.all(r.docs.map((x) => fb.F.deleteDoc(x.ref)));
      await fb.F.deleteDoc(docMembre(u.uid));
      await fb.Au.deleteUser(u);
      ecrireCache(null);
      profil = null;
      dialogue.close();
      ui.montrerConnexion();
      const note = zoneEspace.querySelector("[data-erreur]");
      note.textContent = "Votre compte et vos informations ont été supprimés.";
      note.classList.add("succes");
      note.hidden = false;
    } catch (err) {
      const m = messageErreur(err);
      erreurSuppr.textContent = m;
      erreurSuppr.hidden = !m;
    } finally {
      confirmer.disabled = false;
      confirmer.textContent = libelle;
    }
  });

  ui.demarrer();
}

function ficheDemande(d) {
  const li = el("li");
  const details = el("details");
  const resume = el("summary");
  resume.append(el("span", "etiquette forte", TYPES[d.type] || "Demande"));
  if (d.nomAffiche) resume.append(el("b", "", d.nomAffiche));
  resume.append(el("span", "note", [dateFr(d.cree, true), d.canal === "email" ? "par e-mail" : "par WhatsApp"].filter(Boolean).join(" · ")));
  details.append(resume, el("pre", "message", sansGras(d.message)));
  li.append(details);
  return li;
}

// ---------------------------------------------------------------- « Espace bureau »
function espaceBureau() {
  const ui = preparerEspace(async (u) => charger(u));
  let membres = [];
  let demandes = [];
  let equipe = [];
  let dons = [];
  let erreurDons = "";

  async function charger(u) {
    const bureau = await estBureau(u);
    const ancien = lireCache();
    if (!ancien || ancien.uid !== u.uid) {
      let profil = null;
      try { profil = await lireProfil(u); } catch { /* pas de profil : ce n'est pas grave ici */ }
      ecrireCache(cacheDepuis(u, profil, bureau));
    } else {
      ecrireCache({ ...ancien, bureau });
    }
    if (!bureau) {
      zoneEspace.querySelector("[data-refus]").textContent =
        `Vous êtes connecté(e) avec ${u.email || "ce compte"}. Cet espace est réservé aux membres du bureau d’Éveil Visuel.`;
      ui.montrer("refuse");
      return;
    }
    const F = fb.F;
    const [rm, rd, re] = await Promise.all([
      F.getDocs(F.collection(fb.db, "membres")),
      F.getDocs(F.query(F.collection(fb.db, "demandes"), F.orderBy("cree", "desc"), F.limit(1000))),
      F.getDocs(F.collection(fb.db, "bureau")),
    ]);
    membres = rm.docs.map((x) => ({ uid: x.id, ...x.data() })).sort((a, b) => quand(b.cree) - quand(a.cree));
    demandes = rd.docs.map((x) => ({ id: x.id, ref: x.ref, ...x.data() }));
    equipe = re.docs.map((x) => x.id);
    ui.montrer("tableau");
    afficherChiffres();
    afficherMembres();
    afficherDemandes();
    afficherEquipe();
    chargerDons();   // à part : sans les nouvelles règles Firestore, le reste de l'espace marche quand même
    chargerVisites();
  }

  const afficherChiffres = () => {
    zoneEspace.querySelector('[data-n="membres"]').textContent = membres.length;
    zoneEspace.querySelector('[data-n="prevenir"]').textContent = membres.filter((m) => m.prevenir).length;
    zoneEspace.querySelector('[data-n="demandes"]').textContent = demandes.length;
  };

  // Onglets
  const onglets = [...zoneEspace.querySelectorAll("[data-onglet]")];
  onglets.forEach((o) => o.addEventListener("click", () => onglets.forEach((x) => {
    x.setAttribute("aria-selected", String(x === o));
    document.getElementById(x.getAttribute("aria-controls")).hidden = x !== o;
  })));

  // Inscrits
  const recherche = zoneEspace.querySelector("[data-recherche]");
  const filtreInteret = zoneEspace.querySelector("[data-filtre-interet]");
  const filtrePrevenir = zoneEspace.querySelector("[data-filtre-prevenir]");
  const sansAccents = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const membresFiltres = () => {
    const q = sansAccents(recherche.value.trim());
    return membres.filter((m) => (!q || sansAccents([m.nom, m.ville, m.email, m.whatsapp].join(" ")).includes(q))
      && (!filtreInteret.value || (m.interets || []).includes(filtreInteret.value))
      && (!filtrePrevenir.checked || m.prevenir));
  };
  function afficherMembres() {
    const liste = membresFiltres();
    zoneEspace.querySelector("[data-compte-membres]").textContent =
      `${liste.length} inscrit${liste.length > 1 ? "s" : ""}${liste.length !== membres.length ? ` sur ${membres.length}` : ""}`;
    zoneEspace.querySelector("[data-liste-membres]").replaceChildren(...liste.map((m) => {
      const li = el("li", "fiche");
      const avatar = el("span", "avatar");
      remplirAvatar(avatar, { nom: m.nom, photo: m.photo });
      const texte = el("div", "fiche-texte");
      texte.append(el("h3", "", m.nom || "Sans nom"),
        el("p", "note", [m.ville, m.cree ? `inscrit(e) le ${dateFr(m.cree)}` : ""].filter(Boolean).join(" · ")));
      if ((m.interets || []).length) {
        const tags = el("div", "etiquettes");
        tags.append(...m.interets.map((t) => el("span", "etiquette", t)));
        texte.append(tags);
      }
      const actions = el("div", "fiche-actions");
      if (m.prevenir) actions.append(el("span", "badge-prevenir", "À prévenir"));
      const wa = lienWhatsapp(m.whatsapp);
      if (wa) {
        const a = el("a", "btn btn-primaire btn-petit", `WhatsApp ${m.whatsapp}`);
        a.href = wa; a.target = "_blank"; a.rel = "noopener";
        actions.append(a);
      }
      if (m.email) {
        const a = el("a", "lien", "E-mail");
        a.href = `mailto:${m.email}`;
        actions.append(a);
      }
      li.append(avatar, texte, actions);
      return li;
    }));
  }
  [recherche, filtreInteret, filtrePrevenir].forEach((x) => x.addEventListener("input", afficherMembres));

  // Demandes
  const filtreType = zoneEspace.querySelector("[data-filtre-type]");
  const typeChoisi = () => filtreType.querySelector("input:checked")?.value || "";
  function afficherDemandes() {
    const parUid = Object.fromEntries(membres.map((m) => [m.uid, m]));
    const liste = demandes.filter((d) => !typeChoisi() || d.type === typeChoisi());
    zoneEspace.querySelector("[data-compte-demandes]").textContent =
      `${liste.length} demande${liste.length > 1 ? "s" : ""}`;
    zoneEspace.querySelector("[data-liste-demandes]").replaceChildren(...liste.map((d) => {
      const li = ficheDemande({ ...d, nomAffiche: d.nom || parUid[d.uid]?.nom || "" });
      const boutons = el("div", "boutons");
      const wa = lienWhatsapp(parUid[d.uid]?.whatsapp);
      if (wa) {
        const a = el("a", "btn btn-primaire btn-petit", "Répondre sur WhatsApp");
        a.href = wa; a.target = "_blank"; a.rel = "noopener";
        boutons.append(a);
      }
      const copier = el("button", "btn btn-verre btn-petit", "Copier");
      copier.type = "button";
      copier.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(d.message || ""); copier.textContent = "Copié ✓"; } catch { copier.textContent = "Sélectionnez le texte"; }
        setTimeout(() => { copier.textContent = "Copier"; }, 2000);
      });
      const suppr = el("button", "lien danger", "Supprimer");
      suppr.type = "button";
      suppr.addEventListener("click", async () => {
        if (!window.confirm("Supprimer définitivement cette demande ?")) return;
        try {
          await fb.F.deleteDoc(d.ref);
          demandes = demandes.filter((x) => x.id !== d.id);
          afficherChiffres();
          afficherDemandes();
        } catch (err) { window.alert(messageErreur(err) || "La suppression n’a pas abouti."); }
      });
      boutons.append(copier, suppr);
      li.querySelector("details").append(boutons);
      return li;
    }));
  }
  filtreType.addEventListener("change", afficherDemandes);

  // Visites : compteurs anonymes, un document par jour (visites/AAAA-MM-JJ) écrit par main.js
  const LIBELLES_VISITES = R.visites || {};
  async function chargerVisites() {
    const erreur = zoneEspace.querySelector("[data-erreur-visites]");
    try {
      // Un seul document par jour : on lit tout et on trie ici. Trier par identifiant à l'envers dans la requête
      // demanderait un index Firestore (erreur « failed-precondition »).
      const r = await fb.F.getDocs(fb.F.collection(fb.db, "visites"));
      afficherVisites(r.docs.map((x) => ({ jour: x.id, ...x.data() })).sort((a, b) => (a.jour < b.jour ? 1 : -1)).slice(0, 400));
      erreur.hidden = true;
    } catch (err) {
      erreur.textContent = err?.code === "permission-denied"
        ? "Les visites ne peuvent pas encore s’afficher : les règles Firestore doivent être publiées (publier_regles.py)."
        : (messageErreur(err) || "Les visites n’ont pas pu être chargées.");
      erreur.hidden = false;
    }
  }
  function afficherVisites(jours) {
    const jourIso = (recul) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - recul); return d.toISOString().slice(0, 10); };
    const nb = (n) => Number(n || 0).toLocaleString("fr-FR").replace(/\s/g, " ");
    const somme = (liste, cle) => liste.reduce((s, j) => s + (Number(j[cle]) || 0), 0);
    const j7 = jours.filter((j) => j.jour >= jourIso(6));
    const j30 = jours.filter((j) => j.jour >= jourIso(29));
    zoneEspace.querySelector('[data-visites="jour"]').textContent = nb(somme(jours.filter((j) => j.jour === jourIso(0)), "visites"));
    zoneEspace.querySelector('[data-visites="semaine"]').textContent = nb(somme(j7, "visites"));
    zoneEspace.querySelector('[data-visites="mois"]').textContent = nb(somme(j30, "visites"));
    const parJour = Object.fromEntries(jours.map((j) => [j.jour, Number(j.visites) || 0]));
    const trente = Array.from({ length: 30 }, (_, k) => jourIso(29 - k));
    const max = Math.max(1, ...trente.map((d) => parJour[d] || 0));
    zoneEspace.querySelector("[data-courbe-visites]").replaceChildren(...trente.map((d) => {
      const barre = el("span", "barre");
      barre.style.setProperty("--h", `${((parJour[d] || 0) / max) * 100}%`);
      barre.title = `${d.split("-").reverse().join("/")} : ${parJour[d] || 0} visite${(parJour[d] || 0) > 1 ? "s" : ""}`;
      return barre;
    }));
    ["p", "s", "d"].forEach((prefixe) => {
      const totaux = {};
      j30.forEach((j) => Object.entries(j).forEach(([k, v]) => {
        if (k.startsWith(`${prefixe}_`)) totaux[k] = (totaux[k] || 0) + (Number(v) || 0);
      }));
      const rangs = Object.entries(totaux).sort((a, b) => b[1] - a[1]).slice(0, 8);
      const haut = Math.max(1, ...rangs.map((r) => r[1]));
      zoneEspace.querySelector(`[data-rep="${prefixe}"]`).replaceChildren(...(rangs.length ? rangs.map(([k, v]) => {
        const li = el("li");
        li.style.setProperty("--l", `${(v / haut) * 100}%`);
        li.append(el("span", "", LIBELLES_VISITES[k] || k.slice(2)), el("b", "", nb(v)));
        return li;
      }) : [el("li", "vide", "Pas encore de données")]));
    });
    const premier = jours.length ? jours[jours.length - 1].jour.split("-").reverse().join("/") : "";
    zoneEspace.querySelector("[data-visites-depuis]").textContent = premier ? `Données depuis le ${premier}.` : "";
  }

  // Dons (avis envoyés par la page Don : anonymes ou avec nom)
  const MOYENS_DON = { orange: "Orange Money", wave: "Wave", whatsapp: "WhatsApp", email: "e-mail" };
  const NATURES_DON = { Argent: "De l’argent", Matériel: "Du matériel", Autre: "Autre chose" };
  const fcfa = (n) => `${Number(n || 0).toLocaleString("fr-FR").replace(/\s/g, " ")} F`;
  const filtreDon = zoneEspace.querySelector("[data-filtre-don]");
  const typeDon = () => filtreDon.querySelector("input:checked")?.value || "";
  const donsFiltres = () => dons.filter((d) => !typeDon() || d.type === typeDon());
  async function chargerDons() {
    try {
      const r = await fb.F.getDocs(fb.F.query(fb.F.collection(fb.db, "dons"), fb.F.orderBy("cree", "desc"), fb.F.limit(1000)));
      dons = r.docs.map((x) => ({ id: x.id, ref: x.ref, ...x.data() }));
      erreurDons = "";
    } catch (err) {
      erreurDons = err?.code === "permission-denied"
        ? "Les dons ne peuvent pas encore s’afficher : collez les nouvelles règles Firestore (fichier firestore.rules) dans la console Firebase, puis rechargez la page."
        : (messageErreur(err) || "Les dons n’ont pas pu être chargés.");
    }
    afficherDons();
  }
  function afficherDons() {
    const erreur = zoneEspace.querySelector("[data-erreur-dons]");
    erreur.textContent = erreurDons;
    erreur.hidden = !erreurDons;
    const debutMois = new Date();
    debutMois.setDate(1);
    debutMois.setHours(0, 0, 0, 0);
    const somme = (l) => l.reduce((s, d) => s + (Number(d.montant) || 0), 0);
    zoneEspace.querySelector('[data-total="mois"]').textContent = fcfa(somme(dons.filter((d) => quand(d.cree) >= debutMois.getTime())));
    zoneEspace.querySelector('[data-total="tout"]').textContent = fcfa(somme(dons));
    zoneEspace.querySelector('[data-total="nombre"]').textContent = dons.length;
    const liste = donsFiltres();
    zoneEspace.querySelector("[data-compte-dons]").textContent = `${liste.length} don${liste.length > 1 ? "s" : ""}`;
    zoneEspace.querySelector("[data-liste-dons]").replaceChildren(...liste.map((d) => {
      const li = el("li");
      const details = el("details");
      const resume = el("summary");
      const anonyme = d.type === "anonyme";
      resume.append(el("span", "etiquette forte", anonyme ? "Anonyme" : "Avec nom"));
      resume.append(el("b", "", d.montant ? fcfa(d.montant) : (anonyme ? "Montant non indiqué" : NATURES_DON[d.nature] || "Don")));
      if (!anonyme && d.nom) resume.append(el("span", "", d.nom));
      resume.append(el("span", "note", [dateFr(d.cree, true), MOYENS_DON[d.moyen] || d.moyen].filter(Boolean).join(" · ")));
      const lignes = anonyme
        ? [`Don confirmé sur le site par la personne, envoyé par ${MOYENS_DON[d.moyen] || d.moyen}.`,
          ...(d.reference ? [`Référence de la transaction : ${d.reference}`] : []),
          `À vérifier : le SMS ${MOYENS_DON[d.moyen] || ""} de ${d.montant ? fcfa(d.montant) : "ce montant"} reçu par la trésorerie.`]
        : [`Nom : ${d.nom || ""}`, `Téléphone : ${d.telephone || ""}`, `Don proposé : ${NATURES_DON[d.nature] || d.nature || ""}`,
          ...(d.montant ? [`Montant envisagé : ${fcfa(d.montant)}`] : []),
          ...(d.description ? [`Description : ${d.description}`] : []),
          ...(d.message ? ["", d.message] : []),
          "", `Envoyé par ${d.moyen === "email" ? "e-mail" : "WhatsApp"}.`];
      details.append(resume, el("pre", "message", lignes.join("\n")));
      const boutons = el("div", "boutons");
      const wa = !anonyme && lienWhatsapp(d.telephone);
      if (wa) {
        const a = el("a", "btn btn-primaire btn-petit", "Répondre sur WhatsApp");
        a.href = wa; a.target = "_blank"; a.rel = "noopener";
        boutons.append(a);
      }
      const suppr = el("button", "lien danger", "Supprimer");
      suppr.type = "button";
      suppr.addEventListener("click", async () => {
        if (!window.confirm("Supprimer définitivement ce don de la liste ?")) return;
        try {
          await fb.F.deleteDoc(d.ref);
          dons = dons.filter((x) => x.id !== d.id);
          afficherDons();
        } catch (err) { window.alert(messageErreur(err) || "La suppression n’a pas abouti."); }
      });
      boutons.append(suppr);
      details.append(boutons);
      li.append(details);
      return li;
    }));
  }
  filtreDon.addEventListener("change", afficherDons);

  // Membres du bureau
  const erreurEquipe = zoneEspace.querySelector("[data-erreur-equipe]");
  function afficherEquipe() {
    const tous = [R.bureau, ...equipe.filter((x) => x !== R.bureau)];
    zoneEspace.querySelector("[data-liste-equipe]").replaceChildren(...tous.map((email) => {
      const li = el("li");
      li.append(el("span", "", email));
      if (email === R.bureau) {
        li.append(el("span", "note", "compte principal"));
      } else {
        const b = el("button", "lien danger", "Retirer");
        b.type = "button";
        b.addEventListener("click", async () => {
          if (!window.confirm(`Retirer l’accès au bureau pour ${email} ?`)) return;
          try {
            await fb.F.deleteDoc(fb.F.doc(fb.db, "bureau", email));
            equipe = equipe.filter((x) => x !== email);
            afficherEquipe();
          } catch (err) { window.alert(messageErreur(err) || "Le retrait n’a pas abouti."); }
        });
        li.append(b);
      }
      return li;
    }));
  }
  zoneEspace.querySelector("[data-ajout-equipe]").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const champ = ev.currentTarget.elements.email;
    const email = champ.value.trim().toLowerCase();
    erreurEquipe.hidden = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      erreurEquipe.textContent = "Saisissez une adresse e-mail valide.";
      erreurEquipe.hidden = false;
      return;
    }
    if (email === R.bureau || equipe.includes(email)) { champ.value = ""; return; }
    try {
      await fb.F.setDoc(fb.F.doc(fb.db, "bureau", email), { ajoutePar: fb.auth.currentUser.email || "", cree: fb.F.serverTimestamp() });
      equipe.push(email);
      champ.value = "";
      afficherEquipe();
    } catch (err) {
      erreurEquipe.textContent = messageErreur(err) || "L’ajout n’a pas abouti.";
      erreurEquipe.hidden = false;
    }
  });

  // Téléchargement pour Excel (séparateur « ; », accents conservés)
  const cellule = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;   // jamais de formule venant d'un formulaire
    return `"${s.replace(/"/g, '""')}"`;
  };
  // Numéro gardé tel quel dans Excel (sinon « +226… » devient une formule ou un nombre)
  const celluleTel = (t) => {
    const s = String(t || "").replace(/[^\d+ ]/g, "").trim();
    return s ? `"=""${s}"""` : '""';
  };
  const telecharger = (nom, entetes, lignes) => {
    const texte = "﻿" + [entetes.map(cellule).join(";"), ...lignes.map((l) => l.join(";"))].join("\r\n");
    const url = URL.createObjectURL(new Blob([texte], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: nom });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const jour = () => new Date().toISOString().slice(0, 10);
  zoneEspace.querySelector('[data-action="exporter-membres"]').addEventListener("click", () => {
    telecharger(`Inscrits Éveil Visuel ${jour()}.csv`,
      ["Nom", "WhatsApp", "Ville", "E-mail", "Centres d’intérêt", "À prévenir", "Inscrit le"],
      membresFiltres().map((m) => [cellule(m.nom), celluleTel(m.whatsapp), cellule(m.ville), cellule(m.email),
        cellule((m.interets || []).join(", ")), cellule(m.prevenir ? "Oui" : "Non"), cellule(dateFr(m.cree))]));
  });
  zoneEspace.querySelector('[data-action="exporter-demandes"]').addEventListener("click", () => {
    const parUid = Object.fromEntries(membres.map((m) => [m.uid, m]));
    telecharger(`Demandes Éveil Visuel ${jour()}.csv`,
      ["Date", "Type", "Nom", "WhatsApp", "Envoyée par", "Message"],
      demandes.filter((d) => !typeChoisi() || d.type === typeChoisi()).map((d) => [
        cellule(dateFr(d.cree, true)), cellule(TYPES[d.type] || d.type), cellule(d.nom || parUid[d.uid]?.nom),
        celluleTel(parUid[d.uid]?.whatsapp), cellule(d.canal === "email" ? "E-mail" : "WhatsApp"), cellule(sansGras(d.message))]));
  });
  zoneEspace.querySelector('[data-action="exporter-dons"]').addEventListener("click", () => {
    telecharger(`Dons Éveil Visuel ${jour()}.csv`,
      ["Date", "Type", "Moyen", "Montant (FCFA)", "Référence", "Nom", "Téléphone", "Don proposé", "Description", "Message"],
      donsFiltres().map((d) => [cellule(dateFr(d.cree, true)), cellule(d.type === "anonyme" ? "Anonyme" : "Avec nom"),
        cellule(MOYENS_DON[d.moyen] || d.moyen), cellule(d.montant || ""), cellule(d.reference), cellule(d.nom), celluleTel(d.telephone),
        cellule(NATURES_DON[d.nature] || d.nature), cellule(d.description), cellule(d.message)]));
  });

  ui.demarrer();
}

// ---------------------------------------------------------------- démarrage
const cache = lireCache();
ecrireCache(cache);
preremplir(cache);
if (zoneEspace?.dataset.espace === "membre") espaceMembre();
else if (zoneEspace?.dataset.espace === "bureau") espaceBureau();
else if (cache && document.querySelector("form.formulaire-wa")) {
  // Page avec formulaire et personne connectée : Firebase se prépare en arrière-plan pour garder la copie des demandes
  const preparer = () => firebase().then(() => { if (!fb.auth.currentUser) ecrireCache(null); }).catch(() => {});
  ("requestIdleCallback" in window) ? requestIdleCallback(preparer, { timeout: 3000 }) : setTimeout(preparer, 1500);
}
