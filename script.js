/* ============ CONFIGURAÇÃO ============
   Endpoint do Formspree (Vanilla JS / AJAX). Arquivos seguem os limites do Formspree:
   até 10 arquivos, 25 MB cada. Mantemos 50 MB no total para o envio caber no tempo limite de 30 s. */
const ENDPOINT = "https://formspree.io/f/xnpdewoo";
const MAX_FILES = 10, MAX_FILE = 25 * 1024 * 1024, MAX_TOTAL = 50 * 1024 * 1024;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const TOTAL = 9;
let cur = 1, busy = false, files = [];
const state = { temasSabe: "", materiais: "", feed: "" };

const show = id => ["hero", "flow", "sending", "done"].forEach(x => { $("#" + x).hidden = x !== id; });
const setErr = m => { const e = $("#error"); e.textContent = m || ""; e.hidden = !m; };

function render() {
  $$(".step").forEach(s => s.hidden = +s.dataset.step !== cur);
  $("#count").textContent = String(cur).padStart(2, "0") + " / 0" + TOTAL;
  $("#bar").classList.add("on");
  $("#bar i").style.width = (cur / TOTAL * 100) + "%";
  $("#back").style.visibility = cur === 1 ? "hidden" : "visible";
  $("#next").firstChild.textContent = cur === TOTAL ? "Enviar briefing " : "Continuar ";
  setErr("");
  $("#bign").textContent = String(cur).padStart(2, "0");
  $$("#railList li").forEach((li, i) => { li.className = i + 1 < cur ? "done" : i + 1 === cur ? "on" : ""; });
  window.scrollTo({ top: 0, behavior: "smooth" });
}
$("#railList").innerHTML = ["Sobre o negócio","Objetivo","Público-alvo","Tom de voz","Conteúdo","Materiais","Quantidade de posts","Estrutura do feed","Informações adicionais"].map(t => `<li>${t}</li>`).join("");

function go(n) {
  const old = $(`.step[data-step="${cur}"]`);
  old.classList.add("out");
  setTimeout(() => { old.classList.remove("out"); cur = n; render(); const f = $(`.step[data-step="${cur}"] input:not([hidden]),.step[data-step="${cur}"] textarea`); if (f && matchMedia("(hover:hover)").matches) f.focus({ preventScroll: true }); }, 220);
}

$("#start").onclick = () => { show("flow"); render(); };
$("#back").onclick = () => { if (cur > 1 && !busy) go(cur - 1); };
$("#next").onclick = () => { if (busy) return; const m = validate(cur); if (m) return fail(m); cur === TOTAL ? submit() : go(cur + 1); };
$("#form").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); $("#next").click(); } });

function fail(m) { setErr(m.msg); const el = m.el; if (el) { el.classList.add("invalid"); el.scrollIntoView({ block: "center", behavior: "smooth" }); if (el.focus) el.focus({ preventScroll: true }); } }
const val = id => $("#" + id).value.trim();
const picked = g => $$(`[data-group="${g}"] .chip[aria-pressed=true]`).map(c => c.textContent.trim());
document.addEventListener("input", e => e.target.classList.remove("invalid"));

function validate(n) {
  $$(".invalid").forEach(x => x.classList.remove("invalid"));
  const need = (id, msg) => !val(id) ? { el: $("#" + id), msg } : null;
  if (n === 1) return need("empresa", "Informe o nome da empresa.") || need("sobre", "Conte um pouco sobre o seu negócio.");
  if (n === 2 && !picked("objetivos").length && !val("objetivo")) return { el: $("#objetivo"), msg: "Escolha ou escreva pelo menos um objetivo." };
  if (n === 3) return need("publico", "Descreva o seu público.");
  if (n === 4) {
    const t = picked("tom");
    if (!t.length) return { msg: "Selecione pelo menos um tom de voz." };
    if (t.includes("Outro") && !val("tomOutro")) return { el: $("#tomOutro"), msg: "Diga qual é o outro tom de voz." };
  }
  if (n === 5) {
    if (!state.temasSabe) return { msg: "Escolha uma das opções." };
    return state.temasSabe === "sim" ? need("temas", "Liste os temas que você gostaria de abordar.") : need("area", "Conte sobre sua área de atuação e seus serviços/produtos.");
  }
  if (n === 6) {
    if (!state.materiais) return { msg: "Escolha uma das opções." };
    const l = val("link");
    if (state.materiais === "sim" && !files.length && !l) return { el: $("#link"), msg: "Anexe arquivos ou cole o link dos seus materiais." };
    if (l && !/^https?:\/\/\S+\.\S+/i.test(l)) return { el: $("#link"), msg: "O link precisa começar com http:// ou https://." };
  }
  if (n === 7 && !$("#ciente").checked) return { el: $("#agree"), msg: "Para continuar, confirme que está de acordo com a contabilização dos posts." };
  if (n === 8 && !state.feed) return { el: $("#feed"), msg: "Escolha uma estrutura de feed ou a opção de deixar a decisão com a equipe." };
  return null;
}

