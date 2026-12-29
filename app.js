// ===== À MODIFIER =====
const NUMERO = "2250000000000"; // numéro WhatsApp : 225 + 10 chiffres
const PRODUITS = [
  {id:"classique", nom:"Sac Classique", prix:15000}, // prix provisoires
  {id:"souple", nom:"Sac Souple", prix:12000}
];
const COULEURS = {noir:"#181512", orange:"#e8751a", marron:"#6b4226", sable:"#d8c3a0"};
const COMMUNES = ["Abobo","Adjamé","Anyama","Attécoubé","Bingerville","Cocody","Koumassi","Marcory","Plateau","Port-Bouët","Songon","Treichville","Yopougon"];
// ======================

const $ = s => document.querySelector(s);
const fcfa = n => n.toLocaleString("fr-FR") + " FCFA";

function lire(){
  try {
    const p = JSON.parse(localStorage.getItem("bigshop")) || [];
    return p.filter(l => PRODUITS.some(x => x.id === l.id) && COULEURS[l.couleur] && l.qte > 0);
  } catch(e) { return []; }
}
let panier = lire();

function sauver(){
  localStorage.setItem("bigshop", JSON.stringify(panier));
  compter();
}
function compter(){
  $("#compteur").textContent = panier.reduce((t,l) => t + l.qte, 0);
}

// Dessin provisoire si la photo n'existe pas encore
function dessin(c){
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M65 80V60a35 35 0 0 1 70 0v20" fill="none" stroke="${COULEURS[c]}" stroke-width="10"/><path d="M40 75h120l12 100H28z" fill="${COULEURS[c]}"/></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
function photo(img, id, c){
  img.onerror = () => { img.onerror = null; img.src = dessin(c); };
  img.src = `img/${id}-${c}.jpg`;
}

// Page d'accueil
if ($("#produits")) {
  PRODUITS.forEach(p => {
    let choix = "noir";
    const carte = document.createElement("article");
    carte.className = "carte anim";
    carte.innerHTML = `<img alt="${p.nom}"><h3>${p.nom}</h3><p>${fcfa(p.prix)}</p>
      <div class="couleurs">${Object.keys(COULEURS).map(c =>
        `<button data-c="${c}" style="background:${COULEURS[c]}" aria-label="${c}"></button>`).join("")}</div>
      <button class="btn">Ajouter au panier</button>`;
    const img = carte.querySelector("img");
    const boutons = carte.querySelectorAll("[data-c]");
    function choisir(c){
      choix = c;
      photo(img, p.id, c);
      boutons.forEach(b => b.classList.toggle("actif", b.dataset.c === c));
    }
    boutons.forEach(b => b.onclick = () => choisir(b.dataset.c));
    carte.querySelector(".btn").onclick = e => {
      const l = panier.find(x => x.id === p.id && x.couleur === choix);
      if (l) l.qte++; else panier.push({id:p.id, couleur:choix, qte:1});
      sauver();
      e.target.textContent = "Ajouté ✓";
      setTimeout(() => e.target.textContent = "Ajouter au panier", 1200);
    };
    choisir("noir");
    $("#produits").appendChild(carte);
  });
}

// Page panier
function total(){
  return panier.reduce((t,l) => t + PRODUITS.find(p => p.id === l.id).prix * l.qte, 0);
}
function afficher(){
  const zone = $("#lignes");
  zone.innerHTML = panier.length ? "" : "<p>Votre panier est vide.</p>";
  panier.forEach((l,i) => {
    const p = PRODUITS.find(x => x.id === l.id);
    const div = document.createElement("div");
    div.className = "ligne";
    div.innerHTML = `<span>${p.nom} (${l.couleur})<br>${fcfa(p.prix * l.qte)}</span>
      <span><button>−</button> ${l.qte} <button>+</button></span>`;
    const [moins, plus] = div.querySelectorAll("button");
    moins.onclick = () => { if (--l.qte < 1) panier.splice(i,1); sauver(); afficher(); };
    plus.onclick = () => { l.qte++; sauver(); afficher(); };
    zone.appendChild(div);
  });
  $("#total").textContent = fcfa(total());
}

if ($("#commande")) {
  COMMUNES.forEach(c => $("#commune").add(new Option(c, c)));
  afficher();
  $("#commande").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const tel = f.get("tel").replace(/\s/g, "");
    if (!panier.length) return alert("Votre panier est vide.");
    if (!/^\d{10}$/.test(tel)) return alert("Le numéro doit contenir 10 chiffres.");
    if (NUMERO === "2250000000000") return alert("Numéro WhatsApp de la boutique à configurer.");
    const articles = panier.map(l => `- ${l.qte} x ${PRODUITS.find(p => p.id === l.id).nom} (${l.couleur})`).join("\n");
    const msg = `Bonjour Big Shop, je commande :\n${articles}\nTotal : ${fcfa(total())} (hors livraison)\n\nNom : ${f.get("nom")}\nTéléphone : ${tel}\nCommune : ${f.get("commune")}\nRepère : ${f.get("repere")}\nPaiement : ${f.get("paiement")}`;
    location.href = `https://wa.me/${NUMERO}?text=${encodeURIComponent(msg)}`;
  };
}

compter();

// Animation au défilement
if ("IntersectionObserver" in window) {
  document.documentElement.classList.add("js");
  const obs = new IntersectionObserver(list => list.forEach(x => {
    if (x.isIntersecting) { x.target.classList.add("visible"); obs.unobserve(x.target); }
  }), {threshold:0.1});
  document.querySelectorAll(".anim").forEach(el => obs.observe(el));
}
