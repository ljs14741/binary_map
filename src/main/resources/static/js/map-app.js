(() => {
  const SHARE_IMAGE = "https://binaryworld.kr/img/radish.png";
  const KAKAO_KEY = "8b68c737be6b8e9a8007c61ee6f9b8da";
  const MAPS_KEY = "coupleMaps.v2";

  function track(name, params) {
    try {
      if (typeof window.gtag === "function") {
        window.gtag("event", name, params || {});
      }
    } catch (error) {
      // 계측 실패는 화면 동작을 막지 않는다
    }
  }

  function showToast(message, ms) {
    let toast = document.querySelector(".map-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "map-toast";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-on");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("is-on"), ms || 2600);
  }

  /** 주소의 한 번 쓰는 표시(login=ok, new=1)를 읽고 지움. 새로고침·공유 때 다시 안 뜨게 */
  function takeQuery(name) {
    const url = new URL(window.location.href);
    const value = url.searchParams.get(name) || "";
    if (value) {
      url.searchParams.delete(name);
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    }
    return value;
  }

  const DRAFT_KEY = "coupleMapDraft";

  /** 카카오 로그인 다녀오는 동안 만들기 폼에 적던 값. 탭을 닫으면 사라지게 sessionStorage */
  function saveDraft(data) {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    } catch (error) {
      // 저장 못 해도 로그인은 진행
    }
  }

  function takeDraft() {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      sessionStorage.removeItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function listMaps() {
    try {
      return JSON.parse(localStorage.getItem(MAPS_KEY) || "[]");
    } catch (error) {
      return [];
    }
  }

  function saveMap(entry) {
    const maps = listMaps().filter((item) => item.id !== entry.id);
    maps.unshift(entry);
    localStorage.setItem(MAPS_KEY, JSON.stringify(maps.slice(0, 20)));
  }

  function removeMap(id) {
    localStorage.setItem(MAPS_KEY, JSON.stringify(listMaps().filter((item) => item.id !== id)));
    localStorage.removeItem("coupleJoin_" + id);
  }

  /** 죽은 지도를 localStorage에서 걷어내고, 살아 있는 지도는 서버 뷰까지 붙여서 돌려준다. */
  async function pruneMaps() {
    const maps = listMaps();
    const alive = [];
    await Promise.all(maps.map(async (item) => {
      try {
        const view = await api("/api/maps/" + item.id, { token: item.token });
        alive.push({ ...item, view });
      } catch (error) {
        localStorage.removeItem("coupleJoin_" + item.id);
      }
    }));
    localStorage.setItem(
      MAPS_KEY,
      JSON.stringify(alive.map(({ id, token, name }) => ({ id, token, name })))
    );
    return alive;
  }

  function tokenOf(id) {
    const found = listMaps().find((item) => item.id === id);
    return found ? found.token : "";
  }

  const PREFILL_KEY = "coupleMapPrefill";

  /** 친구 지도에 합류한 정보로 내 지도를 바로 만들게 넘겨 둔다 */
  function savePrefill(data) {
    try {
      localStorage.setItem(PREFILL_KEY, JSON.stringify(data || {}));
    } catch (error) {
      // 저장 실패는 무시
    }
  }

  function takePrefill() {
    try {
      const raw = localStorage.getItem(PREFILL_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function clearPrefill() {
    try {
      localStorage.removeItem(PREFILL_KEY);
    } catch (error) {
      // 무시
    }
  }

  function joinedName(id) {
    return localStorage.getItem("coupleJoin_" + id) || "";
  }

  function setJoined(id, name) {
    if (!name) {
      localStorage.removeItem("coupleJoin_" + id);
      return;
    }
    localStorage.setItem("coupleJoin_" + id, name);
  }

  function loginUrl(next) {
    return "/login/kakao?next=" + encodeURIComponent(next || window.location.pathname + window.location.hash);
  }

  function loadSigungus() {
    const node = document.getElementById("sigungus-json");
    try {
      return node ? JSON.parse(node.textContent || "[]") : [];
    } catch (error) {
      return [];
    }
  }

  const sigungus = loadSigungus();

  /** 마지막 글자 받침 여부. 영문·숫자는 읽는 소리로(L·M·N·R, 0·1·3·6·7·8 은 받침). 서버 Josa 와 같은 규칙 */
  function hasBatchim(word) {
    const last = String(word || "").trim().slice(-1);
    if (!last) {
      return false;
    }
    const code = last.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      return (code - 0xac00) % 28 > 0;
    }
    return /[lmnr013678]/i.test(last);
  }

  /** 이름 뒤 조사. josa("민준", "이랑", "랑") → "민준이랑" */
  function josa(word, withBatchim, without) {
    return `${word}${hasBatchim(word) ? withBatchim : without}`;
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function closeCustomSelects(except) {
    document.querySelectorAll(".map-select.is-open").forEach((wrap) => {
      if (wrap !== except) {
        wrap.classList.remove("is-open");
      }
    });
  }

  function refreshCustomSelect(select) {
    const wrap = select.closest(".map-select");
    if (!wrap) {
      return;
    }
    const btn = wrap.querySelector(".map-select-btn");
    const menu = wrap.querySelector(".map-select-menu");
    if (!btn || !menu) {
      return;
    }
    menu.innerHTML = [...select.options].map((opt) => {
      const on = opt.value === select.value ? " is-on" : "";
      const disabled = opt.disabled || opt.value === "" ? " is-disabled" : "";
      return `<li class="${on}${disabled}" data-value="${escapeHtml(opt.value)}" role="option">${escapeHtml(opt.textContent)}</li>`;
    }).join("");
    const picked = select.selectedOptions[0];
    btn.textContent = picked ? picked.textContent : "골라 주세요";
    btn.classList.toggle("is-placeholder", !select.value);
  }

  function useNativeSelect() {
    return window.matchMedia("(pointer: coarse)").matches
      || window.matchMedia("(hover: none)").matches;
  }

  function enhanceSelect(select) {
    if (!select || select.closest(".map-select") || useNativeSelect()) {
      return;
    }
    const wrap = document.createElement("div");
    wrap.className = "map-select";
    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "map-select-btn";
    btn.setAttribute("aria-haspopup", "listbox");

    const menu = document.createElement("ul");
    menu.className = "map-select-menu";
    menu.setAttribute("role", "listbox");

    wrap.appendChild(btn);
    wrap.appendChild(menu);

    select.addEventListener("invalid", () => {
      wrap.classList.add("is-invalid");
    });
    select.addEventListener("change", () => {
      wrap.classList.remove("is-invalid");
    });

    btn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const open = !wrap.classList.contains("is-open");
      closeCustomSelects();
      wrap.classList.toggle("is-open", open);
    });
    menu.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const item = event.target.closest("li");
      if (!item || item.classList.contains("is-disabled")) {
        return;
      }
      select.value = item.dataset.value || "";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      refreshCustomSelect(select);
      wrap.classList.remove("is-open");
      btn.focus();
    });
    refreshCustomSelect(select);
  }

  if (!window.__mapSelectBound) {
    window.__mapSelectBound = true;
    document.addEventListener("click", (event) => {
      if (!event.target.closest(".map-select")) {
        closeCustomSelects();
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeCustomSelects();
      }
    });
  }

  function bindRegionSelects(sidoEl, gunguEl, selectedCode) {
    if (!sidoEl || !gunguEl) {
      return;
    }
    enhanceSelect(sidoEl);
    enhanceSelect(gunguEl);
    if (selectedCode) {
      sidoEl.value = selectedCode.slice(0, 2);
      gunguEl.dataset.selected = selectedCode;
    }
    const fill = () => {
      const sido = sidoEl.value;
      const list = sigungus.filter((item) => item.sidoCode === sido);
      const current = gunguEl.dataset.selected || gunguEl.value || "";
      gunguEl.innerHTML = `<option value="">시군구를 골라 주세요</option>`
        + list.map((item) => `<option value="${item.code}">${escapeHtml(item.label)}</option>`).join("");
      if (current && list.some((item) => item.code === current)) {
        gunguEl.value = current;
      } else {
        gunguEl.value = "";
      }
      refreshCustomSelect(sidoEl);
      refreshCustomSelect(gunguEl);
    };
    if (!sidoEl.dataset.bound) {
      sidoEl.dataset.bound = "true";
      sidoEl.addEventListener("change", () => {
        gunguEl.dataset.selected = "";
        fill();
      });
    }
    fill();
  }

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function todayDate() {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), today.getDate());
  }

  function birthIso(year, month, day) {
    if (!year || !month || !day) {
      return "";
    }
    return `${year}-${pad2(month)}-${pad2(day)}`;
  }

  function parseBirthIso(value) {
    const text = Array.isArray(value)
      ? birthIso(value[0], value[1], value[2])
      : String(value || "").trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.slice(0, 10));
    if (!match) {
      return "";
    }
    return `${match[1]}-${match[2]}-${match[3]}`;
  }

  function parseBirthTyped(raw, minYear, maxYear) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (digits.length === 6) {
      const yy = Number(digits.slice(0, 2));
      const y2000 = 2000 + yy;
      const year = y2000 <= maxYear && y2000 >= minYear ? y2000 : 1900 + yy;
      return parseBirthTyped(`${year}${digits.slice(2)}`, minYear, maxYear);
    }
    if (digits.length !== 8) {
      return "";
    }
    return birthIso(digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8));
  }

  function formatBirthDigits(iso) {
    const parsed = parseBirthIso(iso);
    return parsed ? parsed.replace(/-/g, "") : "";
  }

  function formatBirthTyping(raw) {
    return String(raw || "").replace(/\D/g, "").slice(0, 8);
  }

  function isValidBirthIso(iso, minYear, maxDate) {
    const parsed = parseBirthIso(iso);
    if (!parsed) {
      return false;
    }
    const year = Number(parsed.slice(0, 4));
    const month = Number(parsed.slice(5, 7));
    const day = Number(parsed.slice(8, 10));
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      return false;
    }
    if (year < minYear || date > maxDate) {
      return false;
    }
    return true;
  }

  function fillBirthDays(ui) {
    const year = Number(ui.year.value) || 0;
    const month = Number(ui.month.value) || 0;
    const max = year && month ? new Date(year, month, 0).getDate() : 31;
    const keep = ui.day.value;
    if (ui.day.dataset.maxDays === String(max) && ui.day.options.length === max + 1) {
      if (keep && Number(keep) > max) {
        ui.day.value = "";
      }
      return;
    }
    ui.day.dataset.maxDays = String(max);
    ui.day.innerHTML = `<option value="">일</option>`
      + Array.from({ length: max }, (_, index) => {
        const day = index + 1;
        return `<option value="${day}">${day}일</option>`;
      }).join("");
    if (keep && Number(keep) <= max) {
      ui.day.value = keep;
    }
  }

  function writeBirthValue(el, iso) {
    const ui = el._birth;
    ui.lock = true;
    ui.valueDesc.set.call(el, iso || "");
    ui.lock = false;
  }

  function setBirthValidity(ui, iso) {
    const pickIso = birthIso(ui.year.value, ui.month.value, ui.day.value);
    const pickOk = !pickIso || isValidBirthIso(pickIso, ui.minYear, ui.maxDate);
    ui.year.setCustomValidity(pickOk ? "" : "생년월일을 확인해 주세요.");
    const typedDigits = String(ui.typed.value || "").replace(/\D/g, "");
    const typedIso = parseBirthTyped(ui.typed.value, ui.minYear, ui.maxDate.getFullYear());
    const typedOk = typedDigits.length < 8 || isValidBirthIso(typedIso || iso, ui.minYear, ui.maxDate);
    ui.typed.setCustomValidity(typedOk ? "" : "생년월일을 확인해 주세요.");
  }

  function commitBirthSelects(el) {
    const ui = el._birth;
    fillBirthDays(ui);
    const iso = birthIso(ui.year.value, ui.month.value, ui.day.value);
    if (!iso) {
      writeBirthValue(el, "");
      setBirthValidity(ui, "");
      return;
    }
    if (!isValidBirthIso(iso, ui.minYear, ui.maxDate)) {
      writeBirthValue(el, "");
      setBirthValidity(ui, iso);
      return;
    }
    writeBirthValue(el, iso);
    ui.typed.value = formatBirthDigits(iso);
    setBirthValidity(ui, iso);
  }

  function commitBirthTyped(el, draft) {
    const ui = el._birth;
    const iso = parseBirthTyped(draft, ui.minYear, ui.maxDate.getFullYear());
    if (!iso) {
      if (!String(draft || "").replace(/\D/g, "")) {
        writeBirthValue(el, "");
        setBirthValidity(ui, "");
      }
      return false;
    }
    if (!isValidBirthIso(iso, ui.minYear, ui.maxDate)) {
      setBirthValidity(ui, iso);
      return false;
    }
    ui.lock = true;
    ui.year.value = String(Number(iso.slice(0, 4)));
    ui.month.value = String(Number(iso.slice(5, 7)));
    fillBirthDays(ui);
    ui.day.value = String(Number(iso.slice(8, 10)));
    ui.lock = false;
    writeBirthValue(el, iso);
    ui.typed.value = formatBirthDigits(iso);
    setBirthValidity(ui, iso);
    return true;
  }

  function syncBirthFromValue(el) {
    const ui = el._birth;
    if (!ui || ui.lock) {
      return;
    }
    const iso = parseBirthIso(ui.valueDesc.get.call(el));
    ui.lock = true;
    if (iso && isValidBirthIso(iso, ui.minYear, ui.maxDate)) {
      ui.year.value = String(Number(iso.slice(0, 4)));
      ui.month.value = String(Number(iso.slice(5, 7)));
      fillBirthDays(ui);
      ui.day.value = String(Number(iso.slice(8, 10)));
      if (document.activeElement !== ui.typed) {
        ui.typed.value = formatBirthDigits(iso);
      }
      setBirthValidity(ui, iso);
    } else if (!iso && document.activeElement !== ui.typed) {
      ui.year.value = "";
      ui.month.value = "";
      fillBirthDays(ui);
      ui.day.value = "";
      ui.typed.value = "";
      setBirthValidity(ui, "");
    }
    ui.lock = false;
  }

  function mountBirthPicker(el) {
    const minYear = 1920;
    const maxDate = todayDate();
    const maxYear = maxDate.getFullYear();
    const valueDesc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");

    const wrap = document.createElement("div");
    wrap.className = "map-birth";

    const picks = document.createElement("div");
    picks.className = "map-birth-picks";

    const year = document.createElement("select");
    year.className = "map-birth-year";
    year.setAttribute("aria-label", "출생연도");
    year.required = true;
    year.innerHTML = `<option value="">출생연도</option>`
      + Array.from({ length: maxYear - minYear + 1 }, (_, index) => {
        const value = maxYear - index;
        return `<option value="${value}">${value}년</option>`;
      }).join("");

    const month = document.createElement("select");
    month.className = "map-birth-month";
    month.setAttribute("aria-label", "월");
    month.required = true;
    month.innerHTML = `<option value="">월</option>`
      + Array.from({ length: 12 }, (_, index) => {
        const value = index + 1;
        return `<option value="${value}">${value}월</option>`;
      }).join("");

    const day = document.createElement("select");
    day.className = "map-birth-day";
    day.setAttribute("aria-label", "일");
    day.required = true;
    day.innerHTML = `<option value="">일</option>`
      + Array.from({ length: 31 }, (_, index) => {
        const value = index + 1;
        return `<option value="${value}">${value}일</option>`;
      }).join("");

    const typed = document.createElement("input");
    typed.type = "text";
    typed.className = "map-birth-typed";
    typed.inputMode = "numeric";
    typed.autocomplete = "bday";
    typed.placeholder = "19960710";
    typed.maxLength = 10;
    typed.setAttribute("enterkeyhint", "done");
    typed.setAttribute("aria-label", "생년월일 직접 입력");

    picks.append(year, month, day);
    wrap.append(picks, typed);

    el.type = "hidden";
    el.required = false;
    el.removeAttribute("min");
    el.removeAttribute("max");
    const shell = el.closest(".map-date-shell");
    const host = shell || el;
    host.parentNode.insertBefore(wrap, host);
    wrap.appendChild(el);
    if (shell) {
      shell.remove();
    }

    el._birth = { year, month, day, typed, minYear, maxDate, valueDesc, lock: false };

    Object.defineProperty(el, "value", {
      configurable: true,
      enumerable: true,
      get() {
        return valueDesc.get.call(this);
      },
      set(next) {
        valueDesc.set.call(this, parseBirthIso(next));
        syncBirthFromValue(el);
      }
    });

    const onPick = () => {
      if (el._birth.lock) {
        return;
      }
      commitBirthSelects(el);
    };
    year.addEventListener("change", onPick);
    month.addEventListener("change", onPick);
    day.addEventListener("change", onPick);

    typed.addEventListener("input", () => {
      const next = formatBirthTyping(typed.value);
      if (typed.value !== next) {
        typed.value = next;
      }
      if (next.replace(/\D/g, "").length === 8) {
        commitBirthTyped(el, next);
      } else {
        el._birth.typed.setCustomValidity("");
      }
    });
    typed.addEventListener("blur", () => {
      if (!commitBirthTyped(el, typed.value) && el.value) {
        typed.value = formatBirthDigits(el.value);
        setBirthValidity(el._birth, el.value);
      }
    });

    const form = el.form;
    if (form && !form.dataset.birthSubmitBound) {
      form.dataset.birthSubmitBound = "true";
      const flushBirthFields = () => {
        form.querySelectorAll("input[data-birth-bound]").forEach((input) => {
          const ui = input._birth;
          if (!ui) {
            return;
          }
          if (!commitBirthTyped(input, ui.typed.value)) {
            commitBirthSelects(input);
          }
        });
      };
      form.addEventListener("click", (event) => {
        if (event.target.closest("button[type='submit'], input[type='submit']")) {
          flushBirthFields();
        }
      }, true);
      form.addEventListener("submit", flushBirthFields);
    }
  }

  function bindBirthInput(el) {
    if (!el) {
      return;
    }
    if (!el.dataset.birthBound) {
      el.dataset.birthBound = "true";
      mountBirthPicker(el);
    }
    syncBirthFromValue(el);
  }

  const MBTI_TYPES = [
    "ISTJ", "ISFJ", "INFJ", "INTJ",
    "ISTP", "ISFP", "INFP", "INTP",
    "ESTP", "ESFP", "ENFP", "ENTP",
    "ESTJ", "ESFJ", "ENFJ", "ENTJ"
  ];

  function bindMbtiInput(el) {
    if (!el || el.tagName !== "SELECT") {
      return;
    }
    const keep = el.value || "";
    if (!el.dataset.mbtiBound) {
      el.dataset.mbtiBound = "true";
      el.innerHTML = `<option value="">잘 모르겠어요</option>`
        + MBTI_TYPES.map((type) => `<option value="${type}">${type}</option>`).join("");
    }
    el.value = MBTI_TYPES.includes(keep.toUpperCase()) ? keep.toUpperCase() : "";
  }

  function chemRowText(row) {
    if (!row) {
      return "";
    }
    const key = row.querySelector(".map-chem-key")?.textContent?.trim() || "";
    const pair = row.querySelector(".map-chem-pair")?.textContent?.trim() || "";
    const fit = row.querySelector(".map-chem-fit")?.textContent?.trim() || "";
    return [key, pair, fit].filter(Boolean).join("  ");
  }

  function withEmoji(emoji, name) {
    if (!name) {
      return "";
    }
    return emoji ? `${emoji} ${name}`.trim() : name;
  }

  function chemistryHtml(data) {
    if (!data || !(data.guestAnimal || data.guestStarSign)) {
      return "";
    }
    const animalPair = data.hostAnimal && data.guestAnimal
      ? `${data.hostAnimalEmoji || ""} ${data.hostAnimal} × ${data.guestAnimalEmoji || ""} ${data.guestAnimal}`.replace(/\s+/g, " ").trim()
      : data.guestAnimal
        ? `${data.guestAnimalEmoji || ""} ${data.guestAnimal}`.trim()
        : "";
    const starPair = data.hostStarSign && data.guestStarSign
      ? `${withEmoji(data.hostStarEmoji, data.hostStarSign)} × ${withEmoji(data.guestStarEmoji, data.guestStarSign)}`
      : withEmoji(data.guestStarEmoji, data.guestStarSign);
    return `
      <div class="map-chem">
        ${chemRow("띠", animalPair, data.animalFitLabel, "map-chem-animals")}
        ${chemRow("별자리", starPair, data.starFitLabel, "map-stars")}
      </div>`;
  }

  /** 이름궁합 등급 멘트. 점수 카드 바로 밑에 등급 이름과 같이 둬서 띠 풀이가 아니라 등급 얘기로 읽히게 */
  function gradeLineHtml(data) {
    if (!data || !data.chemistryLine) {
      return "";
    }
    const reverseWins = Number(data.reverseScore) > Number(data.score);
    const label = String((reverseWins ? data.reverseLabel : data.label) || "").split(" ")[0];
    const color = (reverseWins ? data.reverseColor : data.color) || "#c45c2d";
    return `
      <p class="map-grade-line" style="--grade:${escapeHtml(color)}">
        ${label ? `<b>${escapeHtml(label)}</b>` : ""}
        <span>${escapeHtml(data.chemistryLine)}</span>
      </p>`;
  }

  function mbtiHtml(data) {
    if (!data || data.mbtiScore == null) {
      return "";
    }
    return `
      <div class="map-mbti-result" style="--mbti:${data.mbtiColor || "#3b82f6"}">
        <small>성격궁합 ${escapeHtml(data.hostMbti || "")} × ${escapeHtml(data.guestMbti || "")}</small>
        <b>${data.mbtiScore}</b>
        <span>${escapeHtml(data.mbtiLabel || "")}</span>
        ${data.mbtiLine ? `<p>${escapeHtml(data.mbtiLine)}</p>` : ""}
      </div>`;
  }

  function chemRow(kind, pair, fit, extraClass) {
    if (!pair) {
      return "";
    }
    return `
      <div class="map-chem-row ${extraClass || ""}">
        <span class="map-chem-key">${escapeHtml(kind)}</span>
        <span class="map-chem-pair">${escapeHtml(pair)}</span>
        ${fit ? `<span class="map-chem-fit">${escapeHtml(fit)}</span>` : ""}
      </div>`;
  }

  function renderAnimals(counts) {
    const box = document.getElementById("map-animals");
    if (!box) {
      return;
    }
    const items = (counts || []).filter((item) => item && item.count > 0);
    box.hidden = items.length === 0;
    box.innerHTML = items.map((item) => `
      <span class="map-animal">${escapeHtml((item.emoji || "") + " " + (item.animal || "")).trim()} ${item.count}</span>
    `).join("");
  }

  function dualScores(data) {
    const hostCard = {
      color: data.color,
      caption: `${data.hostName} → ${data.guestName}`,
      score: data.score,
      label: data.label
    };
    const guestCard = {
      color: data.reverseColor,
      caption: `${data.guestName} → ${data.hostName}`,
      score: data.reverseScore,
      label: data.reverseLabel
    };
    const cards = Number(guestCard.score) > Number(hostCard.score)
      ? [guestCard, hostCard]
      : [hostCard, guestCard];
    return `
      <div class="map-dual">
        ${cards.map((card, index) => `
        <div class="map-dual-card" style="--score-color:${card.color}; --delay:${index * 0.08}s">
          <small>${escapeHtml(card.caption)}</small>
          <b data-score="${card.score}">0</b>
          <span>${escapeHtml(card.label)}</span>
        </div>`).join("")}
      </div>`;
  }

  function foldPane(letters, stages, caption) {
    const safeLetters = letters || [];
    const safeStages = stages || [];
    return `
      <div class="map-fold-pane">
        <p class="map-fold-cap">${escapeHtml(caption)}</p>
        <div class="map-fold">
          <div class="map-fold-letters">${safeLetters.map((letter) => `<span>${escapeHtml(letter || "·")}</span>`).join("")}</div>
          ${safeStages.map((stage) => `<div class="map-fold-row">${stage.map((num) => `<span>${num}</span>`).join("")}</div>`).join("")}
        </div>
      </div>`;
  }

  function dualFolds(data) {
    const hostFold = {
      letters: data.letters,
      stages: data.stages,
      caption: `${data.hostName} → ${data.guestName}`,
      score: data.score
    };
    const guestFold = {
      letters: data.reverseLetters,
      stages: data.reverseStages,
      caption: `${data.guestName} → ${data.hostName}`,
      score: data.reverseScore
    };
    const folds = Number(guestFold.score) > Number(hostFold.score)
      ? [guestFold, hostFold]
      : [hostFold, guestFold];
    return `
      <div class="map-folds">
        ${folds.map((fold) => foldPane(fold.letters, fold.stages, fold.caption)).join("")}
      </div>`;
  }

  async function animateFolds(root) {
    const panes = [...root.querySelectorAll(".map-fold-pane")];
    for (const pane of panes) {
      for (const letter of pane.querySelectorAll(".map-fold-letters span")) {
        letter.classList.add("is-on");
        await wait(45);
      }
      for (const row of pane.querySelectorAll(".map-fold-row")) {
        for (const cell of row.querySelectorAll("span")) {
          cell.classList.add("is-on");
          await wait(30);
        }
        await wait(70);
      }
    }
  }

  function animateScores(root) {
    const nodes = [...(root || document).querySelectorAll("[data-score]")];
    if (!nodes.length) {
      return Promise.resolve();
    }
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      nodes.forEach((el) => {
        el.textContent = el.dataset.score;
      });
      return Promise.resolve();
    }
    return Promise.all(nodes.map((el, index) => countUp(el, Number(el.dataset.score), 70 * index)));
  }

  function countUp(el, target, delay) {
    const goal = Number.isFinite(target) ? target : 0;
    return new Promise((resolve) => {
      window.setTimeout(() => {
        const start = performance.now();
        const dur = 620;
        const tick = (now) => {
          const t = Math.min(1, (now - start) / dur);
          const eased = 1 - (1 - t) * (1 - t);
          el.textContent = String(Math.round(goal * eased));
          if (t < 1) {
            requestAnimationFrame(tick);
          } else {
            el.textContent = String(goal);
            resolve();
          }
        };
        requestAnimationFrame(tick);
      }, delay);
    });
  }

  function celebrateJoin(name) {
    if (!name) {
      return;
    }
    const nick = String(name).replace(/\s+/g, "").slice(-2);
    document.querySelectorAll("#map-rank li").forEach((item) => {
      const strong = item.querySelector(".map-rank-name strong");
      if (strong && strong.textContent === name) {
        item.classList.add("is-fresh");
      }
    });
    document.querySelectorAll(".pin-name").forEach((el) => {
      if (el.textContent.trim() === nick) {
        el.classList.add("is-fresh");
      }
    });
  }

  function revealRank(list) {
    const root = list || document.getElementById("map-rank");
    if (!root) {
      return;
    }
    const items = [...root.querySelectorAll("li")];
    if (!items.length) {
      return;
    }
    root.dataset.reveal = "1";
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const play = () => {
      items.forEach((item, index) => {
        item.style.setProperty("--rank-delay", `${Math.min(index, 8) * 0.09}s`);
        item.classList.add("is-in");
      });
    };
    if (reduced || !("IntersectionObserver" in window)) {
      play();
      return;
    }
    // 목록 한 픽셀이라도 보이면 나타낸다. 예전 threshold 0.2 는 수십 명짜리 목록이 화면보다 커서 영영 안 나타났음
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) {
        return;
      }
      io.disconnect();
      play();
    }, { threshold: 0, rootMargin: "0px 0px -5% 0px" });
    io.observe(root);
    // 새로고침 스크롤 복원처럼 관찰이 늦는 경우 대비
    window.setTimeout(() => {
      const box = root.getBoundingClientRect();
      if (!items[0].classList.contains("is-in") && box.bottom > 0 && box.top < window.innerHeight) {
        io.disconnect();
        play();
      }
    }, 1500);
  }

  const RANK_FOLD = 10;

  /** 순위가 길면 10명까지만 펴고 나머지는 버튼으로 연다. 공유 CTA가 화면 밖으로 밀리지 않게 */
  function foldRank(list, total) {
    const root = list || document.getElementById("map-rank");
    if (!root) {
      return;
    }
    root.parentElement?.querySelector(".map-rank-more")?.remove();
    const items = [...root.querySelectorAll("li")];
    root.classList.remove("is-open");
    items.forEach((item, index) => item.classList.toggle("is-fold", index >= RANK_FOLD));
    if (items.length <= RANK_FOLD) {
      return;
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "map-rank-more";
    button.textContent = `나머지 ${items.length - RANK_FOLD}명 더 보기`;
    button.addEventListener("click", () => {
      root.classList.add("is-open");
      root.dataset.opened = "1";
      button.remove();
      track("rank_expand", { total: total || items.length });
    });
    root.insertAdjacentElement("afterend", button);
  }

  /** 공유 멘트. 호스트가 친구를 부르는 말투로 인원·정복도·1등을 넣는다. 카톡·스토리·OG가 같이 씀 */
  function inviteCopy(view) {
    const host = (view && view.hostName) || "친구";
    const total = (view && view.total) || 0;
    const percent = view && view.conquest ? view.conquest.percent || 0 : 0;
    const people = (view && view.people) || [];
    const top = people.length ? sortPeople(people)[0] : null;
    const topName = top && top.name ? top.name : "";
    if (total <= 0) {
      return {
        title: `${host}님의 짝꿍지도`,
        description: `${host}: 내 지도 아직 비었어. 너 어디 살아? 들어와서 핀 찍고 나랑 궁합 봐.`,
        button: "첫 핀 찍기",
        cta: "너 어디 살아? 들어와서 핀 찍어 👉",
        nudge: "아직 아무도 없어요. 스토리에 올리면 첫 핀이 찍혀요."
      };
    }
    const topBit = topName ? ` · 1등 ${topName}` : "";
    const dare = topName ? `${topName} 넘어 봐.` : "1등 먹어.";
    return {
      title: `${host}님의 짝꿍지도 · ${total}명 참여`,
      description: `${total}명이 핀 찍음 · 정복도 ${percent}%${topBit}. 너 어디 살아? 들어와서 궁합 찍고 ${dare}`,
      button: topName ? `${topName} 넘으러 가기` : "나도 들어가기",
      cta: topName ? `${topName} 넘을 사람? 들어와서 궁합 찍어 👉` : "너도 들어와서 궁합 찍어 👉",
      nudge: ""
    };
  }

  async function shareKakao(payload) {
    const title = payload.title || "짝꿍지도";
    const description = payload.description || "두 이름으로 보는 이름궁합";
    const button = payload.button || "나도 해보기";
    const url = payload.url || "https://map.binaryworld.kr/";
    track("share_click", { method: "kakao", place: payload.place || "unknown" });
    try {
      if (window.Kakao) {
        if (!Kakao.isInitialized()) {
          Kakao.init(KAKAO_KEY);
        }
        Kakao.Share.sendDefault({
          objectType: "feed",
          content: {
            title,
            description,
            imageUrl: payload.imageUrl || SHARE_IMAGE,
            link: { mobileWebUrl: url, webUrl: url }
          },
          buttons: [{ title: button, link: { mobileWebUrl: url, webUrl: url } }]
        });
        return;
      }
    } catch (error) {
      // fall through
    }
    await copyLink(url);
  }

  async function copyLink(url) {
    try {
      await navigator.clipboard.writeText(url);
      showToast("링크를 복사했어요. 카톡에 붙여넣기 하세요.");
    } catch (error) {
      showToast(url);
    }
  }

  function blobFromCanvas(canvas) {
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }

  function cssColorToRgb(value) {
    if (!value || value === "none") {
      return value;
    }
    if (/^#|^rgba?\(/i.test(value) && !/color\(/i.test(value)) {
      return value;
    }
    const ctx = cssColorToRgb.ctx || (cssColorToRgb.ctx = document.createElement("canvas").getContext("2d"));
    try {
      ctx.fillStyle = "#000000";
      ctx.fillStyle = value;
      return ctx.fillStyle || "#333333";
    } catch (error) {
      return "#333333";
    }
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("image"));
      img.src = url;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function fitText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) {
      return text;
    }
    let value = text;
    while (value.length > 1 && ctx.measureText(value + "…").width > maxWidth) {
      value = value.slice(0, -1);
    }
    return value + "…";
  }

  async function rasterizeSvg(svg, width, height) {
    const copy = svg.cloneNode(true);
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const lives = svg.querySelectorAll("path, circle, rect, polygon, polyline, ellipse");
    const clones = copy.querySelectorAll("path, circle, rect, polygon, polyline, ellipse");
    clones.forEach((el, index) => {
      const live = lives[index];
      if (!live) {
        return;
      }
      const cs = getComputedStyle(live);
      const fill = cssColorToRgb(cs.fill);
      if (fill && fill !== "none") {
        el.setAttribute("fill", fill);
      }
      const stroke = cssColorToRgb(cs.stroke);
      if (stroke && stroke !== "none") {
        el.setAttribute("stroke", stroke);
        el.setAttribute("stroke-width", cs.strokeWidth || "0.65");
      }
    });
    const xml = new XMLSerializer().serializeToString(copy);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
    try {
      const img = await loadImage(url);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d").drawImage(img, 0, 0, width, height);
      return canvas;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function drawMapShareCard(stage) {
    const scale = 2;
    const width = Math.ceil((stage.getBoundingClientRect().width || 360) * scale);
    const pad = 24;
    const title = (document.getElementById("stage-title") || stage.querySelector(".map-stage-head strong"))?.textContent || "짝꿍지도";
    const count = (document.getElementById("stage-count") || stage.querySelector(".map-stage-head span"))?.textContent || "";
    const caption = (document.getElementById("stage-caption") || stage.querySelector(".map-stage-caption"))?.textContent || "";
    const grade = (document.getElementById("room-grade-badge")?.textContent || "").trim();
    const topEl = document.getElementById("room-grade-top");
    const topPct = topEl && !topEl.hidden ? (topEl.textContent || "").trim() : "";
    const conquest = (document.getElementById("room-conquest-text")?.textContent || "").trim();
    const wrap = stage.querySelector(".korea-wrap");
    const svg = wrap ? wrap.querySelector("svg") : null;
    const mapBox = wrap ? wrap.getBoundingClientRect() : { width: 320, height: 300 };
    const mapW = Math.ceil(mapBox.width * scale);
    const mapH = Math.ceil(Math.max(240, mapBox.height) * scale);
    const stats = [...stage.querySelectorAll(".map-stat")];
    const animals = [...stage.querySelectorAll(".map-animal")];
    const rankItems = [...document.querySelectorAll("#map-rank li")].slice(0, 3);
    const boastH = grade && conquest ? 56 * scale : (grade || conquest) ? 32 * scale : 0;
    const statH = stats.length ? 78 * scale : 0;
    const animalH = animals.length ? 36 * scale : 0;
    const rankH = rankItems.length ? 20 * scale + rankItems.length * 58 * scale : 0;
    const height = pad + 56 * scale + boastH + mapH + 36 * scale + statH + animalH + rankH + 48 * scale + pad;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = Math.ceil(height);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff4ea";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textBaseline = "top";
    ctx.fillStyle = "#2a1f1a";
    ctx.font = `800 ${22 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
    ctx.fillText(fitText(ctx, title, width - pad * 2 - 120 * scale), pad, pad);
    ctx.fillStyle = "#8a6d52";
    ctx.font = `700 ${12 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText(count, width - pad, pad + 6 * scale);
    ctx.textAlign = "left";
    let y = pad + 40 * scale;
    if (grade || conquest) {
      if (grade) {
        ctx.font = `800 ${11 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
        const gradeW = Math.min(width * 0.55, ctx.measureText(grade).width + 20 * scale);
        roundRect(ctx, pad, y, gradeW, 24 * scale, 12 * scale);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.fillStyle = "#2a1f1a";
        ctx.fillText(fitText(ctx, grade, gradeW - 16 * scale), pad + 10 * scale, y + 6 * scale);
        if (topPct) {
          ctx.fillStyle = "#f05a3a";
          ctx.font = `800 ${11 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
          ctx.fillText(topPct, pad + gradeW + 10 * scale, y + 6 * scale);
        }
      }
      if (conquest) {
        ctx.fillStyle = "#8a6d52";
        ctx.font = `700 ${11 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
        ctx.fillText(fitText(ctx, conquest, width - pad * 2), pad, y + (grade ? 28 : 6) * scale);
      }
      y += boastH;
    }
    roundRect(ctx, pad - 4, y, width - pad * 2 + 8, mapH + 16 * scale, 20 * scale);
    ctx.fillStyle = "#9ecfde";
    ctx.fill();
    if (svg) {
      const mapCanvas = await rasterizeSvg(svg, mapW, mapH);
      ctx.drawImage(mapCanvas, pad, y + 8 * scale, mapW, mapH);
      drawPins(ctx, wrap, pad, y + 8 * scale, mapW, mapH, scale);
    }
    y += mapH + 16 * scale;
    if (caption.trim()) {
      y += 12 * scale;
      ctx.fillStyle = "#5c4a40";
      ctx.font = `700 ${12 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(caption, width / 2, y);
      ctx.textAlign = "left";
      y += 28 * scale;
    }
    if (stats.length) {
      const gap = 8 * scale;
      const col = (width - pad * 2 - gap * 2) / 3;
      stats.forEach((stat, index) => {
        const sx = pad + (index % 3) * (col + gap);
        const sy = y + Math.floor(index / 3) * (36 * scale + gap);
        const color = cssColorToRgb(getComputedStyle(stat).getPropertyValue("--stat") || "#ff2d95");
        roundRect(ctx, sx, sy, col, 34 * scale, 12 * scale);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.strokeStyle = "#f0ddd0";
        ctx.lineWidth = 1 * scale;
        ctx.stroke();
        const num = stat.querySelector("b")?.textContent || "0";
        const label = stat.querySelector("span")?.textContent || "";
        ctx.fillStyle = color;
        ctx.font = `800 ${13 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
        ctx.fillText(num, sx + 10 * scale, sy + 6 * scale);
        ctx.fillStyle = "#6b5344";
        ctx.font = `700 ${9 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
        ctx.fillText(fitText(ctx, label, col - 20 * scale), sx + 10 * scale, sy + 20 * scale);
      });
      y += (stats.length > 3 ? 78 : 42) * scale;
    }
    if (animals.length) {
      ctx.fillStyle = "#5c4a40";
      ctx.font = `700 ${11 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(fitText(ctx, animals.map((item) => item.textContent.trim()).join(" · "), width - pad * 2), width / 2, y);
      ctx.textAlign = "left";
      y += 28 * scale;
    }
    rankItems.forEach((item, index) => {
      const ry = y + index * 56 * scale;
      roundRect(ctx, pad, ry, width - pad * 2, 50 * scale, 14 * scale);
      ctx.fillStyle = index === 0 ? "#fff8d6" : "#fffdf9";
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = index === 0 ? "#f5c542" : index === 1 ? "#c5d0dc" : "#e0a070";
      ctx.arc(pad + 22 * scale, ry + 25 * scale, 12 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3a2a20";
      ctx.font = `800 ${12 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(String(index + 1), pad + 22 * scale, ry + 18 * scale);
      ctx.textAlign = "left";
      const name = item.querySelector("strong")?.textContent || "";
      const tag = item.querySelector(".map-rank-tag")?.textContent || "";
      const line = item.querySelector(".map-rank-line")?.textContent || "";
      ctx.fillStyle = "#2a1f1a";
      ctx.font = `800 ${14 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      ctx.fillText(fitText(ctx, name, 88 * scale), pad + 42 * scale, ry + 8 * scale);
      ctx.fillStyle = "#c45c2d";
      ctx.font = `800 ${10 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      ctx.fillText(fitText(ctx, tag, 90 * scale), pad + 132 * scale, ry + 10 * scale);
      ctx.fillStyle = "#5c4a40";
      ctx.font = `700 ${10 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      ctx.fillText(fitText(ctx, line, 180 * scale), pad + 42 * scale, ry + 28 * scale);
      const scores = [...item.querySelectorAll(".map-score-cell b")];
      ctx.textAlign = "right";
      ctx.fillStyle = scores[0] ? cssColorToRgb(scores[0].style.color || "#ff2d95") : "#2a1f1a";
      ctx.font = `800 ${16 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      if (scores[0]) {
        ctx.fillText(scores[0].textContent, width - pad - 12 * scale, ry + 6 * scale);
      }
      if (scores[1]) {
        ctx.fillStyle = cssColorToRgb(scores[1].style.color || "#8a7468");
        ctx.font = `800 ${12 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
        ctx.fillText(scores[1].textContent, width - pad - 12 * scale, ry + 26 * scale);
      }
      ctx.textAlign = "left";
    });
    y += rankItems.length * 56 * scale + 12 * scale;
    ctx.fillStyle = "#8a6d52";
    ctx.font = `800 ${11 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("짝꿍지도 · map.binaryworld.kr", width / 2, canvas.height - 28 * scale);
    ctx.textAlign = "left";
    return blobFromCanvas(canvas);
  }

  /** 화면의 핀·이름 위치(%)를 캔버스 좌표로 옮겨 그린다. 지도 카드와 스토리 카드가 같이 씀 */
  /** 지도 화면의 "서울 18명" 묶음을 공유 이미지에도 같은 자리에 그림 */
  function drawBubbles(ctx, wrap, ox, oy, mapW, mapH, scale) {
    [...wrap.querySelectorAll(".sido-bubble")].forEach((el) => {
      const style = getComputedStyle(el);
      const px = ox + (parseFloat(el.style.left) / 100) * mapW + (parseFloat(style.getPropertyValue("--bx")) || 0) * scale;
      const py = oy + (parseFloat(el.style.top) / 100) * mapH + (parseFloat(style.getPropertyValue("--by")) || 0) * scale;
      const color = cssColorToRgb(style.getPropertyValue("--pin") || "#ff2d95");
      const label = el.textContent.replace(/\s+/g, " ").trim();
      ctx.font = `800 ${12 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      const w = ctx.measureText(label).width + 18 * scale;
      const h = 22 * scale;
      roundRect(ctx, px - w / 2, py - h / 2, w, h, h / 2);
      ctx.fillStyle = "rgba(255, 253, 249, 0.96)";
      ctx.fill();
      ctx.lineWidth = 2 * scale;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.fillStyle = "#3d2a20";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, px, py + scale);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
    });
  }

  function drawPins(ctx, wrap, ox, oy, mapW, mapH, scale) {
    const names = [...wrap.querySelectorAll(".pin-name:not(.is-crowded)")];
    const hostNames = names.filter((nameEl) => nameEl.classList.contains("is-host"));
    names.filter((nameEl) => !hostNames.includes(nameEl)).forEach((nameEl) => {
      const px = ox + (parseFloat(nameEl.style.left) / 100) * mapW;
      const py = oy + (parseFloat(nameEl.style.top) / 100) * mapH;
      const style = getComputedStyle(nameEl);
      const nx = parseFloat(style.getPropertyValue("--nx")) || 15;
      const ny = parseFloat(style.getPropertyValue("--ny")) || 0;
      ctx.font = `800 ${11 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      const label = fitText(ctx, nameEl.textContent.trim(), 40 * scale);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = 4 * scale;
      ctx.strokeStyle = "#fff8ea";
      ctx.strokeText(label, px + nx * scale, py + ny * scale);
      ctx.fillStyle = "#3d2a20";
      ctx.fillText(label, px + nx * scale, py + ny * scale);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
    });
    drawBubbles(ctx, wrap, ox, oy, mapW, mapH, scale);
    [...wrap.querySelectorAll(".cluster-pin, .host-pin")].forEach((pin) => {
      const px = ox + (parseFloat(pin.style.left) / 100) * mapW;
      const py = oy + (parseFloat(pin.style.top) / 100) * mapH;
      const host = pin.classList.contains("host-pin");
      const many = pin.classList.contains("is-many");
      const color = host ? "#f5c542" : cssColorToRgb(getComputedStyle(pin).getPropertyValue("--pin") || "#ff2d95");
      const dots = host ? [[0, 0]] : [...pin.querySelectorAll(".cluster-dot")].map((dot) => {
        const style = getComputedStyle(dot);
        return [parseFloat(style.getPropertyValue("--ox")) || 0, parseFloat(style.getPropertyValue("--oy")) || 0];
      });
      (dots.length ? dots : [[0, 0]]).forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.fillStyle = color;
        ctx.arc(px + dx * scale, py + dy * scale, (host ? 8 : (many ? 4 : 5)) * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = (many ? 1.5 : 2) * scale;
        ctx.stroke();
      });
    });
    // 방장 이름표는 화면처럼 핀 위에 금색 알약으로
    hostNames.forEach((nameEl) => {
      const style = getComputedStyle(nameEl);
      const px = ox + (parseFloat(nameEl.style.left) / 100) * mapW + (parseFloat(style.getPropertyValue("--nx")) || 15) * scale;
      const py = oy + (parseFloat(nameEl.style.top) / 100) * mapH + (parseFloat(style.getPropertyValue("--ny")) || 0) * scale;
      ctx.font = `800 ${11 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      const label = fitText(ctx, nameEl.textContent.trim(), 40 * scale);
      const w = ctx.measureText(label).width + 14 * scale;
      const h = 18 * scale;
      roundRect(ctx, px - w / 2, py - h / 2, w, h, h / 2);
      ctx.fillStyle = "#fff6cf";
      ctx.fill();
      ctx.lineWidth = 1.5 * scale;
      ctx.strokeStyle = "#f5c542";
      ctx.stroke();
      ctx.fillStyle = "#7a5a00";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, px, py + 0.5 * scale);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
    });
  }

  /** 인스타 스토리용 1080x1920 카드. 위아래 250px은 스토리 UI가 가리니 비워 둔다 */
  async function drawStoryCard(stage, options = {}) {
    const W = 1080;
    const H = 1920;
    const pad = 70;
    const inner = W - pad * 2;
    const font = (weight, size) => `${weight} ${size}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
    const title = (document.getElementById("stage-title") || stage.querySelector(".map-stage-head strong"))?.textContent || "짝꿍지도";
    const count = (document.getElementById("stage-count") || stage.querySelector(".map-stage-head span"))?.textContent || "";
    const sign = (document.getElementById("stage-host-sign")?.textContent || "").trim();
    const grade = (document.getElementById("room-grade-badge")?.textContent || "").trim();
    const topEl = document.getElementById("room-grade-top");
    const topPct = topEl && !topEl.hidden ? (topEl.textContent || "").trim() : "";
    const conquest = (document.getElementById("room-conquest-text")?.textContent || "").trim();
    const fillEl = document.getElementById("room-conquest-fill");
    const percent = fillEl ? parseFloat(fillEl.style.width) || 0 : 0;
    const wrap = stage.querySelector(".korea-wrap");
    const svg = wrap ? wrap.querySelector("svg") : null;
    const throne = document.getElementById("map-throne");
    const shareUrl = options.url || window.location.href.split("?")[0];
    const cta = options.cta || "너도 들어와서 궁합 찍어 👉";

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#fff4ea");
    bg.addColorStop(1, "#ffe1cf");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const blob1 = ctx.createRadialGradient(180, 300, 10, 180, 300, 420);
    blob1.addColorStop(0, "rgba(255, 214, 140, 0.55)");
    blob1.addColorStop(1, "rgba(255, 214, 140, 0)");
    ctx.fillStyle = blob1;
    ctx.fillRect(0, 0, W, H);
    const blob2 = ctx.createRadialGradient(900, 1500, 10, 900, 1500, 460);
    blob2.addColorStop(0, "rgba(255, 122, 89, 0.28)");
    blob2.addColorStop(1, "rgba(255, 122, 89, 0)");
    ctx.fillStyle = blob2;
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    let y = 250;
    ctx.fillStyle = "#c45c2d";
    ctx.font = font(800, 28);
    ctx.fillText("짝꿍지도", pad, y);
    ctx.textAlign = "right";
    ctx.fillStyle = "#8a6d52";
    ctx.font = font(800, 28);
    ctx.fillText(count, W - pad, y);
    ctx.textAlign = "left";
    y += 40;
    ctx.fillStyle = "#2a1f1a";
    ctx.font = font(800, 62);
    ctx.fillText(fitText(ctx, title, inner), pad, y);
    y += 74;
    if (sign) {
      ctx.fillStyle = "#6b5344";
      ctx.font = font(700, 28);
      ctx.fillText(fitText(ctx, sign, inner), pad, y);
      y += 40;
    }
    y += 8;
    if (grade) {
      ctx.font = font(800, 28);
      const gradeW = Math.min(inner * 0.6, ctx.measureText(grade).width + 48);
      roundRect(ctx, pad, y, gradeW, 56, 28);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.strokeStyle = "#f0ddd0";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#2a1f1a";
      ctx.fillText(fitText(ctx, grade, gradeW - 40), pad + 24, y + 13);
      if (topPct) {
        ctx.fillStyle = "#f05a3a";
        ctx.font = font(800, 28);
        ctx.fillText(topPct, pad + gradeW + 20, y + 13);
      }
      y += 72;
    }
    if (conquest) {
      roundRect(ctx, pad, y, inner, 20, 10);
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.fill();
      if (percent > 0) {
        roundRect(ctx, pad, y, Math.max(20, inner * Math.min(100, percent) / 100), 20, 10);
        const bar = ctx.createLinearGradient(pad, 0, pad + inner, 0);
        bar.addColorStop(0, "#ff7a59");
        bar.addColorStop(1, "#ff2d95");
        ctx.fillStyle = bar;
        ctx.fill();
      }
      y += 30;
      ctx.fillStyle = "#8a6d52";
      ctx.font = font(700, 26);
      ctx.fillText(fitText(ctx, conquest, inner), pad, y);
      y += 44;
    }

    // 지도: 핀 좌표가 800x759 기준 %라서 그 비율로 그리고, 아래 1등·CTA 자리를 빼고 남는 높이에 맞춘다
    const bottomLimit = 1670;
    const ctaH = 170;
    const throneH = 84;
    const ratio = 759 / 800;
    const availH = bottomLimit - ctaH - 24 - throneH - 24 - y - 16;
    const mapW = Math.min(inner, Math.floor(availH / ratio));
    const mapH = Math.round(mapW * ratio);
    const mapX = Math.round((W - mapW) / 2);
    const svgBox = svg ? svg.getBoundingClientRect() : { width: 320 };
    const mapScale = mapW / (svgBox.width || 320);
    roundRect(ctx, mapX, y, mapW, mapH, 36);
    const sea = ctx.createLinearGradient(0, y, 0, y + mapH);
    sea.addColorStop(0, "#b9dce8");
    sea.addColorStop(0.4, "#9ecfde");
    sea.addColorStop(1, "#c5e6d8");
    ctx.fillStyle = sea;
    ctx.fill();
    if (svg) {
      const mapCanvas = await rasterizeSvg(svg, mapW, mapH);
      ctx.save();
      roundRect(ctx, mapX, y, mapW, mapH, 36);
      ctx.clip();
      ctx.drawImage(mapCanvas, mapX, y, mapW, mapH);
      ctx.restore();
      drawPins(ctx, wrap, mapX, y, mapW, mapH, mapScale);
    }
    y += mapH + 24;

    // 1등 짝꿍 한 줄
    const topName = throne && !throne.hidden ? (throne.querySelector("strong")?.textContent || "").trim() : "";
    const topLabel = throne && !throne.hidden ? (throne.querySelector("em")?.textContent || "").trim() : "";
    const topScore = throne && !throne.hidden ? (throne.querySelector("b")?.textContent || "").trim() : "";
    {
      roundRect(ctx, pad, y, inner, 84, 24);
      ctx.fillStyle = topName ? "#fff8d6" : "rgba(255,255,255,0.7)";
      ctx.fill();
      ctx.font = font(800, 34);
      if (topName) {
        ctx.fillText("👑", pad + 22, y + 22);
        ctx.fillStyle = "#2a1f1a";
        ctx.fillText(fitText(ctx, `1등 ${topName}`, inner * 0.45), pad + 80, y + 22);
        ctx.fillStyle = "#c45c2d";
        ctx.font = font(800, 26);
        ctx.fillText(fitText(ctx, topLabel, inner * 0.3), pad + 80 + Math.min(inner * 0.45, ctx.measureText(`1등 ${topName}`).width * 1.35) + 20, y + 28);
        ctx.textAlign = "right";
        ctx.fillStyle = "#ff2d95";
        ctx.font = font(800, 40);
        ctx.fillText(topScore, W - pad - 24, y + 18);
        ctx.textAlign = "left";
      } else {
        ctx.fillStyle = "#8a6d52";
        ctx.font = font(800, 30);
        ctx.fillText("👑 1등 자리 비어 있음 · 먼저 들어오는 사람이 왕좌", pad + 22, y + 24);
      }
      y += 84 + 24;
    }

    // 맨 아래: 부르는 말 + 주소. 스토리는 보는 폰으로 바로 누르니 QR 대신 링크 스티커로 안내
    const ctaY = Math.min(y, bottomLimit - ctaH);
    ctx.fillStyle = "#2a1f1a";
    ctx.font = font(800, 46);
    ctx.fillText(fitText(ctx, cta, inner), pad, ctaY + 14);
    const site = "🔗 map.binaryworld.kr";
    ctx.font = font(800, 36);
    const pillW = Math.min(inner, ctx.measureText(site).width + 56);
    roundRect(ctx, pad, ctaY + 84, pillW, 68, 34);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.fillStyle = "#c45c2d";
    ctx.fillText(site, pad + 28, ctaY + 100);
    ctx.fillStyle = "#8a6d52";
    ctx.font = font(700, 26);
    ctx.fillText(fitText(ctx, "링크 스티커 누르면 바로 들어와요", inner - pillW - 24), pad + pillW + 24, ctaY + 106);
    return blobFromCanvas(canvas);
  }

  async function drawScoreShareCard(card) {
    const scale = 2;
    const width = Math.ceil((card.getBoundingClientRect().width || 360) * scale);
    const dual = [...card.querySelectorAll(".map-dual-card")];
    const status = card.querySelector(".map-result-status")?.textContent || "이름궁합";
    const chemAnimals = card.querySelector(".map-chem-animals")?.textContent || "";
    const gradeName = card.querySelector(".map-grade-line b")?.textContent?.trim() || "";
    const gradeLine = card.querySelector(".map-grade-line span")?.textContent?.trim() || "";
    const gradeColor = cssColorToRgb(card.querySelector(".map-grade-line")?.style.getPropertyValue("--grade") || "#c45c2d");
    const stars = card.querySelector(".map-stars")?.textContent || "";
    const starLine = card.querySelector(".map-chem-star")?.textContent || "";
    const extra = (chemAnimals || stars || starLine) ? 64 * scale : 0;
    const gradeH = gradeLine ? (gradeName ? 46 : 28) * scale : 0;
    const height = (dual.length ? 220 : 140) * scale + gradeH + extra;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff4ea";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#2a1f1a";
    ctx.font = `800 ${18 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(status, width / 2, 20 * scale);
    const boxW = dual.length === 2 ? (width - 56 * scale) / 2 : width - 48 * scale;
    dual.forEach((box, index) => {
      const x = 24 * scale + index * (boxW + 8 * scale);
      const y = 56 * scale;
      roundRect(ctx, x, y, boxW, 120 * scale, 18 * scale);
      ctx.fillStyle = "#fffdf9";
      ctx.fill();
      const color = cssColorToRgb(getComputedStyle(box).getPropertyValue("--score-color") || box.style.getPropertyValue("--score-color") || "#ff2d95");
      const small = box.querySelector("small")?.textContent || "";
      const score = box.querySelector("b")?.textContent || "";
      const label = box.querySelector("span")?.textContent || "";
      ctx.fillStyle = "#8a7468";
      ctx.font = `700 ${11 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      ctx.fillText(fitText(ctx, small, boxW - 16 * scale), x + boxW / 2, y + 14 * scale);
      ctx.fillStyle = color;
      ctx.font = `800 ${36 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      ctx.fillText(score, x + boxW / 2, y + 36 * scale);
      ctx.fillStyle = "#2a1f1a";
      ctx.font = `800 ${12 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      ctx.fillText(fitText(ctx, label, boxW - 16 * scale), x + boxW / 2, y + 88 * scale);
    });
    let extraY = (dual.length ? 188 : 108) * scale;
    if (gradeLine) {
      if (gradeName) {
        ctx.fillStyle = gradeColor;
        ctx.font = `800 ${12 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
        ctx.fillText(gradeName, width / 2, extraY);
        extraY += 18 * scale;
      }
      ctx.fillStyle = "#2a1f1a";
      ctx.font = `800 ${14 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      ctx.fillText(fitText(ctx, gradeLine, width - 32 * scale), width / 2, extraY);
      extraY += 28 * scale;
    }
    if (chemAnimals || stars || starLine) {
      ctx.fillStyle = "#2a1f1a";
      ctx.font = `800 ${13 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
      if (chemAnimals) {
        ctx.fillText(fitText(ctx, chemRowText(card.querySelector(".map-chem-animals")), width - 48 * scale), width / 2, extraY);
        extraY += 22 * scale;
      }
      if (stars) {
        ctx.fillStyle = "#2a1f1a";
        ctx.font = `800 ${13 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
        ctx.fillText(fitText(ctx, chemRowText(card.querySelector(".map-stars")), width - 48 * scale), width / 2, extraY);
        extraY += 22 * scale;
      }
      if (starLine) {
        ctx.fillStyle = "#c45c2d";
        ctx.font = `800 ${13 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
        ctx.fillText(fitText(ctx, starLine, width - 48 * scale), width / 2, extraY);
      }
    }
    ctx.fillStyle = "#8a6d52";
    ctx.font = `800 ${11 * scale}px "Pretendard Variable", Pretendard, Apple SD Gothic Neo, sans-serif`;
    ctx.fillText("짝꿍지도 · map.binaryworld.kr", width / 2, height - 28 * scale);
    ctx.textAlign = "left";
    return blobFromCanvas(canvas);
  }

  /** 인스타·카톡 같은 앱 안 브라우저. 여기선 파일 공유·다운로드가 자주 막힘 */
  function inAppBrowser() {
    const ua = navigator.userAgent || "";
    return /Instagram|FBAN|FBAV|KAKAOTALK|Line\/|NAVER\(inapp|; wv\)|DaumApps/i.test(ua);
  }

  /** 앱 안 브라우저를 바깥 브라우저로 여는 길. iOS 인스타·페북처럼 링크로 못 여는 앱은 href 없이 안내만 */
  function externalOpen(url) {
    const ua = navigator.userAgent || "";
    const app = /KAKAOTALK/i.test(ua) ? "카톡"
      : /Instagram/i.test(ua) ? "인스타"
        : /FBAN|FBAV/i.test(ua) ? "페이스북"
          : /NAVER\(inapp/i.test(ua) ? "네이버 앱"
            : /Line\//i.test(ua) ? "라인" : "이 앱";
    const ios = /iPhone|iPad|iPod/i.test(ua);
    if (/KAKAOTALK/i.test(ua)) {
      return { app, label: ios ? "사파리로 열기" : "크롬으로 열기", href: `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}` };
    }
    if (/Line\//i.test(ua)) {
      return { app, label: "브라우저로 열기", href: url + (url.includes("?") ? "&" : "?") + "openExternalBrowser=1" };
    }
    if (/Android/i.test(ua)) {
      const u = new URL(url);
      return { app, label: "크롬으로 열기", href: `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=${u.protocol.replace(":", "")};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end` };
    }
    return { app, label: "", href: "", hint: "오른쪽 위 <b>⋯</b> 를 누르고 <b>외부 브라우저로 열기</b>(Safari로 열기)를 골라요." };
  }

  function inAppNoticeHtml(options) {
    const url = `${window.location.origin}${window.location.pathname}${options.story ? "?share=story" : ""}`;
    const open = externalOpen(url);
    return `
      <div class="map-img-sheet-inapp">
        <p><b>${escapeHtml(open.app)} 안에서는 바로 공유가 안 돼요.</b> 크롬·사파리로 열면 버튼 한 번에 인스타로 보낼 수 있어요.</p>
        ${open.href
          ? `<a class="map-img-sheet-open" href="${escapeHtml(open.href)}">${escapeHtml(open.label)}</a>`
          : `<p class="map-img-sheet-hint">${open.hint}</p>`}
      </div>`;
  }

  /** 폰만 공유 시트로 보냄. PC 는 공유 시트보다 파일 다운로드가 편함 */
  function touchPhone() {
    const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    return coarse || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
  }

  function canShareFile(file) {
    try {
      return !!(file && touchPhone() && navigator.share && navigator.canShare && navigator.canShare({ files: [file] }));
    } catch (error) {
      return false;
    }
  }

  /** await 앞까지는 동기로 돌아서, 클릭 안에서 부르면 writeText 도 클릭과 같은 순간에 불림 */
  async function copyQuiet(text) {
    if (!text) {
      return false;
    }
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      return false;
    }
  }

  function shareSheetSteps(options, sharable) {
    if (!options.story) {
      return sharable
        ? ["<b>공유하기</b>를 누르고 <b>이미지 저장</b>이나 보낼 앱을 골라요.", "버튼이 안 되면 이미지를 <b>길게 눌러 저장</b>해요."]
        : ["이미지를 <b>길게 눌러 저장</b>해요."];
    }
    return sharable
      ? ["<b>공유하기</b> → 목록에서 <b>Instagram</b> → <b>스토리</b>를 골라요.", "<b>링크 스티커</b>에 붙여넣기. 링크는 이미 복사해 뒀어요."]
      : [
          "이미지를 <b>길게 눌러 저장</b>해요.",
          "인스타 스토리에서 방금 저장한 이미지를 골라요.",
          "<b>링크 스티커</b>에 붙여넣기. 링크는 이미 복사해 뒀어요."
        ];
  }

  /** 탭 한 번에 공유 시트를 못 띄웠을 때: 이미지를 보여 주고, 되면 "공유하기" 를 한 번 더 누르게 함. 앱 안 브라우저면 바깥 브라우저로 여는 길을 위에 둠 */
  function showImageSheet(blob, options = {}) {
    document.querySelector(".map-img-sheet")?.remove();
    const url = URL.createObjectURL(blob);
    const file = options.file || null;
    const sharable = canShareFile(file);
    const sheet = document.createElement("div");
    sheet.className = "map-img-sheet";
    const steps = options.steps || shareSheetSteps(options, sharable);
    sheet.innerHTML = `
      <button type="button" class="map-img-sheet-backdrop" aria-label="닫기"></button>
      <div class="map-img-sheet-panel" role="dialog" aria-modal="true">
        <div class="map-sheet-handle"></div>
        <p class="map-img-sheet-title">${escapeHtml(options.title || "스토리에 올리기")}</p>
        ${!sharable && inAppBrowser() ? inAppNoticeHtml(options) : ""}
        <img src="${url}" alt="공유 이미지">
        ${sharable ? `<button type="button" class="map-img-sheet-share">${options.story ? "인스타로 공유하기" : "공유하기"}</button>` : ""}
        <ol class="map-img-sheet-steps">${steps.map((step) => `<li>${step}</li>`).join("")}</ol>
        <div class="map-img-sheet-actions">
          <button type="button" class="map-img-sheet-copy">링크 다시 복사</button>
          <a class="map-img-sheet-down" download="${escapeHtml(options.filename || "짝꿍지도.png")}" href="${url}">이미지 저장</a>
        </div>
        <button type="button" class="map-img-sheet-close">닫기</button>
      </div>`;
    document.body.appendChild(sheet);
    const close = () => {
      sheet.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    };
    sheet.querySelector(".map-img-sheet-backdrop").addEventListener("click", close);
    sheet.querySelector(".map-img-sheet-close").addEventListener("click", close);
    sheet.querySelector(".map-img-sheet-copy").addEventListener("click", async () => {
      const ok = await copyQuiet(options.url);
      showToast(ok ? "링크를 복사했어요." : options.url || "복사를 못 했어요.");
    });
    sheet.querySelector(".map-img-sheet-open")?.addEventListener("click", () => {
      track("open_external", { place: options.place || "unknown" });
    });
    sheet.querySelector(".map-img-sheet-share")?.addEventListener("click", () => {
      openShareSheet({ blob, file }, options, true).then((done) => {
        if (done) {
          close();
        }
      });
    });
    requestAnimationFrame(() => sheet.classList.add("is-open"));
  }

  /** 폰트를 쓰는 글자 조각만 받아 오므로, 캔버스에 그릴 글자 조각을 미리 받아 둠 */
  async function loadCanvasFont(element) {
    if (!document.fonts || !document.fonts.load) {
      return;
    }
    const sample = `${element.textContent || ""} 짝꿍지도 전국 정복도 명 참여 위 스토리 링크 스티커 누르면 바로 들어와요 0123456789%`;
    try {
      await Promise.race([
        Promise.all([700, 800].map((weight) => document.fonts.load(`${weight} 16px "Pretendard Variable"`, sample))),
        wait(1500)
      ]);
    } catch (error) {
      // 못 받아도 기본 글꼴로 그림
    }
  }

  // 공유 이미지 미리 만들기. navigator.share 는 탭한 그 순간(사용자 활성화)에 불러야 해서
  // 탭하고 나서 이미지를 그리면(폰트·지도 그림·toBlob 을 await) iOS 사파리 등에서 거절되고 공유 시트가 안 뜸
  const shareCache = new Map();
  const STORY_PARTS = ["stage-title", "stage-count", "stage-host-sign", "room-grade-badge", "room-grade-top", "room-conquest-text", "room-conquest-fill", "map-throne"];

  function shareKey(element, options) {
    return `${element.id || "share"}:${options.story ? "story" : "image"}`;
  }

  /** 그림에 들어가는 화면이 그대로인지 보는 값. 바뀌었으면 미리 만든 이미지를 버림 */
  function shareSignature(element, options) {
    const parts = [element.outerHTML, document.documentElement.dataset.theme || "", options.cta || "", options.url || ""];
    if (options.story) {
      STORY_PARTS.forEach((id) => parts.push(document.getElementById(id)?.outerHTML || ""));
    }
    return parts.join("\n");
  }

  function drawShareBlob(element, options) {
    if (options.story) {
      return drawStoryCard(element, options);
    }
    return element.id === "map-stage" || element.classList.contains("map-stage")
      ? drawMapShareCard(element)
      : drawScoreShareCard(element);
  }

  /** 이미지를 만들어 캐시에 둠. 같은 화면이면 만들어 둔 것을 그대로 돌려줌 */
  function prepareShare(element, options = {}) {
    if (!element) {
      return Promise.resolve(null);
    }
    const key = shareKey(element, options);
    const sig = shareSignature(element, options);
    const hit = shareCache.get(key);
    if (hit && hit.sig === sig) {
      return hit.promise;
    }
    const entry = { sig, ready: null };
    entry.promise = (async () => {
      await loadCanvasFont(element);
      const blob = await drawShareBlob(element, options);
      if (!blob) {
        return null;
      }
      entry.ready = { blob, file: new File([blob], options.filename || "짝꿍지도.png", { type: "image/png" }) };
      return entry.ready;
    })().catch((error) => {
      console.error(error);
      shareCache.delete(key);
      return null;
    });
    shareCache.set(key, entry);
    return entry.promise;
  }

  function readyShare(element, options) {
    const hit = shareCache.get(shareKey(element, options));
    return hit && hit.ready && hit.sig === shareSignature(element, options) ? hit.ready : null;
  }

  function mapExpanded() {
    return !!document.querySelector(".korea-wrap.is-expanded");
  }

  /** 버튼이 화면에 보이거나 그림이 바뀌면 쉴 때 다시 만들어 둠. 공유 시트가 있는 폰만, 크게 보기 중엔 안 만듦(그 크기로 그려짐) */
  function bindShare(button, getArgs) {
    if (!button) {
      return;
    }
    let visible = false;
    let timer = 0;
    const idle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 200));
    const warm = (delay) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => idle(() => {
        const args = getArgs();
        if (!args || !args.element || mapExpanded() || document.hidden || !navigator.share || !touchPhone()) {
          return;
        }
        prepareShare(args.element, args);
      }, { timeout: 1500 }), delay);
    };
    button.addEventListener("click", () => {
      const args = getArgs();
      captureShare(args && args.element, args || {});
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) {
          warm(150);
        }
      }, { rootMargin: "400px 0px" }).observe(button);
    } else {
      visible = true;
      warm(800);
    }
    const first = getArgs();
    const watched = [first && first.element, first && first.story ? document.getElementById("map-throne") : null].filter(Boolean);
    if ("MutationObserver" in window && watched.length) {
      const observer = new MutationObserver(() => {
        if (visible) {
          warm(900);
        }
      });
      watched.forEach((node) => observer.observe(node, { subtree: true, childList: true, attributes: true, characterData: true }));
    }
    button.addEventListener("pointerdown", () => warm(0));
    warm(200);
  }

  /** 반드시 클릭 안에서 동기로 부를 것. 링크 복사 → 공유 시트 순서로 바로 부름 */
  function openShareSheet(ready, options, fromSheet) {
    const place = options.place || "unknown";
    const copying = copyQuiet(options.url);
    return navigator.share({ files: [ready.file] }).then(async () => {
      track("story_share_done", { place, via: fromSheet ? "share_sheet_retry" : "share_sheet" });
      if (options.story) {
        const copied = await copying;
        showToast(copied
          ? "Instagram → 스토리를 고르세요. 링크는 복사해 뒀으니 링크 스티커에 붙여넣기!"
          : "Instagram → 스토리를 고르면 돼요.", 4000);
      }
      return true;
    }).catch((error) => {
      if (error && error.name === "AbortError") {
        return true;
      }
      if (!fromSheet) {
        track("story_share_done", { place, via: "image_sheet", reason: (error && error.name) || "error" });
        showImageSheet(ready.blob, Object.assign({}, options, { file: ready.file, title: options.story ? "스토리에 올리기" : "이미지 저장" }));
      } else {
        showToast("공유가 막혔어요. 이미지를 길게 눌러 저장해 주세요.");
      }
      return false;
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /** 클릭 핸들러에서 await 없이 부름. 미리 만든 이미지가 있으면 그 자리에서 공유 시트를 엶 */
  function captureShare(element, options = {}) {
    if (!element) {
      showToast("저장할 화면이 없어요.");
      return;
    }
    const filename = options.filename || "짝꿍지도.png";
    const place = options.place || "unknown";
    track(options.story ? "story_share" : "image_save", { place });
    if (window.MapBoard && typeof MapBoard.collapseMap === "function" && mapExpanded()) {
      MapBoard.collapseMap();
    }
    const ready = readyShare(element, options);
    if (ready && canShareFile(ready.file)) {
      openShareSheet(ready, options, false);
      return;
    }
    slowShare(element, Object.assign({}, options, { filename, place }));
  }

  /** 미리 못 만든 경우. 다 그린 뒤에도 탭이 살아 있으면 바로 공유, 아니면 "공유하기" 를 한 번 더 누르게 함 */
  async function slowShare(element, options) {
    showToast("이미지 만드는 중...");
    try {
      const ready = await prepareShare(element, options);
      if (!ready) {
        throw new Error("empty");
      }
      if (canShareFile(ready.file)) {
        const active = navigator.userActivation && navigator.userActivation.isActive;
        if (active) {
          openShareSheet(ready, options, false);
        } else {
          copyQuiet(options.url);
          track("story_share_done", { place: options.place, via: "image_sheet", reason: "slow" });
          showImageSheet(ready.blob, Object.assign({}, options, { file: ready.file, title: "이미지 준비됐어요" }));
        }
        return;
      }
      const copied = await copyQuiet(options.url);
      if (touchPhone() || inAppBrowser()) {
        track("story_share_done", { place: options.place, via: "image_sheet" });
        showImageSheet(ready.blob, Object.assign({}, options, { title: options.story ? "스토리에 올리기" : "이미지 저장" }));
        return;
      }
      downloadBlob(ready.blob, options.filename);
      track("story_share_done", { place: options.place, via: "download" });
      showToast(copied ? "이미지를 저장했어요. 링크도 복사해 뒀어요." : "이미지를 저장했어요.");
    } catch (error) {
      console.error(error);
      showToast("이미지 저장에 실패했어요. 화면을 캡처해 주세요.");
    }
  }

  async function api(url, options = {}) {
    const headers = Object.assign({}, options.headers || {});
    if (options.body) {
      headers["Content-Type"] = "application/json";
    }
    if (options.token) {
      headers["X-Host-Token"] = options.token;
    }
    const response = await fetch(url, {
      method: options.method || "GET",
      credentials: "same-origin",
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    if (response.status === 204) {
      return null;
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || "다시 시도해 주세요.");
    }
    return data;
  }

  async function syncAccount() {
    const me = await api("/api/me");
    const local = listMaps().filter((item) => item.id && item.token);
    if (me.loggedIn && local.length) {
      await api("/api/maps/claim", { method: "POST", body: { maps: local } });
      return api("/api/me");
    }
    return me;
  }

  const HEARTS = {
    "부랄짝꿍": "💖",
    "인생짝꿍": "💚",
    "비즈니스짝꿍": "💙",
    "어색짝꿍": "🧡",
    "손절위기짝꿍": "❤️"
  };

  function heartOf(label) {
    return HEARTS[label] || "";
  }

  function rankMeta(person) {
    if ((person.reverseScore || 0) > (person.score || 0)) {
      return {
        label: person.reverseLabel || person.label,
        color: person.reverseColor || person.color
      };
    }
    return { label: person.label, color: person.color };
  }

  function createdAtMs(person) {
    const value = person && person.createdAt;
    if (value == null || value === "") {
      return Number.POSITIVE_INFINITY;
    }
    if (typeof value === "number") {
      return value;
    }
    if (Array.isArray(value)) {
      const [year, month, day, hour = 0, minute = 0, second = 0] = value;
      return Date.UTC(year, (month || 1) - 1, day || 1, hour, minute, Math.floor(second));
    }
    const ms = Date.parse(value);
    return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
  }

  function sortPeople(people) {
    return [...(people || [])].sort((a, b) => {
      const ah = Math.max(a.score || 0, a.reverseScore || 0);
      const bh = Math.max(b.score || 0, b.reverseScore || 0);
      if (bh !== ah) {
        return bh - ah;
      }
      const al = Math.min(a.score || 0, a.reverseScore || 0);
      const bl = Math.min(b.score || 0, b.reverseScore || 0);
      if (bl !== al) {
        return bl - al;
      }
      const at = createdAtMs(a);
      const bt = createdAtMs(b);
      if (at !== bt) {
        return at - bt;
      }
      return String(a.name || "").localeCompare(String(b.name || ""), "ko");
    });
  }

  function personScoresHtml(person, hostName) {
    const reverse = person.reverseScore;
    const hasReverse = reverse != null && reverse !== "";
    const hostCell = {
      name: hostName,
      score: person.score,
      color: person.color
    };
    const guestCell = hasReverse ? {
      name: person.name,
      score: reverse,
      color: person.reverseColor || person.color
    } : null;
    const cells = guestCell && Number(guestCell.score) > Number(hostCell.score)
      ? [guestCell, hostCell]
      : guestCell
        ? [hostCell, guestCell]
        : [hostCell];
    return `
      <div class="map-rank-scores">
        ${cells.map((cell) => `
        <span class="map-score-cell">
          <small>${escapeHtml(cell.name)} 먼저</small>
          <b style="color:${cell.color}">${cell.score}</b>
        </span>`).join("")}
      </div>`;
  }

  function formatBirth(value) {
    if (!value) {
      return "";
    }
    if (Array.isArray(value)) {
      const [year, month, day] = value;
      if (!year || !month || !day) {
        return "";
      }
      return `${year}.${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")}`;
    }
    return String(value).slice(0, 10).replace(/-/g, ".");
  }

  function personMetaHtml(person) {
    const animal = withEmoji(person.animalEmoji, person.animal);
    const star = withEmoji(person.starEmoji, person.starSign);
    const bits = [person.sido, person.mbti, animal, star].filter(Boolean);
    if (!bits.length) {
      return "";
    }
    return `<p class="map-rank-meta">${escapeHtml(bits.join(" · "))}</p>`;
  }

  function rankBodyHtml(person, hostName) {
    const rank = rankMeta(person);
    const heart = heartOf(rank.label);
    const comment = person.comment
      ? `<p class="map-rank-line">${escapeHtml(person.comment)}</p>`
      : "";
    return `
      <div class="map-rank-main">
        <div class="map-rank-info">
          <p class="map-rank-name">
            <strong>${escapeHtml(person.name)}</strong>
            <span class="map-rank-tag" style="--tag:${rank.color}">${heart} ${escapeHtml(rank.label)}</span>
          </p>
          ${comment}
          ${personMetaHtml(person)}
        </div>
        ${personScoresHtml(person, hostName)}
      </div>`;
  }

  function rankRowHtml(person, index, hostName) {
    const rank = rankMeta(person);
    const place = index < 3 ? ` is-rank-${index + 1}` : "";
    return `
      <li class="${place.trim()}" data-label="${escapeHtml(rank.label)}">
        <em>${index + 1}</em>
        ${rankBodyHtml(person, hostName)}
      </li>`;
  }

  function sheetRowHtml(person, hostName, canDelete) {
    const rank = rankMeta(person);
    return `
      <li data-label="${escapeHtml(rank.label)}">
        ${rankBodyHtml(person, hostName)}
        ${canDelete && person.id ? `<button type="button" class="map-sheet-remove" data-id="${person.id}">지우기</button>` : ""}
      </li>`;
  }

  window.MapApp = {
    track,
    showToast,
    takeQuery,
    saveDraft,
    takeDraft,
    wait,
    listMaps,
    saveMap,
    removeMap,
    pruneMaps,
    tokenOf,
    joinedName,
    setJoined,
    loginUrl,
    bindRegionSelects,
    bindBirthInput,
    bindMbtiInput,
    formatBirth,
    chemistryHtml,
    gradeLineHtml,
    mbtiHtml,
    renderAnimals,
    dualScores,
    foldPane,
    dualFolds,
    animateFolds,
    animateScores,
    celebrateJoin,
    revealRank,
    foldRank,
    shareKakao,
    inviteCopy,
    savePrefill,
    takePrefill,
    clearPrefill,
    copyLink,
    captureShare,
    bindShare,
    drawStoryCard,
    api,
    syncAccount,
    heartOf,
    rankMeta,
    sortPeople,
    rankRowHtml,
    sheetRowHtml,
    josa,
    escapeHtml
  };
})();
