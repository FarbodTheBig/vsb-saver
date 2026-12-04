console.log("[VSB Saver] Loaded on:", location.href);

const MAX_HISTORY = 50;
const VSB_URL_START = "https://schedulebuilder.yorku.ca/vsb/"; 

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

function deleteSchedule(id) {
  chrome.storage.local.get({ saved: [] }, function (data) {
    const remaining = data.saved.filter(function (schedule) {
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
    data.saved.forEach(function (schedule) {
      if (schedule.id === id) {
        schedule.name = newName;
      }
    });
    chrome.storage.local.set({ saved: data.saved }, function () {
      console.log("[VSB Saver] Renamed schedule:", id);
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

    data.history = data.history.filter(function (entry) {
      return entry.url !== url;
    });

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
      renderHistory(data.history);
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
    renderList(data.saved);
  });
}

function loadHistory() {
  chrome.storage.local.get({ history: [] }, function (data) {
    renderHistory(data.history);
  });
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
    const item = document.createElement("li");
    item.className = "vsbs-item vsbs-saved-item";
    item.title = "Load this schedule";

    const label = document.createElement("span");
    label.className = "vsbs-label";
    label.textContent = schedule.name;

    const renameButton = document.createElement("button");
    renameButton.className = "vsbs-rename";
    renameButton.textContent = "✎";
    renameButton.title = "Rename this schedule";
    renameButton.addEventListener("click", function (event) {
      event.stopPropagation();
      const newName = askForName(schedule.name);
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
      const confirmed = confirm("Delete \"" + schedule.name + "\"?");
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

  const title = document.createElement("h3");
  title.className = "vsbs-title";
  title.textContent = "VSB Saver";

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

  panel.appendChild(title);
  panel.appendChild(saveButton);
  panel.appendChild(savedTitle);
  panel.appendChild(list);
  panel.appendChild(historyHeader);
  panel.appendChild(historyList);
  document.body.appendChild(panel);
}

createPanel();
loadList();
loadHistory();
watchUrl();