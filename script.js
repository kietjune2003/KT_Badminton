/* =====================================================================
   CÀI ĐẶT: chỉ cần sửa phần này
   ===================================================================== */
const CONFIG = {
  // Tên shop hiển thị ở đầu trang
  SHOP_NAME: "Vợt cầu lông cũ",
  // Dòng giới thiệu ngắn dưới tên shop (để trống "" nếu không cần)
  TAGLINE: "Danh sách vợt đang bán, cập nhật theo kho thực tế.",
  // Link CSV của sheet "Web" sau khi bấm Công bố lên web (xem README.md)
  SHEET_CSV_URL: "https://docs.google.com/spreadsheets/d/e/2PACX-1vT_lw5-g4JwW8QPALSLcVi0JqjRj1AnG4gbI_-SyiG8djdqNOHuMBwt4xV3GyBZZDMSFxYVehisLx5M/pub?gid=7&single=true&output=csv",
  // Link nhắn tin. Messenger: https://m.me/TEN_TRANG_FACEBOOK
  MESSENGER_URL: "https://m.me/TEN_TRANG_FACEBOOK",
  // Zalo: https://zalo.me/SO_DIEN_THOAI (số viết liền, không dấu cách)
  ZALO_URL: "https://zalo.me/SO_DIEN_THOAI",
};

