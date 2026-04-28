const fallbackImages = {
  Academic: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=85",
  Career: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=1200&q=85",
  Club: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1200&q=85",
  Sports: "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1200&q=85",
  Social: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=85",
  Technology: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=85"
};

document.addEventListener("DOMContentLoaded", () => {
  setupNavigation();
  setActiveNavigation();

  const page = document.body.dataset.page;
  if (page === "home") renderFeaturedEvents();
  if (page === "events") renderEventsPage();
  if (page === "event-detail") renderEventDetail();
  if (page === "dashboard") renderDashboard();
  if (page === "add-event") setupAddEventForm();
});

function setupNavigation() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");
  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });
}

function setActiveNavigation() {
  const currentFile = getCurrentFile();
  document.querySelectorAll(".site-nav a").forEach((link) => {
    const href = link.getAttribute("href");
    if (href === currentFile || (currentFile === "" && href === "index.html")) {
      link.classList.add("active");
    }
  });
}

function getCurrentFile() {
  return window.location.pathname.split("/").pop() || "index.html";
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "The request could not be completed.");
  }

  if (response.status === 204) return null;
  return response.json();
}

async function getEvents() {
  const data = await fetchJson("/api/events");
  return data.events;
}

async function getEvent(eventId) {
  const data = await fetchJson(`/api/events/${encodeURIComponent(eventId)}`);
  return data.event;
}

function formatDate(dateValue) {
  const date = new Date(`${dateValue}T12:00:00`);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function formatTime(timeValue) {
  if (!timeValue) return "Time TBA";
  const [hours, minutes] = timeValue.split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes));
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit"
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getImage(event) {
  return event.image || fallbackImages[event.category] || fallbackImages.Social;
}

function createEventCard(event) {
  const card = document.createElement("article");
  card.className = "event-card";
  card.innerHTML = `
    <img class="event-image" src="${escapeHtml(getImage(event))}" alt="${escapeHtml(event.title)}">
    <div class="event-content">
      <div class="event-meta">
        <span class="pill teal">${escapeHtml(event.category)}</span>
        <span class="pill">${formatDate(event.date)}</span>
      </div>
      <h3>${escapeHtml(event.title)}</h3>
      <p>${escapeHtml(event.location)} · ${formatTime(event.time)}</p>
      <p>${escapeHtml(event.description)}</p>
      <a class="button primary" href="event.html?id=${encodeURIComponent(event.id)}">View Details</a>
    </div>
  `;
  return card;
}

function showLoadError(container, message = "Start the website server and refresh this page.") {
  if (!container) return;
  container.innerHTML = `<div class="empty-state">${escapeHtml(message)}</div>`;
}

async function renderFeaturedEvents() {
  const container = document.querySelector("#featured-events");
  if (!container) return;

  try {
    const events = await getEvents();
    container.innerHTML = "";
    events.slice(0, 3).forEach((event) => {
      container.appendChild(createEventCard(event));
    });
  } catch (error) {
    showLoadError(container);
  }
}

async function renderEventsPage() {
  const searchInput = document.querySelector("#event-search");
  const categoryFilter = document.querySelector("#category-filter");
  const eventsList = document.querySelector("#events-list");
  const resultLine = document.querySelector("#result-line");
  if (!searchInput || !categoryFilter || !eventsList || !resultLine) return;

  let events = [];
  try {
    events = await getEvents();
  } catch (error) {
    resultLine.textContent = "";
    showLoadError(eventsList);
    return;
  }

  const categories = [...new Set(events.map((event) => event.category))].sort();
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.appendChild(option);
  });

  const updateList = () => {
    const query = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;
    const filtered = events.filter((event) => {
      const matchesCategory = category === "all" || event.category === category;
      const searchableText = `${event.title} ${event.location} ${event.organizer} ${event.description}`.toLowerCase();
      return matchesCategory && searchableText.includes(query);
    });

    eventsList.innerHTML = "";
    resultLine.textContent = `${filtered.length} event${filtered.length === 1 ? "" : "s"} found`;

    if (filtered.length === 0) {
      eventsList.innerHTML = `<div class="empty-state">No events match your search. Try a different keyword or category.</div>`;
      return;
    }

    filtered.forEach((event) => eventsList.appendChild(createEventCard(event)));
  };

  searchInput.addEventListener("input", updateList);
  categoryFilter.addEventListener("change", updateList);
  updateList();
}

