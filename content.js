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
