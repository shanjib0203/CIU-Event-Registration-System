
const API = "/api";

let currentUser = null;
let eventsCache = [];
let authMode = "login";
let editingEventId = null;

const $ = (id) => document.getElementById(id);

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");

  setTimeout(() => el.classList.remove("show"), 2800);
}

function safeText(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function formatDate(date) {
  return new Date(date).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function updateNavigation() {
  $("loginOpenBtn").classList.toggle("hidden", !!currentUser);
  $("logoutBtn").classList.toggle("hidden", !currentUser);

  $("myBookingsBtn").classList.toggle(
    "hidden",
    !currentUser || currentUser.role !== "user"
  );

  $("adminPanelBtn").classList.toggle(
    "hidden",
    !currentUser || currentUser.role !== "admin"
  );
}

async function loadEvents() {
  try {
    const data = await api("/events");
    eventsCache = data.events;

    $("eventGrid").innerHTML = eventsCache.length
      ? eventsCache.map(event => `
        <article class="event-card">
          <div class="event-top">
            <span class="event-date">${safeText(formatDate(event.date))}</span>
            <span class="seats">${event.seatsAvailable} / ${event.seatLimit} seats left</span>
          </div>

          <h3>${safeText(event.title)}</h3>
          <p>${safeText(event.description || "Join us for this upcoming event.")}</p>
          <div class="event-meta">⌖ &nbsp;${safeText(event.venue)}</div>

          <button
            class="btn btn-primary"
            data-register="${safeText(event._id)}"
            ${event.seatsAvailable < 1 ? "disabled" : ""}
          >
            Register for event ↗
          </button>
        </article>
      `).join("")
      : '<p class="muted">No events have been added yet.</p>';

    document.querySelectorAll("[data-register]").forEach(button => {
      button.addEventListener("click", () => {
        registerForEvent(button.dataset.register);
      });
    });

    if (currentUser?.role === "admin") {
      renderAdminEvents();
    }
  } catch (error) {
    $("eventGrid").innerHTML =
      `<p class="message">${safeText(error.message)}</p>`;
  }
}

async function registerForEvent(eventId) {
  if (!currentUser) {
    openAuth("login");
    $("authMessage").textContent = "Please log in before registering.";
    return;
  }

  try {
    const data = await api(`/registrations/${eventId}`, {
      method: "POST",
      body: JSON.stringify({})
    });

    toast(data.message);
    await loadEvents();
  } catch (error) {
    toast(error.message);
  }
}

function openAuth(mode) {
  authMode = mode;
  $("authSection").classList.remove("hidden");

  $("authTitle").textContent =
    mode === "login" ? "Sign in" : "Create account";

  $("authSubtitle").textContent =
    mode === "login"
      ? "Access your event registrations."
      : "Join EventHub and reserve your seat.";

  $("authSubmit").textContent =
    mode === "login" ? "Login" : "Create account";

  $("nameLabel").classList.toggle("hidden", mode === "login");
  $("authName").required = mode === "register";

  $("authPassword").autocomplete =
    mode === "login" ? "current-password" : "new-password";

  $("switchText").textContent =
    mode === "login" ? "New here?" : "Already have an account?";

  $("switchAuthBtn").textContent =
    mode === "login" ? "Create an account" : "Sign in";

  $("authMessage").textContent = "";
}

async function loadSession() {
  try {
    const data = await api("/auth/me");
    currentUser = data.user;
  } catch (_) {
    currentUser = null;
  }

  updateNavigation();

  if (currentUser?.role === "admin") {
    $("adminSection").classList.remove("hidden");
  }
}

async function loadBookings() {
  try {
    const data = await api("/registrations/my");

    $("bookingList").innerHTML = data.registrations.length
      ? data.registrations.map(reg => `
        <div class="booking-item">
          <div>
            <strong>${safeText(reg.event?.title || "Event unavailable")}</strong>
            <div class="muted">
              ${safeText(reg.event ? formatDate(reg.event.date) : "")}
              · ${safeText(reg.event?.venue || "")}
            </div>
          </div>
          <span class="event-date">Registered</span>
        </div>
      `).join("")
      : '<p class="muted">You have no registrations yet.</p>';
  } catch (error) {
    toast(error.message);
  }
}

function toDateTimeLocal(value) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

// Start editing an event
function startEditingEvent(eventId) {
  const event = eventsCache.find(item => item._id === eventId);

  if (!event) return;

  editingEventId = eventId;

  $("eventFormTitle").textContent = "Edit event";
  $("eventSubmitBtn").textContent = "Save changes";
  $("cancelEditBtn").classList.remove("hidden");

  $("eventTitle").value = event.title || "";
  $("eventDescription").value = event.description || "";
  $("eventDate").value = toDateTimeLocal(event.date);
  $("eventVenue").value = event.venue || "";
  $("eventSeats").value = event.seatLimit;

  $("eventFormMessage").textContent = "";

  $("eventForm").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

// Reset the form
function resetEventForm() {
  editingEventId = null;

  $("eventForm").reset();
  $("eventFormTitle").textContent = "Create an event";
  $("eventSubmitBtn").textContent = "Add event";
  $("cancelEditBtn").classList.add("hidden");
  $("eventFormMessage").textContent = "";
}

// Display admin events
function renderAdminEvents() {
  $("adminEventList").innerHTML = eventsCache.length
    ? eventsCache.map(event => `
      <div class="admin-row">
        <span>
          <strong>${safeText(event.title)}</strong>
          <br>
          <small class="muted">
            ${event.seatsAvailable}/${event.seatLimit} seats available
          </small>
        </span>

        <span class="admin-actions">
          <button
            class="edit-btn"
            data-edit="${safeText(event._id)}"
            type="button"
          >Edit</button>

          <button
            class="delete-btn"
            data-delete="${safeText(event._id)}"
            type="button"
          >Delete</button>
        </span>
      </div>
    `).join("")
    : '<p class="muted">No events yet.</p>';

  document.querySelectorAll("[data-edit]").forEach(button => {
    button.addEventListener("click", () => {
      startEditingEvent(button.dataset.edit);
    });
  });

  document.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!confirm("Delete this event? Events with registrations cannot be deleted.")) {
        return;
      }

      try {
        const result = await api(
          `/events/${button.dataset.delete}`,
          { method: "DELETE" }
        );

        if (editingEventId === button.dataset.delete) {
          resetEventForm();
        }

        toast(result.message);
        await loadEvents();
      } catch (error) {
        toast(error.message);
      }
    });
  });
}

