/* =====================================================================
   CÀI ĐẶT: chỉ cần sửa phần này
   ===================================================================== */
const CONFIG = {
  // Tên shop hiển thị ở đầu trang
  SHOP_NAME: "Vợt cầu lông cũ",
  // Dòng giới thiệu ngắn dưới tên shop (để trống "" nếu không cần)
  TAGLINE: "Danh sách vợt đang bán, cập nhật theo kho thực tế.",
  // Vài ý ngắn hiện ở đầu trang. Chỉ ghi những điều shop thật sự làm được.
  // Muốn thêm cam kết khác (bảo hành, đổi trả...) thì thêm một dòng vào đây. Để [] nếu không cần.
  COMMITMENTS: [
    "Ảnh thật từng cây vợt",
    "Giá và tình trạng ghi rõ từng cây",
    "Nhắn Messenger hoặc Zalo để được tư vấn",
  ],
  // Link CSV của sheet "Web" sau khi bấm Công bố lên web (xem README.md)
  SHEET_CSV_URL: "https://docs.google.com/spreadsheets/d/e/2PACX-1vT_lw5-g4JwW8QPALSLcVi0JqjRj1AnG4gbI_-SyiG8djdqNOHuMBwt4xV3GyBZZDMSFxYVehisLx5M/pub?gid=7&single=true&output=csv",
  // Link nhắn tin. Messenger: https://m.me/TEN_TRANG_FACEBOOK
  MESSENGER_URL: "https://m.me/61590351908912",
  // Zalo: https://zalo.me/SO_DIEN_THOAI (số viết liền, không dấu cách)
  ZALO_URL: "https://zalo.me/84375013081",
  // Vợt nhập trong vòng bao nhiêu ngày thì hiện nhãn "Mới về"
  NEW_DAYS: 7,
  // Tin nhắn mẫu tự sao chép khi khách bấm nút liên hệ trong chi tiết vợt.
  // {ten} {ma} {gia} sẽ được thay bằng thông tin của cây vợt.
  MESSAGE: "Chào shop, mình muốn hỏi cây vợt {ten} (mã {ma}), giá {gia}. Vợt còn không ạ?",
  // Các mức giá để khách lọc nhanh (đơn vị đồng). Mức nào không có vợt sẽ tự ẩn.
  PRICE_RANGES: [
    { label: "Dưới 1 triệu", min: 0, max: 1000000 },
    { label: "1 đến 2 triệu", min: 1000000, max: 2000000 },
    { label: "Trên 2 triệu", min: 2000000, max: Infinity },
  ],
};

