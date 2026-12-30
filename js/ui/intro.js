const A = ArchLib();
let mode = "first",
  plan = null,
  site = null;
function askName(m) {
  mode = m;
  $("ageChoice").hidden = m === "rename";
  keys = {};
  menu.close();
  $("monarch").value = m === "rename" ? king.name : "";
  $("resume").hidden = m !== "first" || !hasSave();
  $("back").hidden = m === "first";
  $("proceed").textContent = m === "rename" ? "변경하기" : "즉위하기";
  $("introError").textContent = "";
  $("intro").showModal();
  if (W > 690) $("monarch").focus();
}
function hasSave() {
  try {
    return !!readSlot();
  } catch {
    return false;
  }
}
$("intro").oncancel = (e) => {
  if (mode === "first") e.preventDefault();
};
$("monarch").oninput = () => ($("introError").textContent = "");
$("monarch").onkeydown = (e) => {
  e.stopPropagation();
  if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    $("proceed").click();
  }
};
$("proceed").onclick = (e) => {
  e.preventDefault();
  let name = $("monarch").value.trim();
  if (!name) {
    $("introError").textContent = "왕의 이름을 입력하세요.";
    $("monarch").focus();
    return;
  }
  if (mode === "new") start(Number(seedInput.value) || 1);
  if (mode !== "rename")
    setRoyalAge(Math.round(clamp(+$("crownAge").value || 32, 18, 95)));
  king.name = name;
  if (mode !== "rename") writeLog(name + " 즉위", [king.id]);
  $("monarch").blur();
  $("intro").close();
  home();
  notify(name + " · " + (mode === "rename" ? "이름 변경 완료" : "통치 시작"));
};