// Login button
$("loginOpenBtn").addEventListener("click", () => openAuth("login"));

$("authCloseBtn").addEventListener("click", () => {
  $("authSection").classList.add("hidden");
});

$("switchAuthBtn").addEventListener("click", () => {
  openAuth(authMode === "login" ? "register" : "login");
});

// Login and registration
$("authForm").addEventListener("submit", async event => {
  event.preventDefault();

  const body = {
    email: $("authEmail").value.trim(),
    password: $("authPassword").value
  };

  if (authMode === "register") {
    body.name = $("authName").value.trim();
  }

  try {
    const result = await api(`/auth/${authMode}`, {
      method: "POST",
      body: JSON.stringify(body)
    });

    $("authForm").reset();

    if (authMode === "register") {
      openAuth("login");
      $("authMessage").textContent = "Account created. Please sign in.";
      return;
    }

    currentUser = result.user;
    $("authSection").classList.add("hidden");

    updateNavigation();

    if (currentUser.role === "admin") {
      $("adminSection").classList.remove("hidden");
    }

    await loadEvents();
    toast("Welcome, " + currentUser.name);
  } catch (error) {
    $("authMessage").style.color = "#b74c40";
    $("authMessage").textContent = error.message;
  }
});

// Logout
$("logoutBtn").addEventListener("click", async () => {
  try {
    await api("/auth/logout", {
      method: "POST",
      body: JSON.stringify({})
    });
  } catch (_) {}

  currentUser = null;

  $("adminSection").classList.add("hidden");
  $("bookingsSection").classList.add("hidden");

  updateNavigation();
  toast("Logged out.");
});

// My registrations
$("myBookingsBtn").addEventListener("click", async () => {
  $("bookingsSection").classList.remove("hidden");

  $("bookingsSection").scrollIntoView({
    behavior: "smooth"
  });

  await loadBookings();
});

// Admin dashboard
$("adminPanelBtn").addEventListener("click", () => {
  $("adminSection").classList.remove("hidden");

  $("adminSection").scrollIntoView({
    behavior: "smooth"
  });
});

// Create or update event
$("eventForm").addEventListener("submit", async event => {
  event.preventDefault();

  const body = {
    title: $("eventTitle").value.trim(),
    description: $("eventDescription").value.trim(),
    date: $("eventDate").value,
    venue: $("eventVenue").value.trim(),
    seatLimit: Number($("eventSeats").value)
  };

  try {
    const isEditing = Boolean(editingEventId);

    const path = isEditing
      ? `/events/${editingEventId}`
      : "/events";

    const method = isEditing ? "PUT" : "POST";

    const result = await api(path, {
      method,
      body: JSON.stringify(body)
    });

    $("eventFormMessage").style.color = "green";
    $("eventFormMessage").textContent = result.message;

    resetEventForm();
    await loadEvents();

    toast(result.message);
  } catch (error) {
    $("eventFormMessage").style.color = "#b74c40";
    $("eventFormMessage").textContent = error.message;
  }
});

// Cancel editing
$("cancelEditBtn").addEventListener("click", resetEventForm);

// Start application
(async function init() {
  await loadSession();
  await loadEvents();
})();