/* =====================================================================
   Từ đây trở xuống không cần sửa
   ===================================================================== */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const state = { items: [], q: "", brand: "all", weight: "all", price: "all", sort: "new", rowCount: 0 };
  let current = null;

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
    const norm = (s) => String(s || "").normalize("NFC").trim().toLowerCase();
    const h = rows.findIndex((r) => norm(r[0]) === "mã vợt");
    if (h < 0) throw new Error("Không tìm thấy dòng tiêu đề. Kiểm tra lại link CSV có đúng sheet Web không.");
    const keys = rows[h].map((c) => HEADERS[norm(c)] || null);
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
          // Ô "Link ảnh" có thể chứa nhiều link, cách nhau bằng dấu cách, xuống dòng, dấu phẩy hoặc chấm phẩy
          images: (o.image || "").split(/[\s,;]+/).filter((u) => /^https?:\/\//i.test(u)),
          post: /^https?:\/\//i.test(o.post || "") ? o.post : "",
          date: o.date || "",
        };
      });
  }

  function isNew(it) {
    if (!it.date) return false;
    const d = new Date(it.date + "T00:00:00");
    if (isNaN(d)) return false;
    const days = (Date.now() - d.getTime()) / 86400000;
    return days >= -1 && days <= CONFIG.NEW_DAYS;
  }

  /* ---------- Ảnh từ Google Drive ---------- */
  function imageSources(url, size) {
    if (!url) return [];
    const m = url.match(/\/d\/([\w-]{10,})/) || url.match(/[?&]id=([\w-]{10,})/);
    if (m) {
      const id = m[1];
      return [
        `https://drive.google.com/thumbnail?id=${id}&sz=w${size}`,
        `https://lh3.googleusercontent.com/d/${id}=w${size}`,
      ];
    }
    return /^https?:\/\//i.test(url) ? [url] : [];
  }

  const PLACEHOLDER = `<div class="ph" role="img" aria-label="Chưa có ảnh">
    <svg viewBox="0 0 64 96" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
      <ellipse cx="32" cy="28" rx="19" ry="24"/><path d="M32 4v48M13 28h38M18 14l28 28M46 14L18 42"/><path d="M32 52v40"/>
    </svg><span>Chưa có ảnh</span></div>`;

  function imageHTML(url, item, size, lazy) {
    const src = imageSources(url, size);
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

  /* ---------- Sao chép và thông báo ---------- */
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      try {
        const t = document.createElement("textarea");
        t.value = text; t.setAttribute("readonly", "");
        t.style.position = "fixed"; t.style.opacity = "0";
        document.body.appendChild(t); t.select();
        const ok = document.execCommand("copy");
        t.remove();
        return ok;
      } catch { return false; }
    }
  }

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast";
    t.setAttribute("role", "status");
    t.textContent = msg;
    (dlg.open ? dlg : document.body).appendChild(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 250); }, 2400);
  }

  const buildMessage = (it) =>
    CONFIG.MESSAGE
      .replace("{ten}", `${it.brand} ${it.name}`.trim())
      .replace("{ma}", it.code)
      .replace("{gia}", it.price > 0 ? fmtPrice(it.price) : "(chưa ghi giá)");

  /* ---------- Hiển thị ---------- */
  const condClass = (c) => {
    const k = fold(c);
    if (k === "nhu moi") return "cond--new";
    if (k === "tot") return "cond--good";
    if (k === "kha") return "cond--fair";
    if (k === "can sua") return "cond--fix";
    return "cond--other";
  };

  const hasContact = () => !isPlaceholder(CONFIG.MESSENGER_URL) || !isPlaceholder(CONFIG.ZALO_URL);

  function contactHTML(style) {
    const [a, b] = {
      top: ["btn--light", "btn--outline-light"],
      dock: ["btn--solid", "btn--outline"],
      dialog: ["btn--solid", "btn--outline"],
    }[style] || ["btn--solid", "btn--outline"];
    let html = "";
    if (!isPlaceholder(CONFIG.MESSENGER_URL))
      html += `<a class="btn ${a}" href="${esc(CONFIG.MESSENGER_URL)}" target="_blank" rel="noopener">Nhắn Messenger</a>`;
    if (!isPlaceholder(CONFIG.ZALO_URL))
      html += `<a class="btn ${b}" href="${esc(CONFIG.ZALO_URL)}" target="_blank" rel="noopener">Nhắn Zalo</a>`;
    return html;
  }

  function cardHTML(it) {
    const top =
      (isNew(it) ? `<span class="badge badge--new">Mới về</span>` : "<span></span>") +
      (it.images.length > 1 ? `<span class="badge badge--count">${it.images.length} ảnh</span>` : "");
    const badges =
      (it.weight ? `<span class="badge badge--u">${esc(it.weight)}</span>` : "") +
      (it.condition ? `<span class="badge ${condClass(it.condition)}">${esc(it.condition)}</span>` : "");
    return `<a class="card" href="#ma=${encodeURIComponent(it.code)}" aria-label="${esc(`${it.brand} ${it.name}`.trim())}, ${esc(fmtPrice(it.price))}">
      <div class="card__media">${imageHTML(it.images[0], it, 600, true)}
        <div class="badges badges--top">${top}</div>
        <div class="badges">${badges}</div></div>
      <div class="card__body">
        <p class="brand">${esc(it.brand)}</p>
        <p class="name">${esc(it.name)}</p>
        ${it.string ? `<p class="string">Cước: ${esc(it.string)}</p>` : ""}
        <p class="price">${esc(fmtPrice(it.price))}</p>
      </div></a>`;
  }

  function visibleItems() {
    const q = fold(state.q.trim());
    const range = state.price === "all" ? null : CONFIG.PRICE_RANGES[Number(state.price)];
    let list = state.items.filter((it) => {
      if (state.brand !== "all" && it.brand !== state.brand) return false;
      if (state.weight !== "all" && it.weight !== state.weight) return false;
      if (range && !(it.price > 0 && it.price >= range.min && it.price < range.max)) return false;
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

  function chipGroup(el, pairs, current, allLabel, onPick) {
    if (pairs.length < 2) { el.innerHTML = ""; return; }
    const all = [["all", allLabel], ...pairs];
    el.innerHTML = all
      .map(([v, label]) => `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${String(v) === String(current)}">${esc(label)}</button>`)
      .join("");
    el.onclick = (e) => {
      const b = e.target.closest(".chip");
      if (b) onPick(b.dataset.v);
    };
  }

  function renderFilters() {
    const brands = [...new Set(state.items.map((i) => i.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));
    const weights = [...new Set(state.items.map((i) => i.weight).filter(Boolean))].sort((a, b) => parseInt(a) - parseInt(b));
    const prices = CONFIG.PRICE_RANGES
      .map((r, i) => [i, r.label, state.items.some((it) => it.price > 0 && it.price >= r.min && it.price < r.max)])
      .filter((x) => x[2])
      .map(([i, label]) => [i, label]);
    const refresh = () => { renderFilters(); renderList(); };
    chipGroup($("#brandChips"), brands.map((b) => [b, b]), state.brand, "Tất cả hãng", (v) => { state.brand = v; refresh(); });
    chipGroup($("#weightChips"), weights.map((w) => [w, w]), state.weight, "Mọi trọng lượng", (v) => { state.weight = v; refresh(); });
    chipGroup($("#priceChips"), prices, state.price, "Mọi mức giá", (v) => { state.price = v; refresh(); });
  }

  function resetFilters() {
    state.q = ""; state.brand = "all"; state.weight = "all"; state.price = "all";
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
    $("#liveCount").textContent = "";
    $("#state").innerHTML = `<div class="state"><h2>${esc(title)}</h2>${html}${
      retry ? '<button class="btn btn--solid" type="button" id="retry">Tải lại</button>' : ""}</div>`;
    if (retry) $("#retry").addEventListener("click", load);
  }

  /* ---------- Chi tiết một cây vợt ---------- */
  const dlg = $("#dlg");

  function showImage(i) {
    const it = current;
    if (!it) return;
    $("#dImg").innerHTML = imageHTML(it.images[i], it, 1200, false);
    document.querySelectorAll("#dThumbs .thumb").forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
  }

  function openDetail(code) {
    const it = state.items.find((x) => x.code === code);
    if (!it) return false;
    current = it;
    showImage(0);
    $("#dThumbs").innerHTML = it.images.length > 1
      ? it.images.map((u, i) =>
          `<button type="button" class="thumb" data-i="${i}" aria-label="Xem ảnh ${i + 1}" aria-pressed="${i === 0}">${imageHTML(u, it, 200, true)}</button>`).join("")
      : "";
    $("#dTags").innerHTML = isNew(it) ? `<span class="badge badge--new">Mới về</span>` : "";
    $("#dBrand").textContent = it.brand;
    $("#dName").textContent = it.name;
    $("#dPrice").textContent = fmtPrice(it.price);
    const rows = [];
    if (it.weight) rows.push(["Trọng lượng", esc(it.weight)]);
    if (it.condition) rows.push(["Tình trạng", `<span class="badge ${condClass(it.condition)}">${esc(it.condition)}</span>`]);
    if (it.string) rows.push(["Tên cước", esc(it.string)]);
    $("#dSpecs").innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
    $("#dCode").textContent = it.code;
    $("#dActions").innerHTML = contactHTML("dialog");
    $("#dHint").hidden = !hasContact();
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
    current = null;
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  $("#dClose").addEventListener("click", () => dlg.close());
  $("#dThumbs").addEventListener("click", (e) => {
    const b = e.target.closest(".thumb");
    if (b) showImage(Number(b.dataset.i));
  });
  // Bấm nút Messenger hoặc Zalo trong chi tiết vợt: tự sao chép tin nhắn mẫu rồi mở chat
  $("#dActions").addEventListener("click", (e) => {
    if (e.target.closest("a.btn") && current) {
      copyText(buildMessage(current)).then((ok) => { if (ok) toast("Đã sao chép tin nhắn mẫu. Dán vào khung chat để gửi."); });
    }
  });
  $("#dCopyMsg").addEventListener("click", async () => {
    if (!current) return;
    toast((await copyText(buildMessage(current))) ? "Đã sao chép tin nhắn mẫu" : "Chưa sao chép được, bạn thử lại nhé");
  });
  $("#dCopyLink").addEventListener("click", async () => {
    if (!current) return;
    const url = `${location.origin}${location.pathname}#ma=${encodeURIComponent(current.code)}`;
    toast((await copyText(url)) ? "Đã sao chép link của cây vợt này" : "Chưa sao chép được, bạn thử lại nhé");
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
      const text = await res.text();
      if (/^\s*</.test(text)) throw new Error("Link đang trả về trang web chứ không phải file CSV. Kiểm tra lại link và việc Xuất bản lên web.");
      const rows = parseCSV(text);
      state.items = toItems(rows);
      state.rowCount = rows.length;
      console.info(`[vot] Đọc ${rows.length} dòng từ sheet, ${state.items.length} vợt có mã.`);
    } catch (err) {
      showState("Chưa tải được danh sách vợt",
        `<p>${esc(err.message || "Vui lòng kiểm tra kết nối mạng rồi thử lại.")}</p>`, true);
      return;
    }
    if (!state.items.length) {
      // Thêm ?debug vào cuối link trang để xem thông tin kỹ thuật này
      const dbg = /[?&]debug\b/.test(location.search)
        ? `<p><code>Đã đọc ${state.rowCount} dòng từ sheet, nhưng không có dòng nào có Mã vợt.</code></p>` : "";
      showState("Hiện chưa có vợt nào đang bán", `<p>Shop đang cập nhật hàng mới, bạn quay lại sau nhé.</p>${dbg}`, false);
      return;
    }
    $("#liveCount").textContent = `Đang có ${state.items.length} cây vợt. Mỗi mã chỉ có 1 cây.`;
    renderFilters();
    renderList();
    syncFromHash();
  }

  /* ---------- Khởi động ---------- */
  document.title = CONFIG.SHOP_NAME;
  $("#shopName").textContent = CONFIG.SHOP_NAME;
  $("#shopTagline").textContent = CONFIG.TAGLINE;
  $("#trust").innerHTML = (CONFIG.COMMITMENTS || []).map((t) => `<li>${esc(t)}</li>`).join("");
  $("#contactTop").innerHTML = contactHTML("top");
  $("#footContact").innerHTML = contactHTML("dialog");
  if (hasContact()) {
    $("#dock").innerHTML = contactHTML("dock");
    $("#dock").classList.add("on");
    document.body.classList.add("has-dock");
  }
  $("#search").addEventListener("input", (e) => { state.q = e.target.value; renderList(); });
  $("#sort").addEventListener("change", (e) => { state.sort = e.target.value; renderList(); });
  load();
})();