// Chips (multi-seleção)
$$(".chip").forEach(c => c.onclick = () => {
  const on = c.getAttribute("aria-pressed") !== "true";
  c.setAttribute("aria-pressed", on);
  if (c.dataset.other) { const o = $("#" + c.dataset.other); o.hidden = !on; if (on) o.focus(); else o.value = ""; }
  setErr("");
});
$$(".chip").forEach(c => c.setAttribute("aria-pressed", "false"));

// Escolhas únicas (Sim/Não)
$$(".choices").forEach(g => $$(".choice", g).forEach(b => b.onclick = () => {
  $$(".choice", g).forEach(x => x.setAttribute("aria-pressed", x === b));
  state[g.dataset.group] = b.dataset.value; setErr("");
  if (g.dataset.group === "temasSabe") { $("#temasSim").hidden = b.dataset.value !== "sim"; $("#temasNao").hidden = b.dataset.value !== "nao"; }
  else { $("#matSim").hidden = b.dataset.value !== "sim"; $("#matNao").hidden = b.dataset.value !== "nao"; }
}));
$$(".choice").forEach(c => c.setAttribute("aria-pressed", "false"));

// Etapa 7: ciência obrigatória
$("#ciente").onchange = () => { $("#agree").classList.remove("invalid"); setErr(""); };

// Etapa 8: estrutura do feed (apenas uma opção) + ampliar
const feedBtns = $$(".feed-card,.feed-opt");
feedBtns.forEach(b => { b.setAttribute("aria-pressed", "false"); b.onclick = () => {
  feedBtns.forEach(x => x.setAttribute("aria-pressed", x === b));
  state.feed = b.dataset.value; $("#feed").classList.remove("invalid"); setErr("");
}; });
const lb = $("#lb");
$$(".zoom").forEach(z => z.onclick = () => { const im = $("img", z.parentNode); $("img", lb).src = im.src; $("img", lb).alt = im.alt; lb.hidden = false; });
lb.onclick = () => { lb.hidden = true; };
document.addEventListener("keydown", e => { if (e.key === "Escape") lb.hidden = true; });

// Upload
const drop = $("#drop"), input = $("#files");
const fmt = b => b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
const total = () => files.reduce((s, f) => s + f.size, 0);
function addFiles(list) {
  const msgs = new Set();
  [...list].forEach(f => {
    if (files.some(x => x.name === f.name && x.size === f.size)) return;
    if (files.length >= MAX_FILES) return msgs.add("Máximo de 10 arquivos por envio.");
    if (f.size > MAX_FILE) return msgs.add(`"${f.name}" passa de 25 MB. Use o link do Drive/WeTransfer.`);
    if (total() + f.size > MAX_TOTAL) return msgs.add("O limite é de 50 MB no total. Use o link do Drive/WeTransfer para o restante.");
    files.push(f);
  });
  setErr([...msgs].join(" "));
  renderFiles(); input.value = "";
}
function renderFiles() {
  const ul = $("#fileList"); ul.innerHTML = "";
  files.forEach((f, i) => {
    const li = document.createElement("li"), s = document.createElement("span"), b = document.createElement("button");
    s.textContent = f.name; const em = document.createElement("em"); em.textContent = fmt(f.size); s.appendChild(em);
    b.type = "button"; b.textContent = "×"; b.setAttribute("aria-label", "Remover " + f.name);
    b.onclick = () => { files.splice(i, 1); renderFiles(); };
    li.append(s, b); ul.appendChild(li);
  });
}
drop.onclick = () => input.click();
drop.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } };
input.onchange = () => addFiles(input.files);
["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", e => addFiles(e.dataTransfer.files));
window.addEventListener("dragover", e => e.preventDefault());
window.addEventListener("drop", e => e.preventDefault());

