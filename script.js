"use strict";
// Inserire numeri reali con prefisso internazionale. Se vuoti, WhatsApp apre la scelta dei contatti.
const telefoni = { Samed: "+39 3249544633", Ale: "+39 3898883634" };
const social = { Instagram: "", Facebook: "" }; // URL completi
const servizi = [
  { nome: "Taglio capelli", durata: 30 },
  { nome: "Regolazione barba", durata: 30 },
  { nome: "Taglio e barba", durata: 60 },
];
const giorniAperti = [2, 3, 4, 5, 6]; // domenica = 0
const turni = [
  [9 * 60, 13 * 60],
  [15 * 60, 19 * 60],
]; // minuti da mezzanotte
const nomi = Object.keys(telefoni);
const $ = (s) => document.querySelector(s);
const tutti = (s) => document.querySelectorAll(s);
const menu = $(".hamb"),
  nav = $("nav");
function mostraMenu(aperto) {
  nav.classList.toggle("on", aperto);
  menu.setAttribute("aria-expanded", String(aperto));
  menu.textContent = aperto ? "×" : "☰";
}
menu.onclick = () => mostraMenu(!nav.classList.contains("on"));
nav.onclick = () => mostraMenu(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") mostraMenu(false);
});

function numero(nome) {
  return telefoni[nome].replace(/\D/g, "");
}
function attiva(link, url, testo) {
  link.href = url;
  link.removeAttribute("aria-disabled");
  link.replaceChildren(
    link.querySelector("svg"),
    document.createTextNode(testo),
  );
}
tutti(".profile .contacts a").forEach((a, i) => {
  const nome = nomi[i];
  if (numero(nome)) attiva(a, "tel:+" + numero(nome), telefoni[nome]);
});
tutti(".salonSocial a").forEach((a) => {
  const url = social[a.title];
  if (url && url.startsWith("https://")) attiva(a, url, a.title);
});
$(".demo").hidden = !$('.contacts a[aria-disabled="true"]');
$(".demo").textContent = "I contatti disattivati sono di esempio.";

const dialog = $(".booking-dialog"),
  barbiere = $("#barbiere"),
  servizio = $("#servizio"),
  giorno = $("#giorno"),
  cliente = $("#cliente"),
  prepara = $("#prepara");
nomi.forEach((n) => barbiere.add(new Option(n, n)));
servizi.forEach((s, i) =>
  servizio.add(new Option(s.nome + " · " + s.durata + " min", i)),
);
const orologio = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Rome",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const dataEstesa = new Intl.DateTimeFormat("it-IT", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
function ora(m) {
  return (
    String(Math.floor(m / 60)).padStart(2, "0") +
    ":" +
    String(m % 60).padStart(2, "0")
  );
}
function orari(data) {
  const valori = [],
    adesso = orologio.format(new Date());
  for (const [da, a] of turni) {
    for (let m = da; m + servizi[servizio.value].durata <= a; m += 30) {
      if (data + " " + ora(m) > adesso) valori.push(ora(m));
    }
  }
  return valori;
}
let scelta = "";
function aggiornaPulsante() {
  prepara.disabled =
    !cliente.value.trim() || !scelta || !orari(giorno.value).includes(scelta);
}
function aggiornaOrari() {
  const slot = $(".slots");
  slot.replaceChildren();
  const disponibili = orari(giorno.value);
  scelta = disponibili[0] || "";
  for (const valore of disponibili) {
    const t = document.createElement("button");
    t.type = "button";
    t.textContent = valore;
    t.setAttribute("aria-pressed", String(valore === scelta));
    t.onclick = () => {
      scelta = valore;
      for (const altro of slot.children)
        altro.setAttribute("aria-pressed", String(altro === t));
      aggiornaPulsante();
    };
    slot.append(t);
  }
  if (!slot.children.length)
    slot.textContent = "Nessun orario. Scegli un altro giorno.";
  aggiornaPulsante();
}
function aggiornaGiorni() {
  const prima = giorno.value;
  giorno.replaceChildren();
  const oggi = orologio.format(new Date()).slice(0, 10);
  for (let i = 0; i < 35; i++) {
    const data = new Date(Date.parse(oggi) + 86400000 * i);
    const iso = data.toISOString().slice(0, 10);
    if (giorniAperti.includes(data.getUTCDay()) && orari(iso).length)
      giorno.add(new Option(dataEstesa.format(data), iso));
  }
  if ([...giorno.options].some((o) => o.value === prima)) giorno.value = prima;
  aggiornaOrari();
}
giorno.onchange = aggiornaOrari;
servizio.onchange = aggiornaGiorni;
cliente.oninput = aggiornaPulsante;
function apri(i, s) {
  barbiere.selectedIndex = i;
  servizio.selectedIndex = s;
  cliente.value = "";
  aggiornaGiorni();
  $("#esito-prenotazione").hidden = true;
  $("#whatsapp-fallback").hidden = true;
  dialog.showModal();
  dialog.scrollTop = 0;
  $("#titolo").focus();
}
tutti(".booking-start").forEach((link) =>
  link.addEventListener("click", (e) => {
    e.preventDefault();
    apri(0, 0);
  }),
);
tutti(".person").forEach((p, i) => (p.onclick = () => apri(i, 0)));
tutti(".row").forEach((p, i) => (p.onclick = () => apri(0, i)));
dialog.querySelector(".close").onclick = () => dialog.close();
$("#richiesta").onsubmit = (e) => {
  e.preventDefault();
  if (!cliente.value.trim() || !orari(giorno.value).includes(scelta)) {
    aggiornaGiorni();
    return;
  }
  const testo =
    "Ciao " +
    barbiere.value +
    ", sono " +
    cliente.value.trim() +
    ". Vorrei prenotare da I’Barbiere Colonata. Servizio:" +
    servizi[servizio.value].nome +
    " Quando: " +
    giorno.selectedOptions[0].text +
    " alle " +
    scelta +
    " Mi confermate se è disponibile? Grazie!";
  const num = numero(barbiere.value);
  const url =
    "https://wa.me/" +
    num +
    "?text=" +
    encodeURIComponent(testo);
  const whatsapp = window.open(url, "_blank");
  if (whatsapp) {
    whatsapp.opener = null;
    dialog.close();
  } else {
    $("#esito-prenotazione").textContent =
      "Il browser ha bloccato l’apertura automatica. Usa il pulsante qui sotto.";
    $("#esito-prenotazione").hidden = false;
    const fallback = $("#whatsapp-fallback");
    fallback.href = url;
    fallback.hidden = false;
  }
};

const galleryLightbox = $(".gallery-lightbox");
const galleryImage = galleryLightbox.querySelector("img");
$(".gallery").querySelectorAll(".gallery-item").forEach((item) => {
  item.onclick = () => {
    const image = item.querySelector("img");
    galleryImage.src = image.src;
    galleryImage.alt = image.alt;
    galleryLightbox.showModal();
  };
});
galleryLightbox.querySelector(".close").onclick = () =>
  galleryLightbox.close();
