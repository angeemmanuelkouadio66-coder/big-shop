const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const COMMUNES = ["Abobo","Adjamé","Anyama","Attécoubé","Bingerville","Cocody","Koumassi","Marcory","Plateau","Port-Bouët","Songon","Treichville","Yopougon"];
const $ = s => document.querySelector(s);
const fcfa = n => n.toLocaleString("fr-FR") + " FCFA";
function lire(cle){
  try { const v = JSON.parse(localStorage.getItem(cle)); return Array.isArray(v) ? v : []; }
  catch(e) { return []; }
}
let panier = lire("bigshop"), favoris = lire("bigshop-fav"), produits = [], seulFav = false;
const trouver = l => produits.find(p => p.id === l.id);
const total = () => panier.reduce((t,l) => t + trouver(l).prix * l.qte, 0);

document.documentElement.classList.add("js");
const obs = new IntersectionObserver(liste => liste.forEach(x => {
  if (x.isIntersecting) { x.target.classList.add("visible"); obs.unobserve(x.target); }
}));
const animer = () => document.querySelectorAll(".anim:not(.visible)").forEach(el => obs.observe(el));

function compter(){
  $("#compteur").textContent = panier.reduce((t,l) => t + l.qte, 0);
  if ($("#nbfav")) $("#nbfav").textContent = favoris.length;
}
function sauver(){
  localStorage.setItem("bigshop", JSON.stringify(panier));
  localStorage.setItem("bigshop-fav", JSON.stringify(favoris));
  compter();
}

function afficherProduits(){
  const zone = $("#produits");
  const liste = produits.filter(p => !seulFav || favoris.includes(p.id));
  zone.innerHTML = liste.length ? "" : "<p>Aucun produit à afficher.</p>";
  liste.forEach(p => {
    const carte = document.createElement("article");
    carte.className = "carte anim";
    carte.innerHTML = `<img><button class="coeur" aria-label="Favori"><svg viewBox="0 0 24 24"><path d="M12 21C5 15 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 12 19 15 12 21z"/></svg></button>
      <h3></h3><p>${fcfa(p.prix)}</p><div class="couleurs"></div><button class="btn">Ajouter au panier</button>`;
    carte.querySelector("h3").textContent = p.nom;
    const img = carte.querySelector("img"), coeur = carte.querySelector(".coeur");
    let choix;
    const boutons = p.couleurs.map(c => {
      const b = document.createElement("button");
      b.style.background = c.hex;
      b.title = c.nom;
      b.onclick = () => {
        choix = c.nom; img.src = c.photo; img.alt = `${p.nom} ${c.nom}`;
        boutons.forEach(x => x.classList.toggle("actif", x === b));
      };
      carte.querySelector(".couleurs").appendChild(b);
      return b;
    });
    boutons[0].click();
    coeur.classList.toggle("actif", favoris.includes(p.id));
    coeur.onclick = () => {
      favoris = favoris.includes(p.id) ? favoris.filter(i => i !== p.id) : [...favoris, p.id];
      sauver();
      coeur.classList.toggle("actif");
      if (seulFav) { afficherProduits(); animer(); }
    };
    carte.querySelector(".btn").onclick = e => {
      const l = panier.find(x => x.id === p.id && x.couleur === choix);
      if (l) l.qte++; else panier.push({id:p.id, couleur:choix, qte:1});
      sauver();
      e.target.textContent = "Ajouté";
      setTimeout(() => e.target.textContent = "Ajouter au panier", 1200);
    };
    zone.appendChild(carte);
  });
}

function afficherPanier(){
  const zone = $("#lignes");
  zone.innerHTML = panier.length ? "" : "<p>Votre panier est vide.</p>";
  panier.forEach((l,i) => {
    const p = trouver(l), div = document.createElement("div");
    div.className = "ligne";
    div.innerHTML = `<span></span><span><button>−</button> ${l.qte} <button>+</button></span>`;
    div.querySelector("span").textContent = `${p.nom} (${l.couleur}) : ${fcfa(p.prix * l.qte)}`;
    const [moins, plus] = div.querySelectorAll("button");
    moins.onclick = () => { if (--l.qte < 1) panier.splice(i,1); sauver(); afficherPanier(); };
    plus.onclick = () => { l.qte++; sauver(); afficherPanier(); };
    zone.appendChild(div);
  });
  $("#total").textContent = fcfa(total());
}

if ($("#commande")) {
  COMMUNES.forEach(c => $("#commune").add(new Option(c, c)));
  $("#commande").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target), tel = f.get("tel").replace(/\s/g, "");
    if (!produits.length || !panier.length) return alert("Panier vide ou non chargé.");
    if (!/^\d{10}$/.test(tel)) return alert("Le numéro doit contenir 10 chiffres.");
    if (NUMERO === "2250000000000") return alert("Numéro de la boutique à configurer.");
    const articles = panier.map(l => `- ${l.qte} x ${trouver(l).nom} (${l.couleur})`).join("\n");
    const msg = `Bonjour Big Shop, je commande :\n${articles}\nTotal : ${fcfa(total())} (hors livraison)\n\nNom : ${f.get("nom")}\nTéléphone : ${tel}\nCommune : ${f.get("commune")}\nRepère : ${f.get("repere")}\nPaiement : ${f.get("paiement")}`;
    location.href = `https://wa.me/${NUMERO}?text=${encodeURIComponent(msg)}`;
  };
}

if ($("#favoris")) $("#favoris").onclick = () => {
  seulFav = !seulFav; afficherProduits(); animer();
  $("#collection").scrollIntoView();
};

async function demarrer(){
  compter(); animer();
  const {data, error} = await db.from("produits").select("*").order("cree_le", {ascending:false});
  if (error) return alert("Impossible de charger les produits.");
  produits = data;
  panier = panier.filter(l => trouver(l)?.couleurs.some(c => c.nom === l.couleur));
  favoris = favoris.filter(id => produits.some(p => p.id === id));
  sauver();
  if ($("#produits")) afficherProduits();
  if ($("#lignes")) afficherPanier();
  animer();
}
demarrer();
