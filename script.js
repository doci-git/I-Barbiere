"use strict";
// Inserire numeri reali con prefisso internazionale. Se vuoti, WhatsApp apre la scelta dei contatti.
const telefoni = { Samed: "", Ale: "" };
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

const dialog = $("dialog"),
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
function aggiornaOrari() {
  scelta = "";
  prepara.disabled = true;
  const slot = $(".slots");
  slot.replaceChildren();
  for (const valore of orari(giorno.value)) {
    const t = document.createElement("button");
    t.type = "button";
    t.textContent = valore;
    t.setAttribute("aria-pressed", "false");
    t.onclick = () => {
      scelta = valore;
      prepara.disabled = false;
      for (const altro of slot.children)
        altro.setAttribute("aria-pressed", String(altro === t));
    };
    slot.append(t);
  }
  if (!slot.children.length)
    slot.textContent = "Nessun orario. Scegli un altro giorno.";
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
function schermata(fine) {
  $("#scelte").hidden = fine;
  $("#riepilogo").hidden = !fine;
  $("#titolo").textContent = fine
    ? "Richiesta WhatsApp"
    : "Il tuo appuntamento";
  dialog.scrollTop = 0;
  $("#titolo").focus();
}
function apri(i, s) {
  barbiere.selectedIndex = i;
  servizio.selectedIndex = s;
  cliente.value = "";
  giorno.replaceChildren();
  aggiornaGiorni();
  dialog.showModal();
  schermata(false);
}
tutti(".person").forEach((p, i) => (p.onclick = () => apri(i, 0)));
tutti(".row").forEach((p, i) => (p.onclick = () => apri(0, i)));
$(".close").onclick = () => dialog.close();
$("#indietro").onclick = () => schermata(false);
function creaLink(testo, num, etichetta) {
  const a = document.createElement("a");
  a.href = "https://wa.me/" + num + "?text=" + encodeURIComponent(testo);
  a.className = "cta wa";
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = etichetta;
  $("#chat").append(a);
}
$("#richiesta").onsubmit = (e) => {
  e.preventDefault();
  if (!cliente.value.trim() || !orari(giorno.value).includes(scelta)) {
    aggiornaGiorni();
    return;
  }
  const testo = [
    "Ciao Samed e Ale, sono " +
      cliente.value.trim() +
      ". Vorrei prenotare da I’Barbiere Colonata.",
    "",
    "Barbiere scelto: " + barbiere.value,
    "Servizio: " + servizi[servizio.value].nome,
    "Quando: " + giorno.selectedOptions[0].text + " alle " + scelta,
    "",
    "Mi confermate se è disponibile? Grazie!",
  ].join("\n");
  $(".message").textContent = testo;
  $("#chat").replaceChildren();
  if (nomi.every((n) => numero(n))) {
    $("#info").textContent = "Apri entrambe le chat e premi Invia in ciascuna.";
    nomi.forEach((n) => creaLink(testo, numero(n), "Scrivi a " + n));
  } else {
    $("#info").textContent =
      "Scegli Samed e Ale tra i tuoi contatti WhatsApp. Se puoi selezionare una sola chat, ripeti l’invio per l’altro barbiere.";
    creaLink(testo, "", "Apri WhatsApp");
  }
  $("#copia").textContent = "Copia messaggio";
  schermata(true);
};
$("#copia").onclick = async () => {
  try {
    await navigator.clipboard.writeText($(".message").textContent);
    $("#copia").textContent = "Messaggio copiato";
  } catch {
    const r = document.createRange();
    r.selectNodeContents($(".message"));
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    $("#copia").textContent = "Copia il testo selezionato";
  }
};
