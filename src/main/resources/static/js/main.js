(() => {
  const form = document.getElementById("compat-form");
  const submit = document.getElementById("compat-submit");
  const errorBox = document.getElementById("compat-error");
  const resultBox = document.getElementById("compat-result");
  const sampleNode = document.getElementById("sample-friends-json");
  const sampleFriends = sampleNode ? JSON.parse(sampleNode.textContent || "[]") : [];
  // 카카오 로그인에서 돌아왔으면 ok | cancel | fail (KakaoLoginSuccessHandler·FailureHandler 가 붙임)
  const loginState = MapApp.takeQuery("login");

  let createLabel = "내 짝꿍지도 만들기";

  MapBoard.bindUi();
  paintSample();
  paintSampleFold();
  bindCreate();
  renderMyMaps().then((me) => {
    // 1. 다른 폰에서 저장한 지도를 불러오러 로그인한 사람은 그 지도로 바로 보냄
    if (loginState === "ok" && me.loggedIn && (me.maps || []).length) {
      MapApp.track("login_return", { state: "loaded" });
      window.location.replace(`/m/${me.maps[0].id}?login=loaded`);
      return;
    }
    // 2. 로그인 가기 전에 적던 값을 되살리고, 이름 칸이 아직 비어 있으면 카카오 닉네임으로
    const restored = restoreDraft();
    fillNickname(me);
    announceLogin(me, restored);
    if (window.location.hash === "#create-map" || loginState) {
      openCreate();
    }
  });
  document.getElementById("hero-create")?.addEventListener("click", (event) => {
    event.preventDefault();
    MapApp.track("hero_create_click");
    openCreate();
  });
  document.getElementById("hero-compat")?.addEventListener("click", (event) => {
    event.preventDefault();
    MapApp.track("hero_compat_click");
    const target = document.getElementById("name-compat");
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  });
  document.getElementById("kakao-share")?.addEventListener("click", () => {
    MapApp.shareKakao({
      title: "짝꿍지도 · 내 친구들은 어디 살까",
      description: "친구들이 지도에 핀 찍고 궁합 순위 매기는 거. 내 지도 만들어서 스토리에 올리면 끝.",
      button: "내 지도 만들기",
      place: "home_hero"
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideError();
    submit.disabled = true;
    submit.textContent = "이름궁합 보는 중...";
    try {
      const data = await MapApp.api("/api/compatibility", {
        method: "POST",
        body: {
          hostName: document.getElementById("host-name").value,
          guestName: document.getElementById("guest-name").value,
          hostMbti: document.getElementById("host-mbti")?.value || "",
          guestMbti: document.getElementById("guest-mbti")?.value || ""
        }
      });
      MapApp.track("compat_calc", { score: data.score });
      await playReveal(data);
    } catch (error) {
      showError(error.message);
    } finally {
      submit.disabled = false;
      submit.textContent = "궁합 보기";
    }
  });

  async function playReveal(data) {
    resultBox.hidden = false;
    resultBox.classList.remove("is-done");
    resultBox.style.setProperty("--score-color", data.color);
    resultBox.innerHTML = `
      <div class="map-share-card" id="share-card">
        <p class="map-result-status" id="reveal-status">이름궁합 계산 중</p>
        <div id="reveal-dual"></div>
      </div>
      ${MapApp.dualFolds(data)}
      <button type="button" class="map-save" id="save-result">이미지 저장</button>
    `;
    resultBox.scrollIntoView({ behavior: "smooth", block: "center" });
    await MapApp.animateFolds(resultBox);
    document.getElementById("reveal-dual").innerHTML = MapApp.dualScores(data) + MapApp.mbtiHtml(data);
    await MapApp.animateScores(resultBox);
    document.getElementById("reveal-status").textContent = "두 사람의 이름궁합";
    resultBox.classList.add("is-done");
    document.getElementById("save-result").addEventListener("click", () => {
      MapApp.captureShare(document.getElementById("share-card"), {
        filename: `${data.hostName}_${data.guestName}_이름궁합.png`,
        text: `${MapApp.josa(data.hostName, "이랑", "랑")} ${data.guestName} 이름궁합`,
        place: "home_compat"
      });
    });
  }

  async function paintSampleFold() {
    const node = document.getElementById("sample-fold-json");
    const box = document.getElementById("compat-sample");
    if (!node || !box || !MapApp.foldPane) {
      return;
    }
    let data = {};
    try {
      data = JSON.parse(node.textContent || "{}");
    } catch (error) {
      return;
    }
    if (!data.letters || !data.stages) {
      return;
    }
    box.innerHTML = MapApp.foldPane(data.letters, data.stages, data.caption);
    await MapApp.animateFolds(box);
  }

  function sampleAnimalCounts(friends) {
    const grouped = new Map();
    grouped.set("호랑이", { animal: "호랑이", emoji: "🐯", count: 1 });
    (friends || []).forEach((person) => {
      if (!person.animal) {
        return;
      }
      const current = grouped.get(person.animal) || {
        animal: person.animal,
        emoji: person.animalEmoji || "",
        count: 0
      };
      current.count += 1;
      grouped.set(person.animal, current);
    });
    return [...grouped.values()].sort((a, b) => b.count - a.count || String(a.animal).localeCompare(b.animal, "ko"));
  }

  async function paintSample() {
    const friends = MapApp.sortPeople(sampleFriends);
    await MapBoard.paint({
      wrapId: "korea-wrap",
      host: { name: "수현", sidoCode: "11", sigunguCode: "11680" },
      people: friends
    });
    const list = document.getElementById("map-rank");
    if (list) {
      list.innerHTML = friends.map((person, index) => MapApp.rankRowHtml(person, index, "수현")).join("");
      MapApp.revealRank(list);
    }
    MapApp.renderAnimals(sampleAnimalCounts(friends));
  }

  /** 만들기 폼에 이름·생일·MBTI·지역을 채움 (친구 지도에서 넘어온 값, 로그인 전에 적던 값) */
  function fillCreateForm(data) {
    const createName = document.getElementById("create-name");
    if (createName && data.name) {
      createName.value = data.name;
    }
    const birth = document.getElementById("create-birth");
    if (birth && data.birthDate) {
      birth.value = data.birthDate;
      MapApp.bindBirthInput(birth);
    }
    const mbti = document.getElementById("create-mbti");
    if (mbti && data.mbti !== undefined) {
      mbti.value = data.mbti || "";
      MapApp.bindMbtiInput(mbti);
    }
    if (data.sigunguCode) {
      MapApp.bindRegionSelects(
        document.getElementById("create-sido"),
        document.getElementById("create-sigungu"),
        data.sigunguCode
      );
    }
  }

  function readCreateForm() {
    return {
      name: document.getElementById("create-name")?.value.trim() || "",
      birthDate: document.getElementById("create-birth")?.value || "",
      mbti: document.getElementById("create-mbti")?.value || "",
      sigunguCode: document.getElementById("create-sigungu")?.value || ""
    };
  }

  /** 로그인 갔다 오면 페이지가 새로 열려 폼이 비므로, 가기 전에 적던 값을 되살림 (한 번 쓰고 지움) */
  function restoreDraft() {
    const draft = MapApp.takeDraft();
    const card = document.getElementById("create-map");
    if (!draft || !card || card.hidden) {
      return false;
    }
    fillCreateForm(draft);
    return true;
  }

  /** 불러오러 로그인했는데 계정에 지도가 없을 때. 왜 없는지와 지금 할 일을 같이 */
  function showNoMapNotice(me) {
    const notice = document.getElementById("create-notice");
    if (!notice) {
      return;
    }
    notice.hidden = false;
    notice.innerHTML = `<b>${MapApp.escapeHtml(me.nickname || "이")}님 카카오엔 아직 저장된 지도가 없어요.</b>
      예전 폰에서 '카카오에 저장'을 안 눌렀다면 불러올 수 없어요. 새로 만들면 이번엔 바로 저장돼요.`;
  }

  /** 친구 지도에서 넘어온 사람은 적었던 정보를 그대로 채우고, 문구도 그 사람 기준으로 바꾼다 */
  function applyPrefill() {
    const prefill = MapApp.takePrefill();
    const createName = document.getElementById("create-name");
    if (!prefill || !createName || !prefill.name) {
      return false;
    }
    fillCreateForm(prefill);
    const lead = document.getElementById("create-lead");
    if (lead && prefill.fromHost) {
      lead.textContent = prefill.myRank > 0
        ? `${prefill.fromHost}님 지도에서 ${prefill.myRank}위였죠. 적은 정보 그대로 가져왔어요. 버튼만 누르면 내 지도가 생겨요.`
        : `${prefill.fromHost}님 지도에서 적은 정보를 그대로 가져왔어요. 버튼만 누르면 내 지도가 생겨요.`;
    }
    return true;
  }

  function openCreate() {
    const createCard = document.getElementById("create-map");
    const myMaps = document.getElementById("my-maps");
    const hostName = document.getElementById("host-name");
    const createName = document.getElementById("create-name");
    const prefilled = applyPrefill();
    if (!prefilled && hostName.value && createName && !createName.value) {
      createName.value = hostName.value;
    }
    const open = createCard && !createCard.hidden;
    const target = open ? createCard : myMaps;
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (open && createName) {
      createName.focus();
    }
  }

  function bindCreate() {
    MapApp.bindRegionSelects(
      document.getElementById("create-sido"),
      document.getElementById("create-sigungu")
    );
    MapApp.bindBirthInput(document.getElementById("create-birth"));
    MapApp.bindMbtiInput(document.getElementById("host-mbti"));
    MapApp.bindMbtiInput(document.getElementById("guest-mbti"));
    MapApp.bindMbtiInput(document.getElementById("create-mbti"));
    document.getElementById("create-login")?.addEventListener("click", () => {
      const draft = readCreateForm();
      if (draft.name || draft.birthDate || draft.mbti || draft.sigunguCode) {
        MapApp.saveDraft(draft);
      }
      MapApp.track("login_click", { place: "home_load" });
    });
    const createForm = document.getElementById("create-form");
    if (!createForm) {
      return;
    }
    createForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const error = document.getElementById("create-error");
      const button = document.getElementById("create-submit");
      error.hidden = true;
      button.disabled = true;
      button.textContent = "만드는 중...";
      MapApp.track("map_create_attempt");
      try {
        const created = await MapApp.api("/api/maps", {
          method: "POST",
          body: {
            hostName: document.getElementById("create-name").value,
            hostSigunguCode: document.getElementById("create-sigungu").value,
            hostBirthDate: document.getElementById("create-birth").value,
            hostMbti: document.getElementById("create-mbti")?.value || ""
          }
        });
        MapApp.saveMap({
          id: created.id,
          token: created.hostToken,
          name: created.hostName
        });
        MapApp.track("map_create_success");
        MapApp.clearPrefill();
        window.location.href = `/m/${created.id}?new=1`;
      } catch (err) {
        error.hidden = false;
        error.textContent = err.message;
        button.disabled = false;
        button.textContent = createLabel;
        MapApp.track("map_create_fail", { reason: err.message });
      }
    });
  }

  async function renderMyMaps() {
    const box = document.getElementById("my-maps");
    const list = document.getElementById("my-maps-list");
    const lead = document.getElementById("my-maps-lead");
    const title = document.getElementById("my-maps-title");
    if (!box || !list) {
      return { loggedIn: false, maps: [] };
    }
    let me = { loggedIn: false, maps: [] };
    let local = [];
    try {
      local = await MapApp.pruneMaps();
      me = await MapApp.syncAccount();
    } catch (error) {
      me = { loggedIn: false, maps: [] };
    }
    const maps = mergeMaps(me, local);
    applyCreateGate(me, maps);
    if (!maps.length) {
      box.hidden = true;
      return me;
    }
    box.hidden = false;
    title.textContent = "내 짝꿍지도 열기";
    lead.textContent = me.loggedIn
      ? "아래 버튼을 누르면 내 지도로 들어가요. 친구 초대도 거기서 해요."
      : "이 폰에만 저장된 지도예요. 지도에 들어가 '카카오에 저장'을 누르면 다른 폰에서도 열 수 있어요.";
    list.innerHTML = maps.map((item) => `
      <li>
        <a class="map-mine-link" href="/m/${item.id}">
          <span>
            <strong>${MapApp.escapeHtml(item.hostName)}님의 짝꿍지도</strong>
            <small>${MapApp.escapeHtml(item.subline)}</small>
          </span>
          <em>열기</em>
        </a>
      </li>
    `).join("");
    return me;
  }

  /** 계정에 붙은 지도와 이 폰에만 있는 지도를 합친다. 같은 id는 계정 쪽을 남긴다. */
  function mergeMaps(me, local) {
    const merged = new Map();
    (me.loggedIn ? me.maps || [] : []).forEach((item) => {
      merged.set(item.id, {
        id: item.id,
        hostName: item.hostName,
        subline: item.place ? `${item.place} · ${item.total}명` : "눌러서 지도 열기"
      });
    });
    (local || []).forEach((item) => {
      if (merged.has(item.id)) {
        return;
      }
      const view = item.view || {};
      const grade = view.conquest ? view.conquest.grade : "";
      const bits = [view.hostSido, `${view.total || 0}명`, grade].filter(Boolean);
      merged.set(item.id, {
        id: item.id,
        hostName: view.hostName || item.name || "내",
        subline: bits.length ? bits.join(" · ") : "눌러서 지도 열기"
      });
    });
    return [...merged.values()];
  }

  function fillAccount(el, me) {
    if (!el) {
      return;
    }
    el.hidden = !me.loggedIn;
    if (me.loggedIn) {
      el.innerHTML = `<b>카카오 로그인됨</b> · ${MapApp.escapeHtml(me.nickname || "계정")} · <a href="/logout">로그아웃</a>`;
    }
  }

  /**
   * 지도 만들기는 로그인 없이 된다. 이미 내 지도가 있을 때만 만들기 카드를 감춘다.
   * 로그인은 "만든 지도를 지키는 장치"라서 만들기 뒤로 미룬다.
   */
  function applyCreateGate(me, maps) {
    const createCard = document.getElementById("create-map");
    const gate = document.getElementById("create-gate");
    const login = document.getElementById("create-login");
    const lead = document.getElementById("create-lead");
    const hasMap = (maps || []).length > 0;
    if (login) {
      login.href = MapApp.loginUrl("/#create-map");
    }
    if (createCard) {
      createCard.hidden = hasMap;
    }
    if (gate) {
      gate.hidden = me.loggedIn;
    }
    fillAccount(document.getElementById("account-bar"), me);
    fillAccount(document.getElementById("account-bar-maps"), me);
    if (lead) {
      lead.textContent = me.loggedIn
        ? `지금 만들면 카카오(${me.nickname || "내 계정"})에 바로 저장돼요.`
        : "이름·생일·사는 곳만 적으면 바로 내 지도가 생겨요. 로그인은 필요 없어요.";
    }
    createLabel = me.loggedIn ? "만들고 카카오에 저장" : "내 짝꿍지도 만들기";
    const submit = document.getElementById("create-submit");
    if (submit) {
      submit.textContent = createLabel;
    }
  }

  /** 카카오 닉네임을 이름 칸에 미리 채움. 이미 적은 값이 있으면 안 건드림 */
  function fillNickname(me) {
    const name = document.getElementById("create-name");
    const nickname = String(me.nickname || "").trim();
    if (!me.loggedIn || !name || name.value || nickname.length < 2 || nickname === "카카오") {
      return;
    }
    name.value = nickname.slice(0, 8);
  }

  /** 로그인에서 돌아온 결과를 바로 알림. 조용히 같은 화면으로 돌아오면 됐는지 모름 */
  function announceLogin(me, restored) {
    if (!loginState) {
      return;
    }
    MapApp.track("login_return", { state: loginState, place: "home" });
    if (loginState === "ok" && me.loggedIn) {
      MapApp.showToast("카카오 로그인 완료 · 저장된 지도는 아직 없어요", 4200);
      showNoMapNotice(me);
    } else if (loginState === "cancel") {
      MapApp.showToast(restored ? "로그인을 취소했어요. 적던 내용은 그대로예요." : "로그인을 취소했어요.", 3200);
    } else if (loginState === "fail" || loginState === "ok") {
      MapApp.showToast("카카오 로그인이 안 됐어요. 잠시 뒤 다시 눌러 주세요.", 4200);
    }
  }

  function showError(message) {
    errorBox.hidden = false;
    errorBox.textContent = message;
  }

  function hideError() {
    errorBox.hidden = true;
    errorBox.textContent = "";
  }
})();