// Envio
function buildData(withFiles) {
  const sim = state.temasSabe === "sim", mat = state.materiais === "sim";
  const tom = picked("tom").map(t => t === "Outro" ? "Outro: " + val("tomOutro") : t);
  const obj = [picked("objetivos").join(", "), val("objetivo")].filter(Boolean).join(" | ");
  const fd = new FormData(), put = (k, v) => fd.append(k, v || "(não informado)");
  fd.append("_subject", "Novo briefing — " + val("empresa"));
  put("empresa", val("empresa")); put("sobre_o_negocio", val("sobre")); put("objetivo", obj);
  put("publico_alvo", val("publico")); put("tom_de_voz", tom.join(", ")); put("forma_de_comunicacao", val("forma"));
  put("temas_desejados", sim ? val("temas") : ""); put("area_de_atuacao_servicos_produtos", sim ? "" : val("area"));
  put("possui_materiais", mat ? "Sim" : "Não"); put("link_dos_materiais", mat ? val("link") : "");
  put("ciencia_contabilizacao_posts", $("#ciente").checked ? "Sim — de acordo (carrossel: 1 slide = 1 post; pacote de 10 posts)" : "Não");
  put("estrutura_do_feed", state.feed); put("informacoes_adicionais", val("extra"));
  if (mat && files.length) {
    if (withFiles) files.forEach(f => fd.append("arquivos", f, f.name));
    else put("anexos_nao_recebidos", files.map(f => f.name).join(", "));
  }
  return fd;
}

// Alguns ambientes (prévias/iframes que intermediam o fetch) não conseguem clonar FormData
// e lançam DataCloneError. Nesse caso, remontamos o mesmo multipart como Blob, que é clonável.
function toMultipart(fd) {
  const bd = "----fs" + Math.random().toString(16).slice(2), parts = [];
  for (const [k, v] of fd.entries()) {
    if (typeof v === "string") parts.push(`--${bd}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`);
    else parts.push(`--${bd}\r\nContent-Disposition: form-data; name="${k}"; filename="${v.name.replace(/"/g, "")}"\r\nContent-Type: ${v.type || "application/octet-stream"}\r\n\r\n`, v, "\r\n");
  }
  parts.push(`--${bd}--\r\n`);
  return { body: new Blob(parts), type: "multipart/form-data; boundary=" + bd };
}

async function post(fd) {
  let res;
  try { res = await fetch(ENDPOINT, { method: "POST", body: fd, headers: { Accept: "application/json" } }); }
  catch (e) {
    if (!e || e.name !== "DataCloneError") throw e;
    const m = toMultipart(fd);
    res = await fetch(ENDPOINT, { method: "POST", body: m.body, headers: { Accept: "application/json", "Content-Type": m.type } });
  }
  let out = {}; try { out = await res.json(); } catch (e) {}
  if (!res.ok) throw new Error((out.errors || []).map(x => x.message).join(", ") || out.error || "HTTP " + res.status);
}

async function submit() {
  busy = true; $("#next").disabled = true;
  show("sending");
  let semAnexos = false;
  try {
    const hasFiles = state.materiais === "sim" && files.length > 0;
    try { await post(buildData(true)); }
    catch (e) {
      if (!hasFiles) throw e;
      // Plano sem upload (ou arquivo recusado): reenvia o briefing sem anexos para não perder as respostas.
      await post(buildData(false)); semAnexos = true;
    }
    $("#doneNote").hidden = !semAnexos;
    show("done");
  } catch (err) {
    console.error(err); show("flow"); render();
    setErr("Não foi possível enviar agora. Verifique sua conexão e tente de novo. Suas respostas continuam preenchidas.");
  } finally { busy = false; $("#next").disabled = false; }
}

$("#restart").onclick = () => {
  $("#form").reset(); files = []; renderFiles(); cur = 1; state.temasSabe = state.materiais = state.feed = "";
  $("#ciente").checked = false;
  $$(".chip,.choice,.feed-card,.feed-opt").forEach(c => c.setAttribute("aria-pressed", "false"));
  ["temasSim", "temasNao", "matSim", "matNao", "tomOutro"].forEach(i => $("#" + i).hidden = true);
  $("#doneNote").hidden = true; $("#bar").classList.remove("on"); $("#bar i").style.width = "0"; show("hero"); window.scrollTo(0, 0);
};
