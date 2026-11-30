// sovra · launch: the form, a live preview, and an honest stop until the pad is open
(function(){
const S = SOV, $ = S.$; S.boot("launch");
const live = SovPad.live(); $("#pdot").style.background = live ? "var(--ok)" : "var(--v)"; $("#pst").textContent = live ? "the pad is open" : "the pad opens soon";
let img = null;
const say = (m, k) => { const s = $("#st"); s.className = "status on " + (k || ""); s.textContent = m; };
function paint(){ const t = ($("#ticker").value || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); $("#ticker").value = t; $("#psym").textContent = "$" + (t || "TICKER"); $("#pname").textContent = $("#name").value || "your nation";
  $("#nl").textContent = $("#name").value.length + "/32"; $("#tl").textContent = t.length + "/10"; const b = parseFloat($("#buy").value); $("#pbuy").textContent = b > 0 ? " + " + b + " SOL first buy" : "";
  if (!img) $("#pimg").textContent = (t || "?").slice(0, 2); }
["name", "ticker", "buy", "desc", "xurl"].forEach(id => $("#" + id).addEventListener("input", paint)); paint();
function take(f){ if (!f) return; if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) return say("that file isn't a png, jpg, webp or gif", "warn"); if (f.size > 1.5e6) return say("that image is over 1.5 MB", "warn");
  const r = new FileReader(); r.onload = () => { img = r.result; $("#drop").innerHTML = '<img alt="" src="' + img + '">'; $("#pimg").innerHTML = '<img alt="" src="' + img + '" style="width:100%;height:100%;object-fit:cover">'; $("#st").className = "status"; }; r.readAsDataURL(f); }
$("#img").addEventListener("change", e => take(e.target.files[0]));
const d = $("#drop"); d.addEventListener("dragover", e => { e.preventDefault(); d.style.borderColor = "var(--v)"; }); d.addEventListener("dragleave", () => { d.style.borderColor = ""; }); d.addEventListener("drop", e => { e.preventDefault(); d.style.borderColor = ""; take(e.dataTransfer.files[0]); });
$("#go").onclick = async () => { const name = $("#name").value.trim(), t = $("#ticker").value.trim(), buy = parseFloat(($("#buy").value || "0").replace(",", ".")) || 0, x = $("#xurl").value.trim();
  if (!img) return say("add an image for your nation", "warn"); if (!name) return say("give your nation a name", "warn"); if (t.length < 2) return say("a ticker needs at least 2 letters", "warn");
  if (buy < 0 || buy > 100) return say("a first buy is between 0 and 100 SOL", "warn"); if (x && !/^https:\/\/(x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/?$/.test(x)) return say("that x link doesn't look like https://x.com/name", "warn");
  try { if (!S.wallet) await S.connect(); say("building the launch… your wallet will ask you to approve it.");
    const r = await SovPad.launch({ name, ticker: t, image: img, description: $("#desc").value.trim(), x, buy }, { wallet: S.wallet, provider: S.provider });
    say("launched. your nation joins the map within the hour. " + (r && r.mint ? "address " + S.short(r.mint, 6) : ""), ""); }
  catch (e) { say(e.code === "NOT_LIVE" ? SovPad.NOT_LIVE : e.message === "cancelled" ? "cancelled. nothing happened." : (e.message || "it didn't go through"), "warn"); } };
})();
