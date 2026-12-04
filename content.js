console.log("[VSB Saver] Loaded on:", location.href);

const panel = document.createElement("div");
panel.textContent = "VSB Saver";
panel.style.position = "fixed";
panel.style.bottom = "20px";
panel.style.right = "20px";
panel.style.background = "white";
panel.style.padding = "12px";
panel.style.border = "1px solid #ccc";
panel.style.zIndex = "9999";
document.body.appendChild(panel);

const saveButton = document.createElement("button");
saveButton.textContent = "Save Schedule";
saveButton.addEventListener("click", function() {
    console.log("[VSB Saver] Save clicked:]", location.href);
});
panel.appendChild(saveButton);
