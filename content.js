console.log("[VSB Saver] Loaded on:", location.href);

const MAX_HISTORY = 50;
const VSB_URL_START = "https://schedulebuilder.yorku.ca/vsb/";

function cleanList(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(function (item) {
    return item !== null && typeof item === "object" && typeof item.url === "string";
  });
}

function saveSchedule(name) {
  chrome.storage.local.get({ saved: [] }, function (data) {
    const saved = cleanList(data.saved);
    const schedule = {
      id: Date.now().toString(),
      name: name,
      url: location.href,
      savedAt: Date.now()
    };
    saved.push(schedule);
    chrome.storage.local.set({ saved: saved }, function () {
      console.log("[VSB Saver] Saved:", schedule.name);
      renderList(saved);
    });
  });
}

function deleteSchedule(id) {
  chrome.storage.local.get({ saved: [] }, function (data) {
    const remaining = cleanList(data.saved).filter(function (schedule) {
      return schedule.id !== id;
    });
    chrome.storage.local.set({ saved: remaining }, function () {
      console.log("[VSB Saver] Deleted schedule:", id);
      renderList(remaining);
    });
  });
}

function renameSchedule(id, newName) {
  chrome.storage.local.get({ saved: [] }, function (data) {
    const saved = cleanList(data.saved);
    saved.forEach(function (schedule) {
      if (schedule.id === id) {
        schedule.name = newName;
      }
    });
    chrome.storage.local.set({ saved: saved }, function () {
      console.log("[VSB Saver] Renamed schedule:", id);
      renderList(saved);
    });
  });
}

function addToHistory(url) {
  if (url.indexOf("course_0_0=") === -1) {
    return;
  }

  chrome.storage.local.get({ history: [] }, function (data) {
    let history = cleanList(data.history);

    if (history.length > 0 && history[0].url === url) {
      return;
    }

    history = history.filter(function (entry) {
      return entry.url !== url;
    });

    const entry = {
      id: Date.now().toString(),
      url: url,
      savedAt: Date.now()
    };

    history.unshift(entry);

    if (history.length > MAX_HISTORY) {
      history = history.slice(0, MAX_HISTORY);
    }

    chrome.storage.local.set({ history: history }, function () {
      console.log("[VSB Saver] History entries:", history.length);
      renderHistory(history);
    });
  });
}

function clearHistory() {
  const confirmed = confirm("Clear all history? Saved schedules will not be affected.");
  if (!confirmed) {
    return;
  }

  chrome.storage.local.set({ history: [] }, function () {
    console.log("[VSB Saver] History cleared");
    renderHistory([]);
  });
}

function loadList() {
  chrome.storage.local.get({ saved: [] }, function (data) {
    renderList(cleanList(data.saved));
  });
}

function loadHistory() {
  chrome.storage.local.get({ history: [] }, function (data) {
    renderHistory(cleanList(data.history));
  });
}

function applyCollapsed(collapsed) {
  const panel = document.getElementById("vsbs-panel");
  const toggleButton = document.getElementById("vsbs-toggle");

  if (collapsed) {
    panel.classList.add("vsbs-collapsed");
    toggleButton.textContent = "+";
    toggleButton.title = "Expand";
  } else {
    panel.classList.remove("vsbs-collapsed");
    toggleButton.textContent = "−";
    toggleButton.title = "Collapse";
  }
}

function loadCollapsed() {
  chrome.storage.local.get({ collapsed: false }, function (data) {
    applyCollapsed(data.collapsed === true);
  });
}

function toggleCollapsed() {
  const panel = document.getElementById("vsbs-panel");
  const collapsed = !panel.classList.contains("vsbs-collapsed");
  applyCollapsed(collapsed);
  chrome.storage.local.set({ collapsed: collapsed });
}