async function renderEventDetail() {
  const container = document.querySelector("#event-detail");
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const eventId = params.get("id");

  try {
    const events = await getEvents();
    const event = eventId ? await getEvent(eventId) : events[0];
    const registrations = await fetchJson("/api/registrations");
    const isRegistered = registrations.events.some((item) => item.id === event.id);

    container.innerHTML = `
      <div class="detail-layout">
        <img class="detail-image" src="${escapeHtml(getImage(event))}" alt="${escapeHtml(event.title)}">
        <article class="detail-panel">
          <div class="event-meta">
            <span class="pill teal">${escapeHtml(event.category)}</span>
            <span class="pill blue">${escapeHtml(event.seats)} seats left</span>
          </div>
          <h1>${escapeHtml(event.title)}</h1>
          <p>${escapeHtml(event.description)}</p>
          <ul class="detail-list">
            <li><span>Date</span><strong>${formatDate(event.date)}</strong></li>
            <li><span>Time</span><strong>${formatTime(event.time)}</strong></li>
            <li><span>Location</span><strong>${escapeHtml(event.location)}</strong></li>
            <li><span>Organizer</span><strong>${escapeHtml(event.organizer)}</strong></li>
            <li><span>Capacity</span><strong>${escapeHtml(event.capacity)} students</strong></li>
          </ul>
          <button class="button primary" type="button" id="register-button">${isRegistered ? "Remove Registration" : "Register Interest"}</button>
          <a class="button secondary light" href="events.html">Back to Events</a>
        </article>
      </div>
    `;

    document.querySelector("#register-button").addEventListener("click", async () => {
      await fetchJson("/api/registrations", {
        method: "POST",
        body: JSON.stringify({ eventId: event.id })
      });
      renderEventDetail();
    });
  } catch (error) {
    showLoadError(container, error.message);
  }
}

async function renderDashboard() {
  const nameInput = document.querySelector("#student-name");
  const profileForm = document.querySelector("#profile-form");
  const profileNote = document.querySelector("#profile-note");
  const list = document.querySelector("#registered-events");
  const clearButton = document.querySelector("#clear-registrations");
  if (!nameInput || !profileForm || !profileNote || !list || !clearButton) return;

  try {
    const profile = await fetchJson("/api/profile");
    nameInput.value = profile.name || "";
    profileNote.textContent = profile.name
      ? `Welcome back, ${profile.name}. Your dashboard is ready.`
      : "Add your name to personalize the dashboard.";
  } catch (error) {
    profileNote.textContent = "Start the website server to save profile details.";
  }

  profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    try {
      await fetchJson("/api/profile", {
        method: "POST",
        body: JSON.stringify({ name })
      });
      profileNote.textContent = name ? `Saved. Welcome, ${name}.` : "Name removed.";
    } catch (error) {
      profileNote.textContent = error.message;
    }
  });

  clearButton.addEventListener("click", async () => {
    try {
      await fetchJson("/api/registrations", { method: "DELETE" });
      renderRegisteredEvents();
    } catch (error) {
      showLoadError(list, error.message);
    }
  });

  renderRegisteredEvents();
}

async function renderRegisteredEvents() {
  const list = document.querySelector("#registered-events");
  if (!list) return;

  try {
    const registrations = await fetchJson("/api/registrations");
    list.innerHTML = "";

    if (registrations.events.length === 0) {
      list.innerHTML = `<div class="empty-state">You have not registered for any events yet. Visit the Events page and choose an activity.</div>`;
      return;
    }

    registrations.events.forEach((event) => list.appendChild(createEventCard(event)));
  } catch (error) {
    showLoadError(list);
  }
}

function setupAddEventForm() {
  const form = document.querySelector("#add-event-form");
  const message = document.querySelector("#form-message");
  if (!form || !message) return;

  const dateInput = form.elements.date;
  dateInput.min = new Date().toISOString().split("T")[0];

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    message.classList.remove("error");

    const formData = new FormData(form);
    const newEvent = {
      title: formData.get("title").trim(),
      category: formData.get("category"),
      date: formData.get("date"),
      time: formData.get("time"),
      location: formData.get("location").trim(),
      organizer: formData.get("organizer").trim(),
      capacity: Number(formData.get("capacity")),
      image: formData.get("image").trim() || fallbackImages[formData.get("category")] || fallbackImages.Social,
      description: formData.get("description").trim()
    };

    try {
      await fetchJson("/api/events", {
        method: "POST",
        body: JSON.stringify(newEvent)
      });

      form.reset();
      dateInput.min = new Date().toISOString().split("T")[0];
      message.textContent = "Event saved. It is now visible on the Events page.";
    } catch (error) {
      message.textContent = error.message;
      message.classList.add("error");
    }
  });
}
