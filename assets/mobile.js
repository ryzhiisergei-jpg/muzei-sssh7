/* Мобильное управление и адаптивный интерфейс виртуального музея.
   Подключается только в версии для сайта; сам решает, нужен ли он. */
(function () {
  "use strict";

  var isTouch = ("ontouchstart" in window) || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  var m = window.__museum;
  if (!m) return;

  var css = [
    "body { overscroll-behavior: none; }",
    ".mobile-only { display: none; }",
    /* компактный интерфейс на узких экранах */
    "@media (max-width: 900px) {",
    "  #hud { top: 8px; left: 50%; transform: translateX(-50%); min-width: 0; width: calc(100% - 68px); padding: 6px 10px 7px; }",
    "  #hud .cap { display: none; }",
    "  #hud .room { font-size: 15px; margin-top: 0; }",
    "  #hud .sub { font-size: 10.5px; }",
    "  #halls { display: none; }",
    "  #halls.open { display: block; top: 56px; left: 8px; width: 244px; max-height: 76vh; overflow: auto; z-index: 44; }",
    "  #tools { top: 56px; left: 50%; right: auto; transform: translateX(-50%); width: auto; max-width: calc(100% - 12px); padding: 5px 6px; display: flex; flex-wrap: wrap; justify-content: center; gap: 5px; z-index: 31; }",
    "  #tools button { display: inline-block; width: auto; margin: 0; font-size: 10px; padding: 6px 9px; text-align: center; white-space: nowrap; }",
    "  #tools .note { display: none; }",
    "  #tools .note { display: none; }",
    "  #hint { display: none; }",
    "  .mobile-only { display: flex; }",
    "  #start .coverbar { padding: 12px 14px 14px; }",
    "  #start button.begin { font-size: 16px; padding: 12px 26px; }",
    "  #start .keys { font-size: 11px; }",
    "}",
    /* кнопки управления */
    "#mmMenu { position: absolute; top: 8px; left: 8px; z-index: 46; width: 44px; height: 44px; padding: 0; display: none;",
    "  align-items: center; justify-content: center; font-size: 18px; line-height: 1; color: #f0e2c2;",
    "  background: linear-gradient(180deg, rgba(46,38,28,.94), rgba(26,21,15,.95));",
    "  border: 1px solid #b99a55; border-radius: 10px; cursor: pointer; }",
    "@media (max-width: 900px) { #mmMenu { display: flex; } }",
    "#mmPad { position: absolute; inset: auto 0 0 0; z-index: 30; display: none; pointer-events: none; }",
    "#mmPad.on { display: block; }",
    "#mmPad .grp { position: absolute; bottom: max(14px, env(safe-area-inset-bottom)); display: flex; gap: 10px; pointer-events: auto; }",
    "#mmPad .left { left: 14px; flex-direction: column; }",
    "#mmPad .right { right: 14px; flex-direction: column; align-items: flex-end; }",
    "#mmPad .row { display: flex; gap: 10px; }",
    ".mmBtn { width: 56px; height: 56px; border-radius: 14px; border: 1px solid rgba(201,162,74,.75);",
    "  background: rgba(22,17,11,.72); color: #f3e6c8; font-size: 22px; line-height: 1;",
    "  display: flex; align-items: center; justify-content: center; user-select: none; -webkit-user-select: none;",
    "  touch-action: none; -webkit-tap-highlight-color: transparent; }",
    ".mmBtn.wide { width: 74px; font-size: 15px; letter-spacing: .04em; }",
    ".mmBtn:active, .mmBtn.pressed { background: rgba(201,162,74,.35); transform: scale(.96); }",
    "#mmTip { position: absolute; left: 50%; bottom: 150px; transform: translateX(-50%); z-index: 31;",
    "  padding: 8px 14px; border-radius: 10px; font-size: 12.5px; color: #f0e2c2; text-align: center; max-width: 280px;",
    "  background: rgba(22,17,11,.82); border: 1px solid rgba(201,162,74,.55); pointer-events: none;",
    "  opacity: 0; transition: opacity .35s; }",
    "#mmTip.show { opacity: 1; }",
    "canvas, #app { touch-action: none; }",
    "body.mm-modal #tools, body.mm-modal #halls { display: none !important; }",
    "/* пока открыта карточка — панели управления не мешают */",
    "#overlay.show ~ #mmPad, #overlay.show ~ #mmMenu, #overlay.show ~ #mmTip { display: none !important; }",
    "@media (max-width: 900px) {",
    "  .modal { padding: 16px 16px 18px; width: 100%; max-height: 88vh; }",
    "  .modal h2 { font-size: 19px; }",
    "  .modal .text { font-size: 14px; line-height: 1.62; }",
    "  .modal .actions { flex-direction: column; gap: 8px; }",
    "  .modal .actions .act { width: 100%; }",
    "}"
  ].join("\n");

  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var keysLine = document.querySelector("#start .keys");
  var keysOriginal = keysLine ? keysLine.innerHTML : "";
  var keysTouch = "<b>Палец</b> — осмотреться · <b>касание пола</b> — идти · <b>E</b> — изучить экспонат";
  var hintApplied = false;

  function applyResponsive() {
    var narrow = window.innerWidth <= 900 || isTouch;
    var padEl = document.getElementById("mmPad");
    if (narrow) {
      if (!hintApplied && keysLine) { keysLine.innerHTML = keysTouch; hintApplied = true; }
      if (padEl) padEl.classList.add("on");
    } else if (!isTouch) {
      if (hintApplied && keysLine) { keysLine.innerHTML = keysOriginal; hintApplied = false; }
      if (padEl) padEl.classList.remove("on");
    }
  }

  applyResponsive();

  // кнопка меню залов (на узких экранах)
  var suppressTap = false;
  var menuBtn = document.createElement("button");
  menuBtn.id = "mmMenu";
  menuBtn.type = "button";
  menuBtn.setAttribute("aria-label", "Залы музея");
  menuBtn.textContent = "☰";
  document.body.appendChild(menuBtn);

  function updateMenuIcon() {
    var box = document.getElementById("halls");
    var open = !!(box && box.classList.contains("open"));
    menuBtn.textContent = open ? "✕" : "☰";
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function closeMenu() {
    var box = document.getElementById("halls");
    if (box && box.classList.contains("open")) box.classList.remove("open");
    updateMenuIcon();
  }

  menuBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    var box = document.getElementById("halls");
    if (!box) return;
    box.classList.toggle("open");
    updateMenuIcon();
  });

  // касание вне меню закрывает его; список залов закрывается после выбора
  document.addEventListener("pointerdown", function (e) {
    var box = document.getElementById("halls");
    if (!box || !box.classList.contains("open")) return;
    var t = e.target;
    if (t && t.closest && t.closest("#halls, #mmMenu")) return;
    closeMenu();
    suppressTap = true;
  }, true);

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (t && t.closest && t.closest("#halls .hallrow")) {
      setTimeout(closeMenu, 0);
    }
  }, true);

  // панель кнопок для сенсорных экранов
  var pad = document.createElement("div");
  pad.id = "mmPad";
  pad.innerHTML =
    '<div class="grp left">' +
    '  <div class="row"><button class="mmBtn" data-key="ArrowUp" aria-label="Идти вперёд">↑</button></div>' +
    '  <div class="row"><button class="mmBtn" data-key="ArrowDown" aria-label="Идти назад">↓</button></div>' +
    '</div>' +
    '<div class="grp right">' +
    '  <div class="row">' +
    '    <button class="mmBtn" data-key="ArrowLeft" aria-label="Повернуть влево">⟲</button>' +
    '    <button class="mmBtn" data-key="ArrowRight" aria-label="Повернуть вправо">⟳</button>' +
    '  </div>' +
    '  <div class="row"><button class="mmBtn wide" data-key="KeyE" aria-label="Изучить экспонат">E</button></div>' +
    '</div>';
  document.body.appendChild(pad);

  var tip = document.createElement("div");
  tip.id = "mmTip";
  tip.textContent = "Проведите пальцем — осмотреться. Коснитесь пола — идти, второй раз — шаг.";
  document.body.appendChild(tip);

  function showTip() {
    tip.classList.add("show");
    setTimeout(function () { tip.classList.remove("show"); }, 6000);
  }

  var touchBound = false;

  function enableTouch() {
    if (touchBound) return;
    applyResponsive();
    pad.classList.add("on");
    var canvas = document.querySelector("#app canvas");
    if (!canvas) { setTimeout(enableTouch, 300); return; }
    touchBound = true;

    // облегчаем графику на телефонах
    try {
      if (m.renderer) {
        m.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        if (m.renderer.shadowMap) m.renderer.shadowMap.enabled = false;
      }
    } catch (e) {}

    var start = null, moved = false, lastX = 0, lastY = 0;
    var appEl = document.getElementById("app") || canvas;

    function onUI(el) {
      return !!(el && el.closest && el.closest(".panel, .mmBtn, #mmMenu, #overlay, #start"));
    }

    appEl.addEventListener("pointerdown", function (e) {
      if (suppressTap) { suppressTap = false; return; }
      if (onUI(e.target)) return;
      if (e.pointerType === "mouse") return;
      start = { x: e.clientX, y: e.clientY, t: Date.now() };
      lastX = e.clientX; lastY = e.clientY; moved = false;
      try { appEl.setPointerCapture(e.pointerId); } catch (err) {}
      if (e.pointerType !== "mouse") e.preventDefault();
    }, { passive: false });

    appEl.addEventListener("pointermove", function (e) {
      if (!start) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      if (Math.abs(e.clientX - start.x) > 8 || Math.abs(e.clientY - start.y) > 8) moved = true;
      if (m.look) m.look(-dx * 0.0045, -dy * 0.0038);
      if (e.pointerType !== "mouse") e.preventDefault();
    }, { passive: false });

    appEl.addEventListener("pointerup", function (e) {
      if (!start) return;
      var dt = Date.now() - start.t;
      var pt = start;
      start = null;
      if (!moved && dt < 500 && m.click && m.state && m.state.phase === "play") {
        m.click(pt.x, pt.y);
      }
    });

    appEl.addEventListener("pointercancel", function () { start = null; });

    showTip();
  }

  // кнопки: держим «виртуальную клавишу», пока палец на кнопке
  Array.prototype.forEach.call(pad.querySelectorAll(".mmBtn"), function (btn) {
    var code = btn.getAttribute("data-key");
    function down(e) {
      e.preventDefault();
      btn.classList.add("pressed");
      if (code === "KeyE") {
        window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyE", key: "e", bubbles: true }));
        window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyE", key: "e", bubbles: true }));
      } else if (m.press) {
        m.press(code, true);
      }
    }
    function up(e) {
      if (e) e.preventDefault();
      btn.classList.remove("pressed");
      if (code !== "KeyE" && m.press) m.press(code, false);
    }
    btn.addEventListener("touchstart", down, { passive: false });
    btn.addEventListener("touchend", up, { passive: false });
    btn.addEventListener("touchcancel", up, { passive: false });
    btn.addEventListener("mousedown", down);
    btn.addEventListener("mouseup", up);
    btn.addEventListener("mouseleave", up);
  });

  // тап по кнопке меню не должен прокручивать страницу
  document.addEventListener("gesturestart", function (e) { e.preventDefault(); }, { passive: false });

  // при открытии карточки сворачиваем меню залов
  var overlayEl = document.getElementById("overlay");
  var hallsPanel = document.getElementById("halls");
  if (overlayEl && hallsPanel && window.MutationObserver) {
    new MutationObserver(function () {
      var open = overlayEl.classList.contains("show");
      if (open) hallsPanel.classList.remove("open");
      document.body.classList.toggle("mm-modal", open);
    }).observe(overlayEl, { attributes: true, attributeFilter: ["class"] });
  }

  // своя подсказка «как управлять» для телефона
  function openMobileHelp() {
    var modal = document.getElementById("modal");
    if (!modal) return;
    modal.innerHTML =
      '<div class="cap">Помощь</div>' +
      '<h2>Как осматривать музей</h2>' +
      '<div class="text">Проведите пальцем по экрану — осмотреться. Кнопки ⟲ ⟳ поворачивают камеру, ↑ ↓ — идут вперёд и назад.\n\n' +
      'Коснитесь пола: появится светящаяся метка, второе касание перенесёт вас в это место.\n\n' +
      'Коснитесь стенда — подойдёте к нему, и откроется карточка экспоната. То же делает кнопка E внизу справа.\n\n' +
      'Меню ☰ слева вверху — список залов, книга отзывов и пополнение коллекции.\n\n' +
      'Дверь в конце зала ведёт в следующий зал.</div>' +
      '<div class="actions"><button class="act" id="mmHelpOk">Понятно</button></div>';
    overlayEl.classList.add("show");
    m.state.phase = "modal";
    var ok = document.getElementById("mmHelpOk");
    if (ok) ok.onclick = function () { m.closeModal(); };
  }

  if (window.innerWidth <= 900 || isTouch) {
    var helpBtn = document.getElementById("btnHelp");
    if (helpBtn) {
      helpBtn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openMobileHelp();
      }, true);
    }
  }

  window.addEventListener("resize", function () { applyResponsive(); enableTouch(); });
  window.addEventListener("orientationchange", function () { setTimeout(function () { applyResponsive(); enableTouch(); }, 250); });

  if (document.readyState === "complete") enableTouch();
  else window.addEventListener("load", enableTouch);
  setTimeout(enableTouch, 1200);
})();
