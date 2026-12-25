/* The demo uses independent starting states and one set of gameplay rules. */
(() => {
  "use strict";

  const demo = document.querySelector("[data-tower-demo]");
  if (!demo) return;

  const get = name => demo.querySelector("[data-tower-" + name + "]");
  const set = (name, text) => { get(name).textContent = text; };
  const MAX_FLOOR = 50;
  const MATERIAL_CAP = 100;
  const REPEAT_MATERIAL = 8;
  const FIRST_MARKS = 20;
  const EFFECTS = [
    { floor: 10, bonus: 4 },
    { floor: 20, bonus: 8 },
    { floor: 30, bonus: 12 },
    { floor: 40, bonus: 16 }
  ];
  const RANK_REWARDS = [
    { label: "1위", marks: 200, medals: 20 },
    { label: "2–10위", marks: 150, medals: 15 },
    { label: "11–100위", marks: 100, medals: 10 },
    { label: "그 외 기록 보유", marks: 50, medals: 5 }
  ];
  const priorReward = RANK_REWARDS[2];
  const scenarios = {
    normal: {},
    "near-cap": { material: 97 },
    cap: { material: 100 },
    mission: { highest: 20, selected: 20, center: 20, tickets: 4 },
    effects: { highest: 40, selected: 40, center: 40, earned: [10, 20, 30, 40] },
    ticket: { tickets: 0 },
    closed: { ended: true, rankPayment: "pending" },
    paid: { highest: 0, selected: 1, center: 3, material: 0, earned: [], marks: 100, medals: 10, rankPayment: "paid", days: 30 }
  };

  const dialog = get("dialog");
  const caseSelect = get("case");
  const moves = [...demo.querySelectorAll("[data-tower-move]")];
  let state = startingState("normal");
  let previous = null;
  let trigger = null;
  let returnTarget = null;

  function startingState(scenario) {
    return {
      highest: 15, selected: 16, center: 15, tickets: 6, material: 68,
      marks: 0, medals: 0, earned: [10], ended: false, days: 8,
      rankPayment: "none", scenario, ...scenarios[scenario]
    };
  }

  function pendingMission(floor) {
    return floor <= state.highest && EFFECTS.some(effect => effect.floor === floor) && !state.earned.includes(floor);
  }

  function battleBlock() {
    if (state.ended) return "시즌 종료";
    return state.tickets === 0 ? "입장권 부족" : "";
  }

  function floorStatus(floor) {
    if (floor === state.highest + 1) {
      const block = battleBlock();
      return block ? ["blocked", block] : ["ready", "도전 가능"];
    }
    if (floor > state.highest) return ["locked", "잠김"];
    if (pendingMission(floor)) return ["mission", "미완료 미션"];
    if (floor === state.highest) return ["recent", "최근 클리어"];
    return ["cleared", "클리어"];
  }

  function grantableMaterial() {
    return Math.max(0, Math.min(REPEAT_MATERIAL, MATERIAL_CAP - state.material));
  }

  function floorDescription(floor) {
    if (state.ended) return "시즌이 종료되었습니다. 타워에 다시 입장하면 새 시즌이 시작됩니다.";
    if (state.tickets === 0 && (floor === state.highest + 1 || floor === state.highest || pendingMission(floor))) {
      return "입장권이 필요합니다. 전투에 1장을 사용합니다.";
    }
    if (floor === state.highest + 1) {
      return "최초 보상 휘장 " + FIRST_MARKS + "개, 반복 보상 성장 재료 " + grantableMaterial() + "개";
    }
    if (floor > state.highest) return (floor - 1) + "층을 먼저 클리어하세요.";
    if (pendingMission(floor)) return "강화 효과는 미션 재도전으로만 획득합니다.";
    if (floor === state.highest) return grantableMaterial() ?
      "반복 전투에서 성장 재료 " + grantableMaterial() + "개를 획득합니다." : "시즌 성장 재료를 모두 획득해 반복 전투를 할 수 없습니다.";
    return "반복 전투는 가장 최근에 클리어한 층에서 진행할 수 있습니다.";
  }

  function battleAllowed(action) {
    if (battleBlock()) return false;
    if (action === "repeat") {
      return state.highest > 0 && grantableMaterial() > 0 &&
        (state.selected === state.highest || state.selected === state.highest + 1);
    }
    if (action === "progress") {
      return state.highest < MAX_FLOOR && (state.selected === state.highest || state.selected === state.highest + 1);
    }
    return action === "mission" && pendingMission(state.selected);
  }

  function battlePreview(action) {
    const materials = grantableMaterial();
    const current = state.selected === state.highest || state.selected === state.highest + 1;
    if (action === "mission") {
      const effect = EFFECTS.find(item => item.floor === state.selected);
      return ["미션 재도전", "공격력 +" + effect.bonus + "%"];
    }
    if (action === "repeat") {
      if (!state.highest) return ["반복 전투", "첫 클리어 필요"];
      const title = state.highest + "층 반복 전투";
      if (!current) return [title, "최근 층 선택"];
      return [title, materials ? "재료 " + materials + "개" : "재료 상한 도달"];
    }
    if (state.highest >= MAX_FLOOR) return ["최상층 클리어", "진행 완료"];
    if (!current) return ["다음 층 도전", "도전할 층 선택"];
    return [(state.highest + 1) + "층 도전", "휘장 " + FIRST_MARKS + "개, 재료 " + materials + "개"];
  }

  function renderFloors() {
    get("floors").innerHTML = Array.from({ length: 5 }, (_, index) => {
      const floor = state.center + 2 - index;
      const [kind, label] = floorStatus(floor);
      return '<li><button type="button" class="tower-floor__button" data-floor="' + floor +
        '" data-floor-kind="' + kind + '" aria-pressed="' + (floor === state.selected) +
        '"><strong>' + floor + '층</strong><span>' + label + '</span></button></li>';
    }).join("");
    moves[0].disabled = state.center >= MAX_FLOOR - 2;
    moves[1].disabled = state.center <= 3;
  }

  function render() {
    const [statusKind, statusText] = floorStatus(state.selected);
    const bestEffect = Math.max(0, ...state.earned);
    const activeEffect = EFFECTS.find(effect => effect.floor === bestEffect);
    const effectIndex = activeEffect ? EFFECTS.indexOf(activeEffect) : -1;
    const remaining = MATERIAL_CAP - state.material;
    renderFloors();
    set("tickets", state.tickets + "장");
    set("season", state.ended ? "종료" : "종료까지 " + state.days + "일");
    set("best", state.highest ? state.highest + "층" : "기록 없음");
    set("floor-status", statusText);
    get("floor-status").dataset.kind = statusKind;
    set("floor-title", state.selected + "층");
    set("floor-copy", floorDescription(state.selected));
    set("material", state.material + " / " + MATERIAL_CAP);
    demo.querySelector("progress").value = state.material;
    set("budget-copy", remaining ? "이번 시즌 " + remaining + "개 더 획득 가능" : "이번 시즌 획득 한도 도달");
    set("effect-summary", state.earned.length === EFFECTS.length ? "모든 단계 획득" :
      effectIndex >= 0 ? (effectIndex + 1) + "단계 적용 중" : "획득한 효과 없음");

    const nodes = get("effects");
    nodes.innerHTML = EFFECTS.map((effect, index) => {
      const label = effect.floor === bestEffect ? "적용 중" : state.earned.includes(effect.floor) ? "획득" : "미획득";
      return '<button type="button" class="tower-effect" data-tower-open="effect" data-effect-floor="' +
        effect.floor + '" data-effect-state="' + label + '" aria-haspopup="dialog"><strong>' +
        (index + 1) + '단계</strong><span>' + effect.floor + '층</span><span class="tower-effect__state">' + label + '</span></button>';
    }).join("");

    for (const button of demo.querySelectorAll("[data-tower-action]")) {
      const action = button.dataset.towerAction;
      if (action === "reenter") {
        button.hidden = !state.ended;
        continue;
      }
      button.hidden = state.ended || (action === "mission" && !pendingMission(state.selected));
      if (button.hidden) continue;
      button.disabled = !battleAllowed(action);
      const [title, detail] = battlePreview(action);
      const hint = document.createElement("small");
      hint.textContent = detail;
      button.replaceChildren(title, hint);
      button.setAttribute("aria-describedby", "tower-cost");
    }

    const prompt = state.ended ? "재입장하면 이전 시즌 랭킹 보상을 지급합니다." :
      state.tickets === 0 ? "입장권 부족, 전투당 1장 필요" :
      state.tickets === 1 ? "마지막 입장권, 전투당 1장 소모" : "전투당 입장권 1장 소모";
    set("feedback", prompt);
    caseSelect.value = state.scenario;
    get("undo").disabled = previous === null;
  }

  function selectFloor(floor) {
    state.selected = floor;
    if (Math.abs(floor - state.center) > 2) {
      state.center = Math.min(MAX_FLOOR - 2, Math.max(3, floor));
    }
  }

  function effectPopup(floor, from) {
    const effect = EFFECTS.find(item => item.floor === floor);
    const bestEffect = Math.max(0, ...state.earned);
    const unlocked = floor <= state.highest;
    const rows = EFFECTS.map((item, index) => {
      const label = item.floor === bestEffect ? "적용 중" : state.earned.includes(item.floor) ? "획득" : "미획득";
      return '<tr><th scope="row">' + (index + 1) + '단계</th><td>' + item.floor +
        '층 미션</td><td>공격력 +' + item.bonus + '%</td><td>' + label + '</td></tr>';
    }).join("");
    const summary = state.earned.length === EFFECTS.length ? "타워 효과를 전부 획득했습니다." :
      "획득한 효과 중 가장 높은 단계 하나가 적용됩니다.";
    openDialog("타워 강화 효과", '<p class="tower-dialog__lead">' + floor + '층 미션 보상, 공격력 +' +
      effect.bonus + '%</p><table class="tower-dialog__table"><thead><tr><th scope="col">단계</th>' +
      '<th scope="col">조건</th><th scope="col">효과</th><th scope="col">상태</th></tr></thead><tbody>' +
      rows + '</tbody></table><p>' + summary + '</p>' +
      (unlocked && pendingMission(floor) && !state.ended ?
        '<button type="button" class="tower-button tower-button--primary" data-tower-jump="' + floor + '">미션 층으로 이동</button>' : ""), from);
  }

  function rankPopup(from) {
    const rows = RANK_REWARDS.map(reward => '<tr><th scope="row">' + reward.label + '</th><td>' +
      reward.marks + '개</td><td>' + reward.medals + '개</td></tr>').join("");
    const messages = {
      none: "시즌 종료 후 순위를 확정합니다. 이전 시즌 보상은 타워에 다시 입장하면 지급됩니다.",
      pending: "이전 시즌 42위, 보상 지급 대기 중입니다. 타워에 다시 입장하면 받을 수 있습니다.",
      paid: "이전 시즌 42위 보상 지급 완료"
    };
    openDialog("랭킹 보상", '<p class="tower-dialog__lead">' + messages[state.rankPayment] +
      '</p><table class="tower-dialog__table"><caption>순위 구간과 보상 예시</caption><thead><tr><th scope="col">순위</th>' +
      '<th scope="col">휘장</th><th scope="col">메달</th></tr></thead><tbody>' + rows +
      '</tbody></table><p>보유 휘장 ' + state.marks + '개, 메달 ' + state.medals + '개</p>', from);
  }

  function openDialog(title, html, from) {
    set("dialog-title", title);
    get("dialog-body").innerHTML = html;
    trigger = from;
    returnTarget = null;
    dialog.showModal();
    get("close").focus();
  }

  function openResult(title, items, note, from) {
    const rewards = items.map(([name, count]) => '<div><dt>' + name + '</dt><dd>' +
      count + '</dd></div>').join("");
    openDialog(title, '<dl class="tower-dialog__rewards">' + rewards + '</dl><p>' + note + '</p>', from);
  }

  function reenter(from) {
    if (!state.ended || state.rankPayment !== "pending") return;
    const marks = state.marks + priorReward.marks;
    const medals = state.medals + priorReward.medals;
    const scenario = state.scenario;
    state = { ...startingState("paid"), marks, medals, scenario };
    render();
    openResult("이전 시즌 보상", [["휘장", "+" + priorReward.marks + "개"], ["메달", "+" + priorReward.medals + "개"]],
      "이전 시즌 42위 보상을 지급했습니다. 새 시즌의 1층에 도전할 수 있습니다.", from);
  }

  function battle(action, from) {
    if (!battleAllowed(action)) return;
    const floor = action === "progress" ? state.highest + 1 :
      action === "repeat" ? state.highest : state.selected;
    state.tickets -= 1;
    selectFloor(floor);
    if (action === "mission") {
      const effect = EFFECTS.find(item => item.floor === floor);
      state.earned = [...state.earned, floor];
      render();
      openResult(floor + "층 미션 완료", [["강화 효과", "공격력 +" + effect.bonus + "%"]],
        "획득한 효과 중 가장 높은 단계가 적용됩니다.", from);
      return;
    }

    const material = grantableMaterial();
    state.material += material;
    const rewards = [["성장 재료", "+" + material + "개"]];
    if (action === "progress") {
      state.highest = floor;
      state.marks += FIRST_MARKS;
      rewards.unshift(["최초 보상 휘장", "+" + FIRST_MARKS + "개"]);
    }
    render();
    const note = material < REPEAT_MATERIAL ? "성장 재료는 남은 시즌 한도만큼 지급했습니다." :
      action === "progress" && pendingMission(floor) ? "이 층의 미완료 미션에 다시 도전할 수 있습니다." :
      action === "progress" && floor < MAX_FLOOR ? (floor + 1) + "층이 열렸습니다." : "전투 결과를 반영했습니다.";
    openResult(floor + "층 클리어", rewards, note, from);
  }

  function savePrevious() {
    // Each mission update replaces earned rather than mutating the saved array.
    previous = { ...state };
  }

  caseSelect.addEventListener("change", () => {
    savePrevious();
    state = startingState(caseSelect.value);
    render();
  });
  get("reset").addEventListener("click", () => {
    savePrevious();
    state = startingState("normal");
    render();
  });
  get("undo").addEventListener("click", () => {
    if (!previous) return;
    state = previous;
    previous = null;
    render();
    caseSelect.focus();
  });

  demo.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    if (button.dataset.floor) {
      const floor = Number(button.dataset.floor);
      selectFloor(floor);
      render();
      demo.querySelector('[data-floor="' + floor + '"]').focus();
    } else if (button.dataset.towerMove) {
      state.center = Math.min(MAX_FLOOR - 2, Math.max(3, state.center + Number(button.dataset.towerMove)));
      const visibleFloor = Math.min(state.center + 2, Math.max(state.center - 2, state.selected));
      if (visibleFloor !== state.selected) {
        selectFloor(visibleFloor);
        render();
      } else {
        renderFloors();
      }
      if (button.disabled) demo.querySelector('[data-floor="' + state.selected + '"]').focus();
    } else if (button.dataset.towerAction === "reenter") {
      reenter(button);
    } else if (button.dataset.towerAction) {
      battle(button.dataset.towerAction, button);
    } else if (button.dataset.towerOpen === "rank") {
      rankPopup(button);
    } else if (button.dataset.towerOpen === "effect") {
      effectPopup(Number(button.dataset.effectFloor), button);
    } else if (button.dataset.towerJump) {
      const floor = Number(button.dataset.towerJump);
      selectFloor(floor);
      render();
      returnTarget = demo.querySelector('[data-floor="' + floor + '"]');
      dialog.close();
    } else if (button === get("close")) {
      dialog.close();
    }
  });

  dialog.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    const buttons = [...dialog.querySelectorAll("button:not(:disabled)")];
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  dialog.addEventListener("close", () => {
    const fallback = demo.querySelector('[data-floor="' + state.selected + '"]') ||
      demo.querySelector('[data-tower-open="rank"]');
    const target = returnTarget || (trigger?.isConnected && !trigger.hidden && !trigger.disabled ? trigger : fallback);
    target.focus();
    trigger = null;
    returnTarget = null;
  });

  render();
  demo.hidden = false;
})();