function getScheduleLabel(url) {
  try {
    const params = new URL(url).searchParams;
    const courses = [];
    let i = 0;

    while (params.has("course_" + i + "_0")) {
      const parts = params.get("course_" + i + "_0").split("-");
      if (parts.length >= 3) {
        courses.push(parts[1] + " " + parts[2]);
      }
      i = i + 1;
    }

    if (courses.length === 0) {
      return "Schedule";
    }
    return courses.join(", ");
  } catch (error) {
    console.warn("[VSB Saver] Could not read label from URL:", url);
    return "Schedule";
  }
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function askForName(defaultName) {
  const name = prompt("Name this schedule:", defaultName);

  if (name === null) {
    return null;
  }

  const cleanName = name.trim();
  if (cleanName === "") {
    alert("Please enter a name for your schedule.");
    return null;
  }

  return cleanName;
}

function isVsbUrl(url) {
  return typeof url === "string" && url.indexOf(VSB_URL_START) === 0;
}

function openSchedule(url) {
  if (!isVsbUrl(url)) {
    console.warn("[VSB Saver] Blocked a non-VSB URL:", url);
    alert("This item doesn't link to VSB, so it wasn't opened.");
    return;
  }
  location.href = url;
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
    const name = schedule.name || "Untitled";

    const item = document.createElement("li");
    item.className = "vsbs-item vsbs-saved-item";
    item.title = "Load this schedule";

    const label = document.createElement("span");
    label.className = "vsbs-label";
    label.textContent = name;

    const renameButton = document.createElement("button");
    renameButton.className = "vsbs-rename";
    renameButton.textContent = "✎";
    renameButton.title = "Rename this schedule";
    renameButton.addEventListener("click", function (event) {
      event.stopPropagation();
      const newName = askForName(name);
      if (newName !== null) {
        renameSchedule(schedule.id, newName);
      }
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "vsbs-delete";
    deleteButton.textContent = "×";
    deleteButton.title = "Delete this schedule";
    deleteButton.addEventListener("click", function (event) {
      event.stopPropagation();
      const confirmed = confirm("Delete \"" + name + "\"?");
      if (confirmed) {
        deleteSchedule(schedule.id);
      }
    });

    item.appendChild(label);
    item.appendChild(renameButton);
    item.appendChild(deleteButton);
    item.addEventListener("click", function () {
      openSchedule(schedule.url);
    });
    list.appendChild(item);
  });
}

function renderHistory(entries) {
  const list = document.getElementById("vsbs-history");
  list.textContent = "";

  if (entries.length === 0) {
    const emptyMessage = document.createElement("li");
    emptyMessage.className = "vsbs-empty";
    emptyMessage.textContent = "No history yet";
    list.appendChild(emptyMessage);
    return;
  }

  entries.forEach(function (entry) {
    const item = document.createElement("li");
    item.className = "vsbs-item";
    item.title = "Load this schedule";

    const label = document.createElement("span");
    label.className = "vsbs-label";
    label.textContent = getScheduleLabel(entry.url);

    const time = document.createElement("span");
    time.className = "vsbs-time";
    time.textContent = formatTime(entry.savedAt);

    item.appendChild(label);
    item.appendChild(time);
    item.addEventListener("click", function () {
      openSchedule(entry.url);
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

  const header = document.createElement("div");
  header.className = "vsbs-header";

  const title = document.createElement("h3");
  title.className = "vsbs-title";
  title.textContent = "VSB Saver";

  const toggleButton = document.createElement("button");
  toggleButton.id = "vsbs-toggle";
  toggleButton.className = "vsbs-toggle";
  toggleButton.textContent = "−";
  toggleButton.title = "Collapse";
  toggleButton.addEventListener("click", toggleCollapsed);

  header.appendChild(title);
  header.appendChild(toggleButton);

  const body = document.createElement("div");
  body.className = "vsbs-body";

  const saveButton = document.createElement("button");
  saveButton.className = "vsbs-button";
  saveButton.textContent = "Save schedule";
  saveButton.addEventListener("click", function () {
    const name = askForName("My schedule");
    if (name !== null) {
      saveSchedule(name);
    }
  });

  const savedTitle = document.createElement("h4");
  savedTitle.className = "vsbs-section-title";
  savedTitle.textContent = "Saved";

  const list = document.createElement("ul");
  list.id = "vsbs-list";

  const historyHeader = document.createElement("div");
  historyHeader.className = "vsbs-section-header";

  const historyTitle = document.createElement("h4");
  historyTitle.className = "vsbs-section-title";
  historyTitle.textContent = "History";

  const clearButton = document.createElement("button");
  clearButton.className = "vsbs-clear";
  clearButton.textContent = "Clear";
  clearButton.title = "Clear all history";
  clearButton.addEventListener("click", clearHistory);

  historyHeader.appendChild(historyTitle);
  historyHeader.appendChild(clearButton);

  const historyList = document.createElement("ul");
  historyList.id = "vsbs-history";

  body.appendChild(saveButton);
  body.appendChild(savedTitle);
  body.appendChild(list);
  body.appendChild(historyHeader);
  body.appendChild(historyList);

  panel.appendChild(header);
  panel.appendChild(body);
  document.body.appendChild(panel);
}

createPanel();
loadCollapsed();
loadList();
loadHistory();
watchUrl();