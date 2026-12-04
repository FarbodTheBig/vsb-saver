console.log("[VSB Saver] Loaded on:", location.href);

const panel = document.createElement("div");
panel.id = "vsbs-panel";

const title = document.createElement("h3");
title.className = "vsbs-title";
title.textContent = "VSB Saver";

const saveButton = document.createElement("button");
saveButton.className = "vsbs-button";
saveButton.textContent = "Save schedule";
saveButton.addEventListener("click", function () {
  console.log("[VSB Saver] Save clicked:", location.href);
});

panel.appendChild(title);
panel.appendChild(saveButton);
document.body.appendChild(panel);