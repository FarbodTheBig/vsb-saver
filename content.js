console.log("[VSB Saver] Loaded on:", location.href);

const MAX_HISTORY = 50; 

function saveSchedule(name) {
  chrome.storage.local.get({ saved: [] }, function (data) {
    const schedule = {
      id: Date.now().toString(),
      name: name,
      url: location.href,
      savedAt: Date.now()
    };
    data.saved.push(schedule);
    chrome.storage.local.set({ saved: data.saved }, function () {
      console.log("[VSB Saver] Saved:", schedule.name);
      renderList(data.saved);
    });
  });
}

function addToHistory(url) {
  if (url.indexOf("course_0_0=") === -1) {
    return;
  }

  chrome.storage.local.get({ history: [] }, function (data) {
    if (data.history.length > 0 && data.history[0].url === url) {
      return;
    }

    const entry = {
      id: Date.now().toString(),
      url: url,
      savedAt: Date.now()
    };

    data.history.unshift(entry); 

    if (data.history.length > MAX_HISTORY) {
      data.history = data.history.slice(0, MAX_HISTORY);
    }

    chrome.storage.local.set({ history: data.history }, function () {
      console.log("[VSB Saver] History entries:", data.history.length);
    });
  });
}

function loadList() {
  chrome.storage.local.get({ saved: [] }, function (data) {
    renderList(data.saved);
  });
}

function renderList(schedules) {
  const list = document.getElementById("vsbs-list");
  list.textContent = "";

  if (schedules.length === 0) {
    const emptyMessage = document.createElement("li");
    emptyMessage.className = "vsbs-empty";
    emptyMessage.textContent = "No saved schedules yet";
    list.appendChild(emptyMessage);
    return;
  }

  schedules.forEach(function (schedule) {
    const item = document.createElement("li");
    item.className = "vsbs-item";
    item.textContent = schedule.name;
    item.title = "Load this schedule";
    item.addEventListener("click", function () {
      location.href = schedule.url;
    });
    list.appendChild(item);
  });
}

function watchUrl() {
  let lastUrl = location.href;
  addToHistory(lastUrl); 

  setInterval(function () {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      console.log("[VSB Saver] URL changed:", lastUrl);
      addToHistory(lastUrl); 
    }
  }, 1000);
}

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
    const name = prompt("Name this schedule:", "My schedule");

    if (name === null) {
      return;
    }

    const cleanName = name.trim();
    if (cleanName === "") {
      alert("Please enter a name for your schedule.");
      return;
    }

    saveSchedule(cleanName);
  });

  const list = document.createElement("ul");
  list.id = "vsbs-list";

  panel.appendChild(title);
  panel.appendChild(saveButton);
  panel.appendChild(list);
  document.body.appendChild(panel);
}

createPanel();
loadList();
watchUrl();