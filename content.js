console.log("[VSB Saver] Loaded on:", location.href);

function createPanel() {
  if (document.getElementById("vsbs-panel")) {
    return;
  }

  const panel = document.createElement("div");
  panel.id = "vsbs-panel";

  const title = document.createElement("h3");
  title.className = "vsbs-title";
  title.textContent = "VSB Saver";

  const saveButton = document.createElement("button");
  saveButton.className = "vsbs-button";
  saveButton.textContent = "Save schedule";
  saveButton.addEventListener("click", function () {
    chrome.storage.local.set({ test: location.href }, function () {
      console.log("[VSB Saver] Stored the url");
    });
  });

  const list = document.createElement("ul");
  list.id = "vsbs-list";

  const emptyMessage = document.createElement("li");
  emptyMessage.className = "vsbs-empty";
  emptyMessage.textContent = "No saved schedules yet";
  list.appendChild(emptyMessage);

  panel.appendChild(title);
  panel.appendChild(saveButton);
  panel.appendChild(list);
  document.body.appendChild(panel);
}

createPanel();