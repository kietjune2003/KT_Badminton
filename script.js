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
  // Link Apps Script dùng để tải ảnh hàng loạt (xem README.md, mục "Tải ảnh hàng loạt").
  // Để nguyên chữ mẫu nếu chưa dùng, khi đó chế độ quản trị sẽ tự tắt.
  UPLOAD_URL: "https://script.google.com/macros/s/AKfycbyLJoOo-rn6katM3bgGX4gsDrVctNVs2cVz6gfYuhR1zEIQIL7zKFpwMu8NF0D9AT73/exec",
  // Chủ shop mở chế độ quản trị bằng cách thêm ?quantri vào cuối link trang.
  // Nên đổi chữ này thành từ khó đoán hơn, ví dụ "vao-quan-tri-7k2".
  ADMIN_PARAM: "kietjune",
  // Logo hiện cạnh tên shop. Để nguyên "logo.svg" để dùng logo có sẵn, hoặc đổi thành tên file logo của bạn
  // (đặt file cùng thư mục với index.html). Để "" nếu không muốn hiện logo.
  LOGO_URL: "logo.svg",
  // Độ phóng đại ban đầu của kính lúp (2 đến 4 là vừa mắt). Trên máy tính khách lăn chuột để chỉnh thêm.
  ZOOM_LEVEL: 2.6,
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
  const state = { items: [], q: "", sel: { brand: new Set(), weight: new Set(), price: new Set() }, sort: "new", rowCount: 0 };
  let current = null;
  let isAdmin = false;
  let adminKey = "";
  let pending = [];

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
    // Ảnh lớn kèm bản nét hơn (data-full) để kính lúp dùng
    const full = size >= 1200 ? ` data-full="${esc(imageSources(url, 2000)[0])}"` : "";
    return `<img src="${esc(src[0])}" data-fallback="${esc(src[1] || "")}"${full} alt="${alt}"${lazy ? ' loading="lazy"' : ""} referrerpolicy="no-referrer">`;
  }

  // Ảnh lỗi: thử link dự phòng, nếu vẫn lỗi thì hiện khung "Chưa có ảnh"
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    // Chỉ xử lý ảnh vợt. Logo và các ảnh khác tự lo (logo lỗi thì tự ẩn)
    if (!img.closest(".card__media, .slide, .thumb")) return;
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

  /* ---------- Bộ lọc ---------- */
  const FILTERS = [
    { key: "brand", label: "Hãng", multi: true },
    { key: "weight", label: "Trọng lượng", multi: true },
    { key: "price", label: "Mức giá", multi: false },
  ];
  const CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  let fdims = [];       // các bộ lọc đang hiện trên màn hình
  let openDim = null;   // bộ lọc đang mở danh sách

  function priceIndex(it) {
    if (!(it.price > 0)) return null;
    const i = CONFIG.PRICE_RANGES.findIndex((r) => it.price >= r.min && it.price < r.max);
    return i < 0 ? null : String(i);
  }
  const valueOf = (it, key) => (key === "price" ? priceIndex(it) : it[key] || null);
  const dimMatch = (it, key) => { const set = state.sel[key]; return set.size === 0 || set.has(valueOf(it, key)); };

  // Các vợt khớp ô tìm kiếm và mọi bộ lọc, trừ bộ lọc excludeKey (dùng để đếm số vợt cho từng lựa chọn)
  function matching(excludeKey) {
    const q = fold(state.q.trim());
    return state.items.filter((it) =>
      (!q || fold(`${it.brand} ${it.name} ${it.string} ${it.code}`).includes(q)) &&
      FILTERS.every((f) => f.key === excludeKey || dimMatch(it, f.key)));
  }

  function visibleItems() {
    let list = matching(null);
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

  function optionList(key) {
    if (key === "price") {
      return CONFIG.PRICE_RANGES
        .map((r, i) => ({ v: String(i), label: r.label }))
        .filter((o) => state.items.some((it) => priceIndex(it) === o.v));
    }
    const vals = [...new Set(state.items.map((it) => it[key]).filter(Boolean))];
    vals.sort(key === "weight"
      ? (a, b) => ((parseInt(a) || 999) - (parseInt(b) || 999)) || a.localeCompare(b, "vi")
      : (a, b) => a.localeCompare(b, "vi"));
    return vals.map((v) => ({ v, label: v }));
  }

  function dimText(d) {
    const sel = [...state.sel[d.f.key]];
    if (!sel.length) return d.f.label;
    const name = (v) => (d.opts.find((o) => o.v === v) || {}).label || v;
    return sel.length === 1 ? name(sel[0]) : `${name(sel[0])} +${sel.length - 1}`;
  }

  function buildFilters() {
    closeMenu(false);
    const host = $("#filters");
    host.innerHTML = "";
    fdims = [];
    FILTERS.forEach((f) => {
      const opts = optionList(f.key);
      if (opts.length < 2) { state.sel[f.key].clear(); return; } // chỉ có 1 lựa chọn thì không cần lọc
      const wrap = document.createElement("div");
      wrap.className = "fwrap";
      wrap.innerHTML = `<button type="button" class="fbtn" aria-haspopup="listbox" aria-expanded="false"><span class="fbtn__text"></span>${CHEVRON}</button>
        <div class="fmenu" role="listbox" aria-label="${esc(f.label)}"${f.multi ? ' aria-multiselectable="true"' : " data-single"} hidden>
          <div class="fmenu__head"><strong>${esc(f.label)}</strong><button type="button" class="linkbtn fmenu__done">Xong</button></div>
          <div class="fmenu__list"></div>
          <div class="fmenu__foot"><button type="button" class="linkbtn fmenu__clear">Bỏ chọn</button></div>
        </div>`;
      host.appendChild(wrap);
      const d = { f, opts, wrap, btn: wrap.querySelector(".fbtn"), menu: wrap.querySelector(".fmenu"), list: wrap.querySelector(".fmenu__list"), foot: wrap.querySelector(".fmenu__foot") };
      fdims.push(d);
      d.btn.addEventListener("click", () => (openDim === d ? closeMenu(true) : openMenu(d)));
      d.btn.addEventListener("keydown", (e) => { if (e.key === "ArrowDown") { e.preventDefault(); openMenu(d); } });
      wrap.querySelector(".fmenu__done").addEventListener("click", () => closeMenu(true));
      wrap.querySelector(".fmenu__clear").addEventListener("click", () => { state.sel[f.key].clear(); refreshFilters(); renderList(); });
      d.list.addEventListener("click", (e) => {
        const o = e.target.closest(".fopt");
        if (o && o.getAttribute("aria-disabled") !== "true") pick(d, o.dataset.v);
      });
      d.menu.addEventListener("keydown", (e) => menuKeys(e, d));
    });
    refreshFilters();
  }

  // Cập nhật chữ trên nút, màu nút và danh sách lựa chọn (kèm số vợt) mà không đóng danh sách đang mở
  function refreshFilters() {
    fdims.forEach((d) => {
      const key = d.f.key, set = state.sel[key];
      d.btn.querySelector(".fbtn__text").textContent = dimText(d);
      d.btn.classList.toggle("is-active", set.size > 0);
      const base = matching(key);
      d.list.innerHTML = d.opts.map((o) => {
        const n = base.filter((it) => valueOf(it, key) === o.v).length;
        const on = set.has(o.v);
        const off = n === 0 && !on;
        return `<button type="button" class="fopt" role="option" data-v="${esc(o.v)}" aria-selected="${on}"${off ? ' aria-disabled="true"' : ""}>` +
          `<span class="fopt__box"></span><span class="fopt__label">${esc(o.label)}</span><span class="fopt__n">${n}</span></button>`;
      }).join("");
      d.foot.hidden = set.size === 0;
    });
    $("#clearFilters").hidden = !(state.q.trim() !== "" || FILTERS.some((f) => state.sel[f.key].size));
  }

  function pick(d, v) {
    const set = state.sel[d.f.key];
    if (d.f.multi) { if (set.has(v)) set.delete(v); else set.add(v); }
    else { const had = set.has(v); set.clear(); if (!had) set.add(v); }
    refreshFilters();
    renderList();
    if (!d.f.multi) closeMenu(true);
    else {
      const o = [...d.list.querySelectorAll(".fopt")].find((x) => x.dataset.v === v);
      if (o) o.focus({ preventScroll: true });
    }
  }

  function openMenu(d) {
    if (openDim && openDim !== d) closeMenu(false);
    openDim = d;
    d.menu.hidden = false;
    d.menu.classList.remove("right");
    d.btn.setAttribute("aria-expanded", "true");
    if (d.menu.getBoundingClientRect().right > window.innerWidth - 8) d.menu.classList.add("right");
    $("#fscrim").hidden = false;
    const first = d.list.querySelector('.fopt[aria-selected="true"]') || d.list.querySelector('.fopt:not([aria-disabled="true"])');
    if (first) first.focus({ preventScroll: true });
  }

  function closeMenu(focusBtn) {
    if (!openDim) return;
    const d = openDim;
    openDim = null;
    d.menu.hidden = true;
    d.btn.setAttribute("aria-expanded", "false");
    $("#fscrim").hidden = true;
    if (focusBtn) d.btn.focus({ preventScroll: true });
  }

  function menuKeys(e, d) {
    const opts = [...d.list.querySelectorAll('.fopt:not([aria-disabled="true"])')];
    const i = opts.indexOf(document.activeElement);
    const go = (el) => { e.preventDefault(); if (el) el.focus({ preventScroll: true }); };
    if (e.key === "ArrowDown") go(opts[i + 1] || opts[0]);
    else if (e.key === "ArrowUp") go(opts[i - 1] || opts[opts.length - 1]);
    else if (e.key === "Home") go(opts[0]);
    else if (e.key === "End") go(opts[opts.length - 1]);
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
    else if (e.key === "Tab") closeMenu(false);
  }

  // Bấm ra ngoài danh sách thì đóng lại
  document.addEventListener("pointerdown", (e) => {
    if (openDim && e.target.id !== "fscrim" && !openDim.wrap.contains(e.target)) closeMenu(false);
  });
  $("#fscrim").addEventListener("click", () => closeMenu(true));

  function resetFilters() {
    state.q = "";
    FILTERS.forEach((f) => state.sel[f.key].clear());
    $("#search").value = "";
    refreshFilters();
    renderList();
  }
  $("#clearFilters").addEventListener("click", resetFilters);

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

  let gIndex = 0;
  const reduceMotion = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function updateGalleryUI() {
    const n = current ? current.images.length : 0;
    $("#gCount").textContent = n > 1 ? `${gIndex + 1} / ${n}` : "";
    $("#gPrev").disabled = gIndex <= 0;
    $("#gNext").disabled = gIndex >= n - 1;
    // Chủ shop: ảnh đang xem là ảnh chính thì hiện nhãn, không thì hiện nút đặt làm ảnh chính
    const gc = $("#gCover");
    if (isAdmin && n > 1) {
      gc.hidden = false;
      gc.innerHTML = gIndex === 0
        ? '<span class="cover-pill is-main">Ảnh chính</span>'
        : '<button type="button" class="cover-pill" id="gSetCover">Đặt làm ảnh chính</button>';
    } else gc.hidden = true;
    const box = $("#dThumbs");
    box.querySelectorAll(".thumb").forEach((b, k) => {
      const on = k === gIndex;
      b.setAttribute("aria-pressed", String(on));
      if (on) box.scrollLeft = b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2;
    });
  }

  function goTo(i, smooth = true) {
    const tr = $("#gTrack");
    const n = current ? Math.max(1, current.images.length) : 1;
    gIndex = Math.max(0, Math.min(n - 1, i));
    hideLens();
    const left = gIndex * tr.clientWidth;
    if (tr.scrollTo) tr.scrollTo({ left, behavior: smooth && !reduceMotion() ? "smooth" : "auto" });
    else tr.scrollLeft = left;
    updateGalleryUI();
  }

  function renderGallery(it, start = 0) {
    const urls = it.images;
    $("#gTrack").innerHTML = urls.length
      ? urls.map((u, i) =>
          `<div class="slide" role="group" aria-label="Ảnh ${i + 1} trên ${urls.length}">${imageHTML(u, it, 1200, i > 0)}</div>`).join("")
      : `<div class="slide">${PLACEHOLDER}</div>`;
    $("#dThumbs").innerHTML = urls.length > 1
      ? urls.map((u, i) =>
          `<button type="button" class="thumb${i === 0 ? " is-cover" : ""}" data-i="${i}" aria-label="Xem ảnh ${i + 1}${i === 0 ? " (ảnh chính)" : ""}" aria-pressed="false">${imageHTML(u, it, 200, true)}</button>`).join("")
      : "";
    $("#gallery").classList.toggle("is-multi", urls.length > 1);
    $("#gallery").classList.toggle("has-img", urls.length > 0);
    $("#gHint").textContent = canHover() ? "Rê chuột lên ảnh để phóng to" : "Chạm giữ vào ảnh để phóng to";
    goTo(start, false);
  }

  /* ---------- Kính lúp trên ảnh chính ----------
     Máy tính: rê chuột lên ảnh, lăn con lăn để đổi độ phóng đại.
     Điện thoại: chạm giữ khoảng 0,3 giây rồi kéo ngón tay, kính nằm phía trên ngón tay để không bị che. */
  const lens = $("#lens");
  const loupe = { level: CONFIG.ZOOM_LEVEL || 2.6, on: false, img: null, timer: 0, start: null, seen: false };
  const canHover = () => !!(window.matchMedia && window.matchMedia("(hover: hover)").matches);

  function hideLens() {
    clearTimeout(loupe.timer);
    loupe.on = false;
    loupe.start = null;
    lens.hidden = true;
    $("#gallery").classList.remove("is-zooming");
  }

  // Ảnh lớn hơn dùng riêng cho kính lúp, tải ngầm lần đầu rê chuột để nét hơn
  function lensSource(img) {
    const full = img.dataset.full;
    if (!full) return img.currentSrc || img.src;
    if (img._hi === "ok") return full;
    if (!img._hi) {
      img._hi = "loading";
      const p = new Image();
      p.referrerPolicy = "no-referrer";
      p.onload = () => { img._hi = "ok"; if (loupe.on && loupe.img === img) lens.style.backgroundImage = `url("${full}")`; };
      p.onerror = () => { img._hi = "fail"; };
      p.src = full;
    }
    return img.currentSrc || img.src;
  }

  // Đặt kính lúp theo vị trí con trỏ. Trả về false nếu con trỏ nằm ngoài vùng ảnh thật (phần viền trống).
  function lensAt(img, x, y, touch) {
    const r = img.getBoundingClientRect();
    const nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !nh || !r.width) return false;
    const s = Math.min(r.width / nw, r.height / nh);
    const dw = nw * s, dh = nh * s;
    const px = x - r.left - (r.width - dw) / 2;
    const py = y - r.top - (r.height - dh) / 2;
    if (px < 0 || py < 0 || px > dw || py > dh) return false;
    const L = lens.offsetWidth, R = L / 2, z = loupe.level;
    lens.style.backgroundSize = `${dw * z}px ${dh * z}px`;
    lens.style.backgroundPosition = `${R - px * z}px ${R - py * z}px`;
    const g = $("#gallery").getBoundingClientRect();
    const cx = Math.max(R, Math.min(g.width - R, x - g.left));
    const cy = Math.max(R, Math.min(g.height - R, y - g.top - (touch ? L * 0.95 : 0)));
    lens.style.transform = `translate(${cx - R}px, ${cy - R}px)`;
    return true;
  }

  function startLens(img, x, y, touch) {
    loupe.img = img;
    lens.style.backgroundImage = `url("${lensSource(img)}")`;
    lens.hidden = false;
    $("#gallery").classList.add("is-zooming");
    if (!lensAt(img, x, y, touch)) { hideLens(); return false; }
    loupe.on = true;
    if (!loupe.seen) { loupe.seen = true; $("#gallery").classList.add("seen"); }
    return true;
  }

  const slideImg = (el) => (el instanceof HTMLImageElement && el.closest(".slide") ? el : null);
  const gTrack = $("#gTrack");

  gTrack.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") {
      if (loupe.on) lensAt(loupe.img, e.clientX, e.clientY, true);
      else if (loupe.start && Math.hypot(e.clientX - loupe.start.x, e.clientY - loupe.start.y) > 10) {
        clearTimeout(loupe.timer); loupe.start = null; // người dùng đang vuốt sang ảnh khác, không phải chạm giữ
      }
      return;
    }
    const img = slideImg(e.target);
    if (!img) { hideLens(); return; }
    if (!loupe.on || loupe.img !== img) { startLens(img, e.clientX, e.clientY, false); }
    else if (!lensAt(img, e.clientX, e.clientY, false)) hideLens();
  });
  gTrack.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") hideLens(); });
  gTrack.addEventListener("wheel", (e) => {
    if (!loupe.on) return;
    e.preventDefault();
    loupe.level = Math.max(1.8, Math.min(5, loupe.level + (e.deltaY < 0 ? 0.3 : -0.3)));
    lensAt(loupe.img, e.clientX, e.clientY, false);
  }, { passive: false });

  gTrack.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch") return;
    const img = slideImg(e.target);
    if (!img) return;
    loupe.start = { x: e.clientX, y: e.clientY };
    clearTimeout(loupe.timer);
    loupe.timer = setTimeout(() => {
      const s = loupe.start;
      if (s && startLens(img, s.x, s.y, true) && navigator.vibrate) { try { navigator.vibrate(12); } catch { /* bỏ qua */ } }
    }, 280);
  });
  const endTouch = (e) => { if (e.pointerType === "touch") hideLens(); };
  gTrack.addEventListener("pointerup", endTouch);
  gTrack.addEventListener("pointercancel", endTouch);
  // Khi kính lúp đang bật, chặn việc ngón tay cuộn trang hoặc vuốt sang ảnh khác
  gTrack.addEventListener("touchmove", (e) => { if (loupe.on) e.preventDefault(); }, { passive: false });
  gTrack.addEventListener("contextmenu", (e) => { if (loupe.on || loupe.start) e.preventDefault(); });


  function openDetail(code) {
    const it = state.items.find((x) => x.code === code);
    if (!it) return false;
    const changed = current !== it;
    current = it;
    if (changed) { renderGallery(it, 0); resetUpload(); }
    updateAdminPanel();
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
    if (!dlg.open) { dlg.showModal(); dlg.focus({ preventScroll: true }); }
    // Chờ hộp thoại hiện ra rồi mới căn đúng vị trí ảnh (lúc đang ẩn thì chưa đo được chiều rộng)
    (window.requestAnimationFrame || setTimeout)(() => goTo(gIndex, false));
    return true;
  }

  function syncFromHash() {
    const m = location.hash.match(/^#ma=(.+)$/);
    if (m) {
      if (!openDetail(decodeURIComponent(m[1])) && dlg.open) dlg.close();
    } else if (dlg.open) dlg.close();
  }

  dlg.addEventListener("close", () => {
    hideLens();
    current = null;
    resetUpload();
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  $("#dClose").addEventListener("click", () => dlg.close());
  $("#dThumbs").addEventListener("click", (e) => {
    const b = e.target.closest(".thumb");
    if (b) goTo(Number(b.dataset.i));
  });
  $("#gPrev").addEventListener("click", () => goTo(gIndex - 1));
  $("#gNext").addEventListener("click", () => goTo(gIndex + 1));
  // Vuốt ảnh bằng tay: đọc vị trí cuộn để biết đang xem ảnh nào
  let ticking = false;
  $("#gTrack").addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    (window.requestAnimationFrame || setTimeout)(() => {
      ticking = false;
      const tr = $("#gTrack");
      if (!tr.clientWidth || !current) return;
      const i = Math.max(0, Math.min(current.images.length - 1, Math.round(tr.scrollLeft / tr.clientWidth)));
      if (i !== gIndex) { gIndex = i; updateGalleryUI(); }
    });
  }, { passive: true });
  dlg.addEventListener("keydown", (e) => {
    if (!current || current.images.length < 2) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(gIndex + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); goTo(gIndex - 1); }
  });
  window.addEventListener("resize", () => { if (dlg.open) goTo(gIndex, false); });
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


  /* ---------- Chế độ quản trị: tải ảnh hàng loạt (chỉ chủ shop) ---------- */
  const KEY_STORE = "vot_admin_key";
  const MAX_PICK = 40;
  const uploadReady = () => !isPlaceholder(CONFIG.UPLOAD_URL);
  let previewUrls = [];

  const readKey = () => { try { return localStorage.getItem(KEY_STORE) || ""; } catch { return ""; } };
  const saveKey = (k) => { try { k ? localStorage.setItem(KEY_STORE, k) : localStorage.removeItem(KEY_STORE); } catch { /* bỏ qua */ } };

  async function api(payload, key = adminKey) {
    const res = await fetch(CONFIG.UPLOAD_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ key, ...payload }),
    });
    let data;
    try { data = await res.json(); }
    catch { throw new Error("Không đọc được phản hồi từ Apps Script. Kiểm tra lại link và quyền truy cập khi triển khai (Who has access: Anyone)."); }
    if (!data.ok) throw new Error(data.error || "Có lỗi xảy ra.");
    return data;
  }

  function setAdmin(on, key) {
    isAdmin = on;
    adminKey = on ? key : "";
    saveKey(on ? key : "");
    $("#adminBar").hidden = !on;
    document.body.classList.toggle("is-admin", on);
    updateAdminPanel();
    updateGalleryUI();
  }

  function updateAdminPanel() { $("#dAdmin").hidden = !(isAdmin && current); }

  function setStatus(msg, kind) {
    const el = $("#dStatus");
    el.textContent = msg || "";
    el.className = "admin__status" + (kind ? " " + kind : "");
  }

  function resetUpload() {
    pending = [];
    previewUrls.forEach((u) => URL.revokeObjectURL(u));
    previewUrls = [];
    $("#dPreviews").innerHTML = "";
    $("#dFiles").value = "";
    $("#dUpload").disabled = true;
    setStatus("");
  }

  function showPreviews() {
    previewUrls.forEach((u) => URL.revokeObjectURL(u));
    previewUrls = pending.map((f) => URL.createObjectURL(f));
    $("#dPreviews").innerHTML = previewUrls.map((u) => `<img src="${u}" alt="">`).join("");
    $("#dUpload").disabled = !pending.length;
    setStatus(pending.length ? `Đã chọn ${pending.length} ảnh. Bấm Tải lên để gửi.` : "");
  }

  function addFiles(list) {
    const imgs = [...list].filter((f) => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic)$/i.test(f.name));
    for (const f of imgs) {
      if (pending.length >= MAX_PICK) { setStatus(`Mỗi lần chọn tối đa ${MAX_PICK} ảnh.`, "err"); break; }
      if (!pending.some((p) => p.name === f.name && p.size === f.size)) pending.push(f);
    }
    showPreviews();
  }

  const blobToPart = (blob, name, mime) =>
    new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve({ name, mime, data: String(r.result).split(",")[1] });
      r.onerror = () => reject(new Error(`Không đọc được ảnh ${name}.`));
      r.readAsDataURL(blob);
    });

  // Thu nhỏ ảnh còn tối đa 1600px và nén JPEG để tải nhanh, trang web cũng nhẹ hơn
  async function prepareImage(file) {
    const MAX = 1600;
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
      const w = Math.max(1, Math.round(bmp.width * scale));
      const h = Math.max(1, Math.round(bmp.height * scale));
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(bmp, 0, 0, w, h);
      const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.86));
      if (!blob) throw new Error("toBlob");
      return blobToPart(blob, file.name.replace(/\.\w+$/, "") + ".jpg", "image/jpeg");
    } catch {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(`Không xử lý được ảnh "${file.name}". Hãy chọn ảnh JPG, PNG hoặc WEBP.`);
      if (file.size > 3.5 * 1024 * 1024) throw new Error(`Ảnh "${file.name}" quá lớn và trình duyệt không thu nhỏ được.`);
      return blobToPart(file, file.name, file.type);
    }
  }

  function chunk(parts) {
    const out = [];
    let cur = [], size = 0;
    for (const p of parts) {
      if (cur.length >= 5 || (cur.length && size + p.data.length > 3000000)) { out.push(cur); cur = []; size = 0; }
      cur.push(p); size += p.data.length;
    }
    if (cur.length) out.push(cur);
    return out;
  }

  async function doUpload() {
    const it = current;
    if (!it || !pending.length || !isAdmin) return;
    const queue = [...pending];
    const btn = $("#dUpload");
    btn.disabled = true;
    let done = 0;
    try {
      const parts = [];
      for (let i = 0; i < queue.length; i++) {
        setStatus(`Đang xử lý ảnh ${i + 1}/${queue.length}...`);
        parts.push(await prepareImage(queue[i]));
      }
      for (const batch of chunk(parts)) {
        setStatus(`Đang tải lên ${done + 1} đến ${done + batch.length} trên ${parts.length} ảnh...`);
        const r = await api({ action: "upload", code: it.code, files: batch.map(({ mime, data }) => ({ mime, data })) });
        it.images.push(...r.urls);
        done += batch.length;
      }
      pending = [];
      showPreviews();
      setStatus(`Đã tải lên ${done} ảnh cho mã ${it.code}. Khách sẽ thấy ảnh mới sau vài phút.`, "ok");
      toast(`Đã tải lên ${done} ảnh`);
    } catch (err) {
      setStatus((done ? `Đã tải lên ${done} ảnh, nhưng gặp lỗi: ` : "Lỗi: ") + err.message, "err");
      btn.disabled = !pending.length;
    } finally {
      // Sau khi tải lên, chuyển tới ảnh mới đầu tiên để chủ shop thấy ngay kết quả
      if (done && current === it) renderGallery(it, it.images.length - done);
      if (done) renderList();
    }
  }

  // Đặt ảnh đang xem làm ảnh chính: Apps Script đưa link ảnh lên đầu ô "Link ảnh" trong sheet
  async function makeCover() {
    const it = current;
    const btn = $("#gSetCover");
    if (!it || !btn || !isAdmin || gIndex <= 0) return;
    const url = it.images[gIndex];
    btn.disabled = true;
    btn.textContent = "Đang lưu...";
    try {
      const r = await api({ action: "setcover", code: it.code, url });
      // Danh sách từ Apps Script là bản mới nhất (có cả ảnh vừa tải lên mà trang chưa kịp cập nhật)
      it.images = r.urls && r.urls.length ? r.urls : [url, ...it.images.filter((_, i) => i !== gIndex)];
      if (current === it) renderGallery(it, 0);
      renderList();
      toast("Đã đặt làm ảnh chính. Danh sách của khách cập nhật sau vài phút.");
    } catch (err) {
      btn.disabled = false;
      btn.textContent = "Đặt làm ảnh chính";
      setStatus("Lỗi đặt ảnh chính: " + err.message, "err");
      toast("Chưa đặt được ảnh chính");
    }
  }
  $("#gCover").addEventListener("click", (e) => { if (e.target.closest("#gSetCover")) makeCover(); });

  const adminDlg = $("#adminDlg");

  function openUnlock() {
    $("#adminMsg").textContent = uploadReady() ? "" : 'Chưa điền UPLOAD_URL trong script.js. Xem README.md, mục "Tải ảnh hàng loạt".';
    $("#adminKey").value = "";
    if (!adminDlg.open) adminDlg.showModal();
    $("#adminKey").focus();
  }

  function dropAdminParam() {
    const p = new URLSearchParams(location.search);
    p.delete(CONFIG.ADMIN_PARAM);
    const q = p.toString();
    history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
  }

  async function doUnlock() {
    const msg = $("#adminMsg");
    msg.textContent = "";
    if (!uploadReady()) { msg.textContent = 'Chưa điền UPLOAD_URL trong script.js. Xem README.md, mục "Tải ảnh hàng loạt".'; return; }
    const key = $("#adminKey").value.trim();
    if (!key) { msg.textContent = "Bạn chưa nhập mã."; return; }
    const btn = $("#adminGo");
    btn.disabled = true; btn.textContent = "Đang kiểm tra...";
    try {
      await api({ action: "ping" }, key);
      setAdmin(true, key);
      $("#adminKey").value = "";
      adminDlg.close();
      dropAdminParam();
      toast("Đã mở chế độ quản trị");
    } catch (err) { msg.textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = "Mở khóa"; }
  }

  async function restoreAdmin() {
    const k = readKey();
    if (k && uploadReady()) {
      try { await api({ action: "ping" }, k); setAdmin(true, k); }
      catch (err) { if (/Mã quản trị/.test(err.message)) saveKey(""); }
    }
    if (!isAdmin && new URLSearchParams(location.search).has(CONFIG.ADMIN_PARAM)) openUnlock();
  }

  $("#adminGo").addEventListener("click", doUnlock);
  $("#adminKey").addEventListener("keydown", (e) => { if (e.key === "Enter") doUnlock(); });
  $("#adminCancel").addEventListener("click", () => { adminDlg.close(); dropAdminParam(); });
  $("#adminOut").addEventListener("click", () => { setAdmin(false); resetUpload(); toast("Đã thoát chế độ quản trị"); });
  $("#dFiles").addEventListener("change", (e) => addFiles(e.target.files));
  $("#dUpload").addEventListener("click", doUpload);
  const drop = $("#dDrop");
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("is-over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("is-over"); }));
  drop.addEventListener("drop", (e) => addFiles(e.dataTransfer.files));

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
    buildFilters();
    renderList();
    syncFromHash();
  }

  /* ---------- Khởi động ---------- */
  document.title = CONFIG.SHOP_NAME;
  $("#shopName").textContent = CONFIG.SHOP_NAME;
  $("#shopTagline").textContent = CONFIG.TAGLINE;
  if (CONFIG.LOGO_URL) {
    const logo = $("#shopLogo");
    logo.onerror = () => { logo.hidden = true; };
    logo.src = CONFIG.LOGO_URL;
    logo.hidden = false;
  }
  $("#trust").innerHTML = (CONFIG.COMMITMENTS || []).map((t) => `<li>${esc(t)}</li>`).join("");
  $("#contactTop").innerHTML = contactHTML("top");
  $("#footContact").innerHTML = contactHTML("dialog");
  if (hasContact()) {
    $("#dock").innerHTML = contactHTML("dock");
    $("#dock").classList.add("on");
    document.body.classList.add("has-dock");
  }
  $("#search").addEventListener("input", (e) => { state.q = e.target.value; refreshFilters(); renderList(); });
  $("#sort").addEventListener("change", (e) => { state.sort = e.target.value; renderList(); });
  load();
  restoreAdmin();
})();
