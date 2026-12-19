(() => {
  const node = document.getElementById("map-json");
  let view = node ? JSON.parse(node.textContent || "{}") : {};
  const token = MapApp.tokenOf(view.id);
  let me = { loggedIn: false, nickname: "" };
  // 이미 핀을 찍은 사람이 "내 지도 만들기" 를 누르면 만들기 폼에 미리 채울 값
  let joinedPrefill = null;
  // 카카오 로그인에서 돌아왔으면 ok | cancel | fail, 메인에서 불러왔으면 loaded
  const loginState = MapApp.takeQuery("login");
  // 메인에서 막 만들고 넘어왔으면 1 (main.js 만들기 성공)
  const justCreated = MapApp.takeQuery("new") === "1";
  // 앱 안 브라우저에서 "크롬으로 열기" 로 넘어왔으면 story. 스토리 버튼으로 바로 데려감
  const askStory = MapApp.takeQuery("share") === "story";

  boot();

  async function boot() {
    try {
      me = await MapApp.syncAccount();
    } catch (error) {
      // keep going
    }
    if (token || !view.host) {
      try {
        view = await MapApp.api(`/api/maps/${view.id}`, { token });
      } catch (error) {
        // keep server view
      }
    }
    MapBoard.bindUi();
    bind();
    await render(view);
    announceLogin();
    pointStory();
  }

  function pointStory() {
    const button = document.getElementById("story-map");
    if (!askStory || !button) {
      return;
    }
    button.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
    button.classList.add("is-pointed");
    MapApp.showToast("여기 '인스타 스토리에 올리기' 를 누르면 바로 인스타로 보낼 수 있어요.", 5000);
    MapApp.track("story_external_return", { place: view.host ? "host" : "guest" });
  }

  /** 카카오에 내 지도가 있는지. 계정당 1개라 이 지도가 아니면 다른 지도가 저장된 것 */
  function accountMap() {
    return me.loggedIn ? (me.maps || [])[0] || null : null;
  }

  function isAccountMap() {
    return me.loggedIn && (me.maps || []).some((item) => item.id === view.id);
  }

  function otherAccountMap() {
    return me.loggedIn ? (me.maps || []).find((item) => item.id !== view.id) || null : null;
  }

  /** 로그인에서 돌아온 결과를 바로 알림. 예전엔 같은 첫 화면으로만 돌아와서 됐는지 몰랐음 */
  function announceLogin() {
    if (!loginState) {
      return;
    }
    MapApp.track("login_return", { state: loginState, place: view.host ? "host" : "guest" });
    const saved = accountMap();
    const nick = me.nickname ? `카카오(${me.nickname})` : "카카오";
    if (loginState === "loaded") {
      MapApp.showToast(`${view.hostName}님 지도를 불러왔어요.`, 3600);
    } else if (loginState === "ok" && me.loggedIn) {
      if (view.host && isAccountMap()) {
        MapApp.showToast(token
          ? `✅ ${nick}에 저장했어요. 이제 어디서든 카카오 로그인만 하면 이 지도가 열려요.`
          : "카카오에 저장된 내 지도를 열었어요. 여기서 친구 초대·수정을 할 수 있어요.", 5200);
      } else if (view.host && saved) {
        MapApp.showToast("이 카카오엔 이미 다른 지도가 저장돼 있어요. 아래에서 골라 주세요.", 5200);
        document.getElementById("host-save")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
      } else {
        MapApp.showToast("이 카카오 계정엔 이 지도가 저장돼 있지 않아요.", 4200);
      }
    } else if (loginState === "cancel") {
      MapApp.showToast(view.host ? "저장을 취소했어요. 지도는 그대로 있어요." : "로그인을 취소했어요.", 3600);
    } else {
      MapApp.showToast("카카오 로그인이 안 됐어요. 잠시 뒤 다시 눌러 주세요.", 4200);
    }
  }

  async function render(next, paintOptions = {}) {
    view = next;
    document.title = `${view.hostName}님의 짝꿍지도`;
    const hostTitle = document.getElementById("room-host-name");
    if (hostTitle) {
      hostTitle.textContent = view.hostName;
    }
    const hostSign = document.getElementById("host-sign");
    if (hostSign) {
      const sign = [view.hostAnimalEmoji, view.hostAnimal].filter(Boolean).join(" ");
      const text = view.hostStarSign
        ? `${sign} · ${[view.hostStarEmoji, view.hostStarSign].filter(Boolean).join(" ")}`.trim()
        : sign.trim();
      hostSign.hidden = !text;
      hostSign.textContent = text;
    }
    document.getElementById("room-lead").textContent = leadText(view);
    document.getElementById("stage-title").textContent = `${view.hostName}님의 짝꿍지도`;
    const stageHostSign = document.getElementById("stage-host-sign");
    if (stageHostSign) {
      const sign = [view.hostAnimalEmoji, view.hostAnimal].filter(Boolean).join(" ");
      const text = view.hostStarSign
        ? `${sign} · ${[view.hostStarEmoji, view.hostStarSign].filter(Boolean).join(" ")}`.trim()
        : sign.trim();
      stageHostSign.hidden = !text;
      stageHostSign.textContent = text;
    }
    document.getElementById("stage-count").textContent = `${view.total}명 참여`;
    const people = MapApp.sortPeople(view.people);
    renderStats(view.counts);
    // 빈 지도는 0 다섯 칸·확대 안내 대신 지도와 "첫 번째로 핀 찍기" 만 보이게
    const empty = !view.total;
    document.getElementById("map-stats").hidden = empty;
    document.querySelector("#room-map .map-zoom-hint")?.toggleAttribute("hidden", empty);
    // 방장은 "친구 초대" 칸에 같은 스토리 버튼이 있어서 아래 것은 숨김
    document.getElementById("story-map")?.toggleAttribute("hidden", !!view.host);
    document.querySelector(".map-capture-row > p")?.toggleAttribute("hidden", !!view.host);
    renderConquest(view.conquest);
    renderThrone(people);
    MapApp.renderAnimals(empty ? [] : view.animalCounts);
    const mbtiHead = document.getElementById("map-mbti-head");
    if (mbtiHead) {
      mbtiHead.hidden = !view.mbtiHeadline;
      mbtiHead.textContent = view.mbtiHeadline || "";
    }
    renderRank(people);
    document.getElementById("host-tools").hidden = !view.host;
    document.getElementById("guest-create-box").hidden = !!view.host;
    fillJoinCard(people);
    if (view.host) {
      document.getElementById("edit-name").value = view.hostName;
      MapApp.bindBirthInput(document.getElementById("edit-birth"));
      document.getElementById("edit-birth").value = view.hostBirthDate || "";
      const editMbti = document.getElementById("edit-mbti");
      if (editMbti) {
        editMbti.value = view.hostMbti || "";
      }
      MapApp.bindMbtiInput(editMbti);
      const nudge = document.getElementById("birth-nudge");
      if (nudge) {
        nudge.hidden = !!view.hostBirthDate;
      }
      const editWrap = document.getElementById("host-edit-wrap");
      const editToggle = document.getElementById("host-edit-toggle");
      if (editWrap && editToggle && !editWrap.dataset.touched) {
        // 생일이 없으면 적으라고 펼쳐 둔다
        editWrap.hidden = !!view.hostBirthDate;
        editToggle.hidden = !editWrap.hidden;
      }
      MapApp.bindRegionSelects(
        document.getElementById("edit-sido"),
        document.getElementById("edit-sigungu"),
        view.hostSigunguCode
      );
      document.getElementById("host-keep-lead").textContent =
        "카톡으로 보내면 친구는 닉네임, 사는 곳, 생일을 적어요. 목록에는 띠랑 별자리만 보여요.";
      renderSaveBox();
    }
    document.getElementById("host-done").hidden = !(view.host && justCreated);
    document.getElementById("guest-owner-hint").hidden = !!view.host || me.loggedIn;
    document.getElementById("guest-owner-login").href = MapApp.loginUrl(`/m/${view.id}`);
    await MapBoard.paint({
      wrapId: "korea-wrap",
      host: { name: view.hostName, sidoCode: view.hostSidoCode, sigunguCode: view.hostSigunguCode },
      people,
      onDeletePerson: view.host ? deletePerson : null,
      quiet: !!paintOptions.quiet,
      freshName: paintOptions.freshName || ""
    });
  }

  /** 카카오 저장 칸: 저장됨 / 저장하기 / 이 계정엔 이미 다른 지도 */
  function renderSaveBox() {
    const saved = document.getElementById("account-saved");
    const loginBox = document.getElementById("host-login-box");
    const conflictBox = document.getElementById("host-conflict-box");
    const status = document.getElementById("account-status");
    const other = otherAccountMap();
    const conflict = !view.claimed && !!other;
    saved.hidden = !view.claimed;
    loginBox.hidden = !!view.claimed || conflict;
    conflictBox.hidden = !conflict;
    if (view.claimed) {
      status.textContent = me.loggedIn && !isAccountMap()
        ? "🔒 다른 카카오 계정에 저장된 지도예요"
        : me.nickname ? `🔒 카카오에 저장됨 · ${me.nickname}` : "🔒 카카오에 저장됨";
    } else if (conflict) {
      const who = me.nickname ? `${me.nickname}님 카카오` : "이 카카오";
      const count = other.total ? ` (${other.total}명 참여)` : "";
      document.getElementById("host-conflict-text").textContent =
        `${who}에는 '${other.hostName}님의 짝꿍지도'${count}가 이미 저장돼 있어요. 그 지도를 열거나, 대신 이 지도를 저장할 수 있어요.`;
      document.getElementById("host-conflict-open").href = `/m/${other.id}`;
    } else {
      document.getElementById("host-login").href = MapApp.loginUrl(`/m/${view.id}`);
    }
  }

  /** 계정당 1개를 지키면서 저장할 지도를 이 지도로 바꿈. 원래 지도는 지우지 않고 계정에서만 뗌 */
  async function swapAccountMap() {
    const other = otherAccountMap();
    const name = other ? `${other.hostName}님의 짝꿍지도` : "원래 지도";
    const pins = other && other.total ? `\n그 지도엔 친구 ${other.total}명의 핀이 있어요.` : "";
    if (!window.confirm(`'${name}' 대신 이 지도를 카카오에 저장할까요?\n원래 지도는 지워지지 않지만 카카오에서 빠져서, 그 지도를 만든 폰에서만 관리할 수 있어요.${pins}`)) {
      return;
    }
    try {
      const next = await MapApp.api(`/api/maps/${view.id}/account`, { method: "POST", token });
      me = await MapApp.api("/api/me");
      await render(next, { quiet: true });
      MapApp.track("account_swap", { pins: other ? other.total : 0 });
      MapApp.showToast("✅ 이 지도를 카카오에 저장했어요.", 4200);
    } catch (err) {
      MapApp.showToast(err.message);
    }
  }

  function fillJoinCard(people) {
    const card = document.getElementById("join-card");
    if (!card) {
      return;
    }
    const bar = document.getElementById("join-bar");
    if (view.host) {
      card.hidden = true;
      if (bar) {
        bar.hidden = true;
      }
      return;
    }
    let joined = MapApp.joinedName(view.id);
    const mine = joined ? (people || []).find((person) => person.name === joined) : null;
    if (joined && !mine) {
      MapApp.setJoined(view.id, "");
      joined = "";
    }
    const editing = !!mine;
    // 폼은 지도 아래에 접어 두고 버튼을 눌러야 펼침. 지도를 먼저 보여 주려는 것
    card.hidden = card.dataset.open !== "1";
    // 정원이 찼으면 폼을 열기 전에 알림 (예전엔 다 적고 제출해야 거절됨)
    const full = !editing && view.total >= Number(bar?.dataset.max || 60);
    if (full) {
      card.hidden = true;
    }
    if (bar) {
      bar.hidden = false;
      // 이미 핀을 찍은 사람의 다음 할 일은 내 지도 만들기. 고치기는 작은 글자 버튼으로
      document.getElementById("join-open").hidden = editing || full || !card.hidden;
      document.getElementById("join-create").hidden = !editing || !card.hidden;
      document.getElementById("join-edit").hidden = !editing || !card.hidden;
      document.getElementById("join-peek-create").hidden = editing || full || !card.hidden;
      document.getElementById("join-sub").hidden = full;
      document.getElementById("join-open").textContent = view.total ? "📍 나도 핀 찍기" : "📍 첫 번째로 핀 찍기";
      document.getElementById("join-sub").textContent = editing
        ? `${mine.name}님 핀은 찍혀 있어요. 이제 내 지도 차례!`
        : view.total
          ? "닉네임·사는 곳·생일만 적으면 30초"
          : "아직 아무도 없어요. 지금 찍으면 1등 자리예요";
      if (editing) {
        joinedPrefill = {
          name: mine.name,
          sigunguCode: mine.sigunguCode || "",
          birthDate: (mine.birthDate || "").slice(0, 10),
          mbti: mine.mbti || "",
          fromHost: view.hostName,
          myRank: (people || []).indexOf(mine) + 1,
          rankTotal: (people || []).length
        };
      } else {
        joinedPrefill = null;
      }
      const fullBox = document.getElementById("join-full");
      if (fullBox) {
        fullBox.hidden = !full;
      }
    }
    document.getElementById("join-kicker").textContent = editing ? "내 기록" : "바로 참여";
    document.getElementById("join-title").textContent = editing
      ? "잘못 적었으면 여기서 바꿔요"
      : "닉네임과 생일만 적으면 핀이 찍혀요";
    document.getElementById("join-submit").textContent = editing
      ? "내 정보 수정"
      : "궁합 확인하고 들어가기";
    const birthEl = document.getElementById("join-birth");
    MapApp.bindBirthInput(birthEl);
    if (editing) {
      document.getElementById("join-name").value = mine.name;
      birthEl.value = (mine.birthDate || "").slice(0, 10);
      const joinMbti = document.getElementById("join-mbti");
      if (joinMbti) {
        joinMbti.value = mine.mbti || "";
      }
    }
    MapApp.bindMbtiInput(document.getElementById("join-mbti"));
    MapApp.bindRegionSelects(
      document.getElementById("join-sido"),
      document.getElementById("join-sigungu"),
      mine ? mine.sigunguCode : ""
    );
  }

  function leadText(view) {
    const bural = (view.counts || []).find((item) => item.filterKey === "부랄짝꿍");
    const n = bural ? bural.count : 0;
    const bits = [view.hostSido];
    bits.push(`${view.total}명 참여`);
    bits.push(`부랄짝꿍 ${n}명`);
    return bits.join(" · ");
  }

  /** 등급 배지 · 정복도 바 · 빈 지역 초대 문구. 자랑거리와 초대 이유를 한자리에 둔다. */
  function renderConquest(conquest) {
    const badge = document.getElementById("room-grade-badge");
    const top = document.getElementById("room-grade-top");
    const fill = document.getElementById("room-conquest-fill");
    const text = document.getElementById("room-conquest-text");
    const nudge = document.getElementById("invite-nudge");
    if (!conquest) {
      return;
    }
    if (badge) {
      badge.textContent = [conquest.gradeEmoji, conquest.grade].filter(Boolean).join(" ");
    }
    if (top) {
      top.hidden = !conquest.topPercent;
      top.textContent = conquest.topPercent ? `상위 ${conquest.topPercent}%` : "";
    }
    if (fill) {
      fill.style.width = `${conquest.percent}%`;
    }
    if (text) {
      text.textContent = `전국 정복도 ${conquest.percent}% · ${conquest.sidoFilled}/${conquest.sidoTotal}개 시도`;
    }
    if (nudge) {
      const copy = MapApp.inviteCopy(view);
      const text = copy.nudge || conquest.inviteNudge || "";
      nudge.hidden = !text;
      nudge.textContent = text;
    }
  }

  /** 1등 짝꿍을 왕좌로 세운다. 게스트가 넘고 싶어지는 자리. */
  function renderThrone(people) {
    const box = document.getElementById("map-throne");
    if (!box) {
      return;
    }
    const top = (people || [])[0];
    if (!top) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    const meta = MapApp.rankMeta(top);
    const best = Math.max(top.score || 0, top.reverseScore || 0);
    box.hidden = false;
    box.style.setProperty("--throne", meta.color);
    box.innerHTML = `
      <span class="map-throne-crown" aria-hidden="true">👑</span>
      <span class="map-throne-body">
        <small>지금 ${MapApp.escapeHtml(view.hostName)}님의 1등 짝꿍</small>
        <strong>${MapApp.escapeHtml(top.name)}</strong>
        <em>${MapApp.heartOf(meta.label)} ${MapApp.escapeHtml(meta.label)}</em>
      </span>
      <b>${best}</b>`;
  }

  function renderStats(counts) {
    const box = document.getElementById("map-stats");
    box.innerHTML = counts.map((count) => `
      <button type="button" class="map-stat" style="--stat:${count.color}" data-filter="${count.filterKey}">
        <b>${count.count}</b>
        <span>${count.label}</span>
      </button>
    `).join("");
  }

  function renderRank(people) {
    const list = document.getElementById("map-rank");
    const wasOpen = list.dataset.opened === "1";
    list.innerHTML = people.map((person, index) => MapApp.rankRowHtml(person, index, view.hostName)).join("");
    MapApp.foldRank(list, people.length);
    if (wasOpen) {
      list.classList.add("is-open");
      list.parentElement?.querySelector(".map-rank-more")?.remove();
    }
    MapApp.revealRank(list);
  }

  function bind() {
    MapApp.bindRegionSelects(
      document.getElementById("join-sido"),
      document.getElementById("join-sigungu")
    );
    MapApp.bindBirthInput(document.getElementById("join-birth"));
    MapApp.bindMbtiInput(document.getElementById("join-mbti"));
    MapApp.bindMbtiInput(document.getElementById("edit-mbti"));
    MapApp.bindShare(document.getElementById("host-story"), () => ({
      element: document.getElementById("map-stage"),
      story: true,
      cta: MapApp.inviteCopy(view).cta,
      url: view.shareUrl,
      filename: `${view.hostName}의_짝꿍지도_스토리.png`,
      text: `${view.hostName}님의 짝꿍지도`,
      place: "host_story"
    }));
    document.getElementById("host-done-share")?.addEventListener("click", () => shareInvite("host_done"));
    document.getElementById("host-done-more")?.addEventListener("click", (event) => {
      event.preventDefault();
      document.getElementById("host-tools")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    });
    document.getElementById("host-login")?.addEventListener("click", () => {
      MapApp.track("login_click", { place: "host_save" });
    });
    document.getElementById("guest-owner-login")?.addEventListener("click", () => {
      MapApp.track("login_click", { place: "guest_owner" });
    });
    document.getElementById("host-swap")?.addEventListener("click", swapAccountMap);
    document.getElementById("room-copy")?.addEventListener("click", () => {
      MapApp.track("share_click", { method: "copy", place: "host_copy" });
      MapApp.copyLink(view.shareUrl);
    });
    document.getElementById("room-share").addEventListener("click", () => shareInvite("room_invite"));
    document.getElementById("join-full-create")?.addEventListener("click", () => {
      MapApp.track("guest_create_click", { total: view.total, place: "room_full" });
    });
    document.getElementById("guest-create")?.addEventListener("click", () => {
      if (joinedPrefill) {
        MapApp.savePrefill(joinedPrefill);
      }
      MapApp.track("guest_create_click", { total: view.total, place: "room_bottom" });
    });
    document.getElementById("join-open")?.addEventListener("click", openJoinCard);
    document.getElementById("join-edit")?.addEventListener("click", openJoinCard);
    document.getElementById("join-create")?.addEventListener("click", () => {
      if (joinedPrefill) {
        MapApp.savePrefill(joinedPrefill);
      }
      MapApp.track("guest_create_click", { total: view.total, place: "room_joined", rank: joinedPrefill?.myRank || 0 });
    });
    document.getElementById("join-peek-create")?.addEventListener("click", () => {
      MapApp.track("guest_create_click", { total: view.total, place: "room_peek" });
    });
    document.getElementById("join-form").addEventListener("submit", join);
    document.getElementById("host-edit").addEventListener("submit", updateHost);
    document.getElementById("host-edit-toggle")?.addEventListener("click", () => {
      const wrap = document.getElementById("host-edit-wrap");
      wrap.hidden = false;
      wrap.dataset.touched = "1";
      document.getElementById("host-edit-toggle").hidden = true;
      document.getElementById("edit-name")?.focus();
    });
    document.getElementById("delete-map").addEventListener("click", removeMap);
    MapApp.bindShare(document.getElementById("story-map"), () => ({
      element: document.getElementById("map-stage"),
      story: true,
      cta: MapApp.inviteCopy(view).cta,
      url: view.shareUrl,
      filename: `${view.hostName}의_짝꿍지도_스토리.png`,
      text: `${view.hostName}님의 짝꿍지도`,
      place: "room_story"
    }));
    MapApp.bindShare(document.getElementById("save-map"), () => ({
      element: document.getElementById("map-stage"),
      filename: `${view.hostName}의_짝꿍지도.png`,
      text: `${view.hostName}님의 짝꿍지도`,
      place: "room_map"
    }));
  }

  function shareInvite(place) {
    const copy = MapApp.inviteCopy(view);
    MapApp.shareKakao({
      title: copy.title,
      description: copy.description,
      button: copy.button,
      url: view.shareUrl,
      imageUrl: view.ogImageUrl,
      place
    });
  }

  function openJoinCard() {
    const card = document.getElementById("join-card");
    card.dataset.open = "1";
    card.hidden = false;
    ["join-open", "join-create", "join-edit", "join-peek-create"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.hidden = true;
      }
    });
    MapApp.track("join_open", { total: view.total });
    card.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }

  function closeJoinCard() {
    const card = document.getElementById("join-card");
    card.dataset.open = "";
    card.hidden = true;
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  async function join(event) {
    event.preventDefault();
    const error = document.getElementById("join-error");
    const button = document.getElementById("join-submit");
    const previousName = MapApp.joinedName(view.id);
    const editing = !!(previousName && (view.people || []).some((person) => person.name === previousName));
    error.hidden = true;
    button.disabled = true;
    button.textContent = editing ? "수정하는 중..." : "이름궁합 보는 중...";
    try {
      if (editing) {
        const data = await MapApp.api(`/api/maps/${view.id}/me`, {
          method: "PATCH",
          body: {
            previousName,
            guestName: document.getElementById("join-name").value,
            sigunguCode: document.getElementById("join-sigungu").value,
            birthDate: document.getElementById("join-birth").value,
            mbti: document.getElementById("join-mbti")?.value || ""
          }
        });
        MapApp.setJoined(view.id, data.guestName);
        closeJoinCard();
        await render(data.map);
        MapApp.showToast("내 정보를 바꿨어요.");
      } else {
        const data = await MapApp.api(`/api/maps/${view.id}/join`, {
          method: "POST",
          body: {
            guestName: document.getElementById("join-name").value,
            sigunguCode: document.getElementById("join-sigungu").value,
            birthDate: document.getElementById("join-birth").value,
            mbti: document.getElementById("join-mbti")?.value || ""
          }
        });
        MapApp.setJoined(view.id, data.guestName);
        MapApp.track("guest_join_success", { rank: data.myRank, total: data.rankTotal });
        closeJoinCard();
        const before = view;
        await showMyPinDrop(before, data);
        await render(data.map, { quiet: true, freshName: data.guestName });
        await playReveal(data);
        MapApp.celebrateJoin(data.guestName);
      }
    } catch (err) {
      error.hidden = false;
      error.textContent = err.message;
    } finally {
      button.disabled = false;
      button.textContent = editing ? "내 정보 수정" : "궁합 확인하고 들어가기";
    }
  }

  /** 결과 카드 전에 지도로 올라가서 내 핀이 떨어지고 동네가 칠해지는 걸 먼저 보여 줌 */
  async function showMyPinDrop(before, data) {
    const after = data.map;
    const person = (after.people || []).find((item) => item.name === data.guestName);
    const stage = document.getElementById("room-map");
    if (!person || !stage) {
      return;
    }
    const bar = document.getElementById("join-bar");
    if (bar) {
      bar.hidden = true;
    }
    const reduced = prefersReducedMotion();
    stage.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    if (reduced) {
      return;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 520));
    await MapBoard.dropPin({
      wrapId: "korea-wrap",
      host: { name: after.hostName, sidoCode: after.hostSidoCode, sigunguCode: after.hostSigunguCode },
      people: MapApp.sortPeople(after.people),
      person,
      banner: dropBanner(before, after, person)
    });
  }

  function dropBanner(before, after, person) {
    const was = before.conquest || {};
    const now = after.conquest || {};
    const place = String(person.sido || "").trim();
    const sidoName = place.split(/\s+/)[0] || place;
    const title = `📍 ${person.name} 핀 꽂힘 · ${place}`;
    if ((now.sidoFilled || 0) > (was.sidoFilled || 0)) {
      return { title, sub: `${sidoName} 첫 정복! 전국 정복도 ${was.percent || 0}% → ${now.percent || 0}%` };
    }
    const sameArea = (after.people || []).filter((item) => item.sigunguCode === person.sigunguCode).length;
    return {
      title,
      sub: sameArea > 1 ? `이 동네 친구 ${sameArea}명째 · 전국 정복도 ${now.percent || 0}%` : `전국 정복도 ${now.percent || 0}%`
    };
  }

  async function playReveal(data) {
    const box = document.getElementById("join-result");
    box.hidden = false;
    box.classList.remove("is-done");
    box.style.setProperty("--score-color", data.color);
    box.innerHTML = `
      <div class="map-share-card" id="share-card">
        <p class="map-result-status" id="reveal-status">이름궁합 계산 중</p>
        <div id="reveal-dual"></div>
        <div id="reveal-rank"></div>
        <div id="reveal-chem"></div>
      </div>
      <div class="map-next" id="join-next" hidden>
        <p class="map-next-kicker">다음은 네 차례</p>
        <p class="map-next-line" id="join-next-line"></p>
        <a class="map-cta map-next-cta" id="join-next-create" href="/#create-map">내 지도 만들기</a>
        <button type="button" class="map-save" id="save-result">결과 이미지 저장</button>
      </div>
      ${MapApp.dualFolds(data)}
    `;
    box.scrollIntoView({ behavior: "smooth", block: "center" });
    await MapApp.animateFolds(box);
    document.getElementById("reveal-dual").innerHTML = MapApp.dualScores(data) + MapApp.mbtiHtml(data);
    await MapApp.animateScores(box);
    const rankBox = document.getElementById("reveal-rank");
    if (rankBox) {
      if (data.rankLine) {
        rankBox.outerHTML = `
          <p class="map-my-rank">
            <b>${data.myRank}위</b>
            <span>${MapApp.escapeHtml(data.rankLine)}</span>
          </p>`;
      } else {
        rankBox.remove();
      }
    }
    box.querySelector(".map-dual")?.insertAdjacentHTML("afterend", MapApp.gradeLineHtml(data));
    const chem = document.getElementById("reveal-chem");
    if (chem) {
      chem.outerHTML = MapApp.chemistryHtml(data);
    }
    document.getElementById("reveal-status").textContent = `${MapApp.josa(data.hostName, "이랑", "랑")} ${data.guestName}`;
    box.classList.add("is-done");
    showNext(data);
    MapApp.bindShare(document.getElementById("save-result"), () => ({
      element: document.getElementById("share-card"),
      url: view.shareUrl,
      filename: `${data.hostName}_${data.guestName}_이름궁합.png`,
      text: `${MapApp.josa(data.hostName, "이랑", "랑")} ${data.guestName} 이름궁합`,
      place: "room_result"
    }));
  }

  /** 결과 바로 아래에 "네 지도에선 누가 1위?" 를 붙여서 합류한 사람이 자기 지도를 만들게 한다 */
  function showNext(data) {
    const box = document.getElementById("join-next");
    const line = document.getElementById("join-next-line");
    const create = document.getElementById("join-next-create");
    if (!box || !line || !create) {
      return;
    }
    const rank = data.myRank > 0 ? `${data.hostName}님 지도에서 ${data.myRank}위` : `${data.hostName}님 지도에 들어왔어요`;
    const tail = data.myRank === 1
      ? "1등 자리 지켰네요. 네 지도에선 누가 1위일까?"
      : data.myRank > 0 && data.myRank <= 3
        ? "아깝다. 네 지도에선 누가 1위일까?"
        : "네 지도에선 누가 1위일까? 만들어서 친구들 불러 봐요.";
    line.textContent = `${data.guestName}, ${rank}. ${tail}`;
    const prefill = {
      name: data.guestName,
      sigunguCode: document.getElementById("join-sigungu")?.value || "",
      birthDate: document.getElementById("join-birth")?.value || "",
      mbti: document.getElementById("join-mbti")?.value || "",
      fromHost: data.hostName,
      myRank: data.myRank,
      rankTotal: data.rankTotal
    };
    create.addEventListener("click", () => {
      MapApp.savePrefill(prefill);
      MapApp.track("guest_create_click", { total: view.total, place: "join_result", rank: data.myRank });
    });
    const bottom = document.getElementById("guest-create");
    if (bottom) {
      bottom.addEventListener("click", () => MapApp.savePrefill(prefill));
    }
    box.hidden = false;
  }

  async function updateHost(event) {
    event.preventDefault();
    const error = document.getElementById("edit-error");
    const button = document.getElementById("edit-submit");
    error.hidden = true;
    button.disabled = true;
    try {
      const next = await MapApp.api(`/api/maps/${view.id}`, {
        method: "PATCH",
        token,
        body: {
          hostName: document.getElementById("edit-name").value,
          hostSigunguCode: document.getElementById("edit-sigungu").value,
          hostBirthDate: document.getElementById("edit-birth").value,
          hostMbti: document.getElementById("edit-mbti")?.value || ""
        }
      });
      if (token) {
        MapApp.saveMap({ id: next.id, token, name: next.hostName });
      }
      await render(next);
      MapApp.showToast("내 정보를 바꿨어요.");
    } catch (err) {
      error.hidden = false;
      error.textContent = err.message;
    } finally {
      button.disabled = false;
    }
  }

  async function deletePerson(personId) {
    if (!window.confirm("이 친구를 지도에서 지울까요?")) {
      return;
    }
    try {
      const next = await MapApp.api(`/api/maps/${view.id}/people/${personId}`, {
        method: "DELETE",
        token
      });
      MapBoard.closeSheet();
      await render(next);
    } catch (err) {
      MapApp.showToast(err.message);
    }
  }

  async function removeMap() {
    if (!window.confirm("이 짝꿍지도를 삭제할까요? 친구 핀도 같이 사라져요.")) {
      return;
    }
    try {
      await MapApp.api(`/api/maps/${view.id}`, { method: "DELETE", token });
      MapApp.removeMap(view.id);
      window.location.href = "/";
    } catch (err) {
      MapApp.showToast(err.message);
    }
  }
})();