/* =====================================================================
   Từ đây trở xuống không cần sửa
   ===================================================================== */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const state = { items: [], q: "", brand: "all", weight: "all", sort: "new" };

  const isPlaceholder = (v) => !v || /DÁN_LINK|TEN_TRANG|SO_DIEN/.test(v);

  /* ---------- Tiện ích ---------- */
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const fold = (s) =>
    String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

  const fmtPrice = (n) => (n > 0 ? new Intl.NumberFormat("vi-VN").format(n) + " đ" : "Liên hệ");

  function parseCSV(text) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const rows = [];
    let row = [], field = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
        } else field += c;
      } else if (c === '"') quoted = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else if (c !== "\r") field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  const HEADERS = {
    "mã vợt": "code", "hãng": "brand", "tên vợt": "name", "tên cước": "string",
    "trọng lượng": "weight", "tình trạng": "condition", "giá bán": "price",
    "link ảnh": "image", "link bài đăng": "post", "ngày nhập": "date",
  };

  function toItems(rows) {
    const h = rows.findIndex((r) => (r[0] || "").trim().toLowerCase() === "mã vợt");
    if (h < 0) throw new Error("Không tìm thấy dòng tiêu đề. Kiểm tra lại link CSV có đúng sheet Web không.");
    const keys = rows[h].map((c) => HEADERS[(c || "").trim().toLowerCase()] || null);
    return rows
      .slice(h + 1)
      .map((r) => {
        const o = {};
        keys.forEach((k, i) => { if (k) o[k] = (r[i] || "").trim(); });
        return o;
      })
      .filter((o) => o.code)
      .map((o) => {
        let name = o.name || "";
        if (o.brand && name.toLowerCase().startsWith(o.brand.toLowerCase())) {
          name = name.slice(o.brand.length).trim() || o.name;
        }
        return {
          code: o.code,
          brand: o.brand || "",
          name,
          string: o.string || "",
          weight: o.weight || "",
          condition: o.condition || "",
          price: parseInt((o.price || "").replace(/\D/g, ""), 10) || 0,
          image: o.image || "",
          post: /^https?:\/\//i.test(o.post || "") ? o.post : "",
          date: o.date || "",
        };
      });
  }

  /* ---------- Ảnh từ Google Drive ---------- */
  function imageSources(url) {
    if (!url) return [];
    const m = url.match(/\/d\/([\w-]{10,})/) || url.match(/[?&]id=([\w-]{10,})/);
    if (m) {
      const id = m[1];
      return [
        `https://drive.google.com/thumbnail?id=${id}&sz=w900`,
        `https://lh3.googleusercontent.com/d/${id}=w900`,
      ];
    }
    return /^https?:\/\//i.test(url) ? [url] : [];
  }

  const PLACEHOLDER = `<div class="ph" role="img" aria-label="Chưa có ảnh">
    <svg viewBox="0 0 64 96" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
      <ellipse cx="32" cy="28" rx="19" ry="24"/><path d="M32 4v48M13 28h38M18 14l28 28M46 14L18 42"/><path d="M32 52v40"/>
    </svg><span>Chưa có ảnh</span></div>`;

  function imageHTML(item, lazy) {
    const src = imageSources(item.image);
    if (!src.length) return PLACEHOLDER;
    const alt = esc(`${item.brand} ${item.name}`.trim());
    return `<img src="${esc(src[0])}" data-fallback="${esc(src[1] || "")}" alt="${alt}"${lazy ? ' loading="lazy"' : ""} referrerpolicy="no-referrer">`;
  }

  // Ảnh lỗi: thử link dự phòng, nếu vẫn lỗi thì hiện khung "Chưa có ảnh"
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    const fb = img.getAttribute("data-fallback");
    if (fb) { img.setAttribute("data-fallback", ""); img.src = fb; return; }
    const holder = document.createElement("div");
    holder.innerHTML = PLACEHOLDER;
    img.replaceWith(holder.firstElementChild);
  }, true);

  /* ---------- Hiển thị ---------- */
  const condClass = (c) => {
    const k = fold(c);
    if (k === "nhu moi") return "cond--new";
    if (k === "tot") return "cond--good";
    if (k === "kha") return "cond--fair";
    if (k === "can sua") return "cond--fix";
    return "cond--other";
  };

  function contactHTML(style) {
    const [a, b] = style === "top" ? ["btn--light", "btn--outline-light"] : ["btn--solid", "btn--outline"];
    let html = "";
    if (!isPlaceholder(CONFIG.MESSENGER_URL))
      html += `<a class="btn ${a}" href="${esc(CONFIG.MESSENGER_URL)}" target="_blank" rel="noopener">Nhắn Messenger</a>`;
    if (!isPlaceholder(CONFIG.ZALO_URL))
      html += `<a class="btn ${b}" href="${esc(CONFIG.ZALO_URL)}" target="_blank" rel="noopener">Nhắn Zalo</a>`;
    return html;
  }

  function cardHTML(it) {
    const badges =
      (it.weight ? `<span class="badge badge--u">${esc(it.weight)}</span>` : "") +
      (it.condition ? `<span class="badge ${condClass(it.condition)}">${esc(it.condition)}</span>` : "");
    return `<a class="card" href="#ma=${encodeURIComponent(it.code)}" aria-label="${esc(`${it.brand} ${it.name}`.trim())}, ${esc(fmtPrice(it.price))}">
      <div class="card__media">${imageHTML(it, true)}<div class="badges">${badges}</div></div>
      <div class="card__body">
        <p class="brand">${esc(it.brand)}</p>
        <p class="name">${esc(it.name)}</p>
        ${it.string ? `<p class="string">Cước: ${esc(it.string)}</p>` : ""}
        <p class="price">${esc(fmtPrice(it.price))}</p>
      </div></a>`;
  }

  function visibleItems() {
    const q = fold(state.q.trim());
    let list = state.items.filter((it) => {
      if (state.brand !== "all" && it.brand !== state.brand) return false;
      if (state.weight !== "all" && it.weight !== state.weight) return false;
      if (q && !fold(`${it.brand} ${it.name} ${it.string} ${it.code}`).includes(q)) return false;
      return true;
    });
    if (state.sort !== "new") {
      const dir = state.sort === "asc" ? 1 : -1;
      list = [...list].sort((a, b) => {
        if (!a.price) return 1;
        if (!b.price) return -1;
        return (a.price - b.price) * dir;
      });
    }
    return list;
  }

  function renderList() {
    const list = visibleItems();
    const total = state.items.length;
    $("#grid").innerHTML = list.map(cardHTML).join("");
    $("#count").textContent =
      list.length === total ? `Đang có ${total} cây vợt` : `Hiển thị ${list.length} trên ${total} cây vợt`;
    const st = $("#state");
    if (total && !list.length) {
      st.innerHTML = `<div class="state"><h2>Không có vợt phù hợp</h2><p>Thử xóa bớt bộ lọc hoặc tìm bằng từ khóa khác.</p>
        <button class="btn btn--outline" type="button" id="resetFilters">Xóa bộ lọc</button></div>`;
      $("#resetFilters").addEventListener("click", resetFilters);
    } else st.innerHTML = "";
  }

  function chipGroup(el, values, current, allLabel, onPick) {
    if (values.length < 2) { el.innerHTML = ""; return; }
    const all = [["all", allLabel], ...values.map((v) => [v, v])];
    el.innerHTML = all
      .map(([v, label]) => `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${v === current}">${esc(label)}</button>`)
      .join("");
    el.onclick = (e) => {
      const b = e.target.closest(".chip");
      if (b) onPick(b.dataset.v);
    };
  }

  function renderFilters() {
    const brands = [...new Set(state.items.map((i) => i.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));
    const weights = [...new Set(state.items.map((i) => i.weight).filter(Boolean))].sort((a, b) => parseInt(a) - parseInt(b));
    chipGroup($("#brandChips"), brands, state.brand, "Tất cả hãng", (v) => { state.brand = v; renderFilters(); renderList(); });
    chipGroup($("#weightChips"), weights, state.weight, "Mọi trọng lượng", (v) => { state.weight = v; renderFilters(); renderList(); });
  }

  function resetFilters() {
    state.q = ""; state.brand = "all"; state.weight = "all";
    $("#search").value = "";
    renderFilters(); renderList();
  }

  function showSkeleton() {
    $("#grid").innerHTML = Array.from({ length: 8 }, () =>
      `<div class="sk"><div class="sk__img"></div><div class="sk__line"></div><div class="sk__line"></div></div>`).join("");
    $("#count").textContent = "Đang tải danh sách vợt...";
  }

  function showState(title, html, retry) {
    $("#grid").innerHTML = "";
    $("#count").textContent = "";
    $("#state").innerHTML = `<div class="state"><h2>${esc(title)}</h2>${html}${
      retry ? '<button class="btn btn--solid" type="button" id="retry">Tải lại</button>' : ""}</div>`;
    if (retry) $("#retry").addEventListener("click", load);
  }

  /* ---------- Chi tiết một cây vợt ---------- */
  const dlg = $("#dlg");

  function openDetail(code) {
    const it = state.items.find((x) => x.code === code);
    if (!it) return false;
    $("#dImg").innerHTML = imageHTML(it, false);
    $("#dBrand").textContent = it.brand;
    $("#dName").textContent = it.name;
    $("#dPrice").textContent = fmtPrice(it.price);
    const rows = [];
    if (it.weight) rows.push(["Trọng lượng", esc(it.weight)]);
    if (it.condition) rows.push(["Tình trạng", `<span class="badge ${condClass(it.condition)}">${esc(it.condition)}</span>`]);
    if (it.string) rows.push(["Tên cước", esc(it.string)]);
    $("#dSpecs").innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
    $("#dCode").textContent = it.code;
    $("#dCopy").textContent = "Sao chép mã";
    $("#dActions").innerHTML = contactHTML("dialog");
    const post = $("#dPost");
    post.hidden = !it.post;
    if (it.post) post.href = it.post;
    if (!dlg.open) dlg.showModal();
    return true;
  }

  function syncFromHash() {
    const m = location.hash.match(/^#ma=(.+)$/);
    if (m) {
      if (!openDetail(decodeURIComponent(m[1])) && dlg.open) dlg.close();
    } else if (dlg.open) dlg.close();
  }

  dlg.addEventListener("close", () => {
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  $("#dClose").addEventListener("click", () => dlg.close());
  $("#dCopy").addEventListener("click", async () => {
    const code = $("#dCode").textContent;
    try { await navigator.clipboard.writeText(code); }
    catch {
      const t = document.createElement("textarea");
      t.value = code; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } catch { /* bỏ qua */ }
      t.remove();
    }
    $("#dCopy").textContent = "Đã sao chép";
    setTimeout(() => { $("#dCopy").textContent = "Sao chép mã"; }, 1800);
  });
  window.addEventListener("hashchange", syncFromHash);

  /* ---------- Tải dữ liệu ---------- */
  async function load() {
    $("#state").innerHTML = "";
    if (isPlaceholder(CONFIG.SHEET_CSV_URL)) {
      showState("Chưa kết nối với Google Sheet",
        "<p>Mở file <code>script.js</code>, dán link CSV của sheet Web vào <code>SHEET_CSV_URL</code>. Cách lấy link có trong README.md.</p>", false);
      return;
    }
    showSkeleton();
    try {
      const sep = CONFIG.SHEET_CSV_URL.includes("?") ? "&" : "?";
      const res = await fetch(`${CONFIG.SHEET_CSV_URL}${sep}t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Máy chủ trả về lỗi ${res.status}.`);
      state.items = toItems(parseCSV(await res.text()));
    } catch (err) {
      showState("Chưa tải được danh sách vợt",
        `<p>${esc(err.message || "Vui lòng kiểm tra kết nối mạng rồi thử lại.")}</p>`, true);
      return;
    }
    if (!state.items.length) {
      showState("Hiện chưa có vợt nào đang bán", "<p>Shop đang cập nhật hàng mới, bạn quay lại sau nhé.</p>", false);
      return;
    }
    renderFilters();
    renderList();
    syncFromHash();
  }

  /* ---------- Khởi động ---------- */
  document.title = CONFIG.SHOP_NAME;
  $("#shopName").textContent = CONFIG.SHOP_NAME;
  $("#shopTagline").textContent = CONFIG.TAGLINE;
  $("#contactTop").innerHTML = contactHTML("top");
  $("#search").addEventListener("input", (e) => { state.q = e.target.value; renderList(); });
  $("#sort").addEventListener("change", (e) => { state.sort = e.target.value; renderList(); });
  load();
})();
