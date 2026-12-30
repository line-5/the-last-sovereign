titleScene();
for (let o in ores) {
  let b = document.createElement("button");
  b.innerHTML = '<span style="color:' + ores[o] + '">◆</span> ' + o;
  b.onclick = () => locate(o);
  $("legend").append(b);
}
hook();
slot();
start(5142);
$("note").hidden = true;
askName("first");
requestAnimationFrame(draw);
