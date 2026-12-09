import { api } from "../../shared/api.js";
import { siteUrl } from "../../shared/paths.js";

const feedback = document.querySelector("[data-admin-feedback]");
const programRows = document.querySelector("[data-program-rows]");
const scheduleRows = document.querySelector("[data-schedule-rows]");
const userRows = document.querySelector("[data-user-rows]");
const programForm = document.querySelector("[data-program-form]");
const scheduleForm = document.querySelector("[data-schedule-form]");
const programSelect = scheduleForm.elements.programId;

let programs = [];
let schedules = [];
let currentUser = null;

function report(message, kind = "error") {
  feedback.textContent = message;
  feedback.dataset.kind = kind;
}

function makeCell(value) {
  const cell = document.createElement("td");
  cell.textContent = value;
  return cell;
}

function makeAction(label, action, id, destructive = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.dataset[action] = id;
  if (destructive) button.dataset.delete = "";
  return button;
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function toLocalInput(value) {
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function fillProgramTable() {
  programRows.replaceChildren();
  if (!programs.length) {
    const row = document.createElement("tr");
    const cell = makeCell("No programs have been added.");
    cell.colSpan = 4;
    cell.className = "admin-empty";
    row.append(cell);
    programRows.append(row);
    return;
  }

  programs.forEach((program) => {
    const row = document.createElement("tr");
    row.append(
      makeCell(program.title),
      makeCell(program.type === "movie" ? "Movie" : "Show"),
      makeCell(program.genres.join(", "))
    );
    const actions = document.createElement("div");
    actions.className = "admin-actions";
    actions.append(
      makeAction("Edit", "editProgram", program.id),
      makeAction("Delete", "deleteProgram", program.id, true)
    );
    const actionCell = document.createElement("td");
    actionCell.append(actions);
    row.append(actionCell);
    programRows.append(row);
  });
}

function fillProgramSelect() {
  const selected = programSelect.value;
  programSelect.replaceChildren();
  programs.forEach((program) => {
    const option = document.createElement("option");
    option.value = program.id;
    option.textContent = `${program.title} (${program.type})`;
    programSelect.append(option);
  });
  if (programs.some((program) => program.id === selected)) programSelect.value = selected;
}

async function loadSchedules() {
  const result = await api("admin/schedules");
  schedules = result.schedules;
  scheduleRows.replaceChildren();
  if (!schedules.length) {
    const row = document.createElement("tr");
    const cell = makeCell("No verified airing times have been entered.");
    cell.colSpan = 4;
    cell.className = "admin-empty";
    row.append(cell);
    scheduleRows.append(row);
    return;
  }

  schedules.forEach((schedule) => {
    const row = document.createElement("tr");
    row.append(
      makeCell(schedule.title),
      makeCell(formatDate(schedule.startsAt)),
      makeCell(formatDate(schedule.endsAt))
    );
    const actions = document.createElement("div");
    actions.className = "admin-actions";
    actions.append(
      makeAction("Edit", "editSchedule", schedule.id),
      makeAction("Delete", "deleteSchedule", schedule.id, true)
    );
    const actionCell = document.createElement("td");
    actionCell.append(actions);
    row.append(actionCell);
    scheduleRows.append(row);
  });
}

async function loadUsers() {
  const { users } = await api("admin/users");
  userRows.replaceChildren();
  if (!users.length) {
    const row = document.createElement("tr");
    const cell = makeCell("No user accounts have been created.");
    cell.colSpan = 4;
    cell.className = "admin-empty";
    row.append(cell);
    userRows.append(row);
    return;
  }

  users.forEach((user) => {
    const row = document.createElement("tr");
    const account = document.createElement("td");
    account.textContent = user.displayName;
    const email = document.createElement("small");
    email.textContent = user.email;
    account.append(email);

    const roleCell = document.createElement("td");
    const role = document.createElement("select");
    role.setAttribute("aria-label", `Role for ${user.email}`);
    ["user", "admin"].forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value === "admin" ? "Administrator" : "Regular user";
      role.append(option);
    });
    role.value = user.role;
    roleCell.append(role);

    const statusCell = document.createElement("td");
    const active = document.createElement("input");
    active.type = "checkbox";
    active.checked = user.isActive;
    active.setAttribute("aria-label", `Active account for ${user.email}`);
    const statusLabel = document.createElement("span");
    statusLabel.textContent = user.isActive ? " Active" : " Disabled";
    active.addEventListener("change", () => {
      statusLabel.textContent = active.checked ? " Active" : " Disabled";
    });
    statusCell.append(active, statusLabel);

    const actions = document.createElement("div");
    actions.className = "admin-actions";
    actions.append(
      makeAction("Save", "saveUser", user.id),
      makeAction("Delete", "deleteUser", user.id, true)
    );
    const actionCell = document.createElement("td");
    actionCell.append(actions);
    row.append(account, roleCell, statusCell, actionCell);

    if (user.id === currentUser.id) {
      role.disabled = true;
      active.disabled = true;
      actions.querySelectorAll("button").forEach((button) => {
        button.disabled = true;
      });
      row.title = "Your own administrator role and account cannot be changed here.";
    }

    row.dataset.userId = user.id;
    row.dataset.role = user.role;
    row.dataset.active = String(user.isActive);
    userRows.append(row);
  });
}

async function loadDashboard() {
  const { user } = await api("auth/me");
  if (!user) {
    window.location.assign(`${siteUrl("frontend/auth/login.html")}?next=${encodeURIComponent(window.location.pathname)}`);
    return;
  }
  if (user.role !== "admin") {
    document.querySelectorAll(".admin-section").forEach((section) => {
      section.hidden = true;
    });
    report("Administrator access is required to manage this guide.");
    return;
  }
  currentUser = user;
  if (user.demo) report("Demo control room: look around freely — edits, deletes, and role changes aren't saved.", "success");

  const [programResult] = await Promise.all([api("admin/programs"), loadUsers()]);
  programs = programResult.programs;
  fillProgramTable();
  fillProgramSelect();
  await loadSchedules();
}

function resetProgramForm() {
  programForm.reset();
  programForm.elements.id.value = "";
  programForm.hidden = true;
}

function resetScheduleForm() {
  scheduleForm.reset();
  scheduleForm.elements.id.value = "";
  scheduleForm.hidden = true;
}

document.querySelector("[data-new-program]").addEventListener("click", () => {
  resetProgramForm();
  programForm.hidden = false;
  programForm.elements.title.focus();
});

document.querySelector("[data-cancel-program]").addEventListener("click", resetProgramForm);
programForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = programForm.elements;
  const id = values.id.value;
  const payload = {
    type: values.type.value,
    title: values.title.value,
    description: values.description.value,
    genres: values.genres.value.split(",").map((genre) => genre.trim()).filter(Boolean),
    imageUrl: values.imageUrl.value
  };

  try {
    await api(id ? `admin/programs/${encodeURIComponent(id)}` : "admin/programs", {
      method: id ? "PATCH" : "POST",
      body: payload
    });
    report("Program saved.", "success");
    resetProgramForm();
    await loadDashboard();
  } catch (error) {
    report(error.message);
  }
});

document.querySelector("[data-new-schedule]").addEventListener("click", () => {
  if (!programs.length) {
    report("Add a program before creating an airing.");
    return;
  }
  resetScheduleForm();
  scheduleForm.hidden = false;
  scheduleForm.elements.startsAt.focus();
});

document.querySelector("[data-cancel-schedule]").addEventListener("click", resetScheduleForm);
scheduleForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = scheduleForm.elements;
  const id = values.id.value;

  try {
    const payload = {
      programId: values.programId.value,
      startsAt: new Date(values.startsAt.value).toISOString(),
      endsAt: new Date(values.endsAt.value).toISOString()
    };
    await api(id ? `admin/schedules/${encodeURIComponent(id)}` : "admin/schedules", {
      method: id ? "PATCH" : "POST",
      body: payload
    });
    report("Airing saved.", "success");
    resetScheduleForm();
    await loadSchedules();
  } catch (error) {
    report(error.message);
  }
});

programRows.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const programId = button.dataset.editProgram || button.dataset.deleteProgram;
  const program = programs.find((item) => item.id === programId);
  if (!program) return;

  if (button.dataset.editProgram) {
    programForm.hidden = false;
    programForm.elements.id.value = program.id;
    programForm.elements.type.value = program.type;
    programForm.elements.title.value = program.title;
    programForm.elements.description.value = program.description;
    programForm.elements.genres.value = program.genres.join(", ");
    programForm.elements.imageUrl.value = program.imageUrl;
    programForm.elements.title.focus();
    return;
  }

  if (!window.confirm(`Delete "${program.title}" and its schedules and favorites?`)) return;
  try {
    await api(`admin/programs/${encodeURIComponent(program.id)}`, { method: "DELETE" });
    report("Program deleted.", "success");
    await loadDashboard();
  } catch (error) {
    report(error.message);
  }
});

scheduleRows.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const scheduleId = button.dataset.editSchedule || button.dataset.deleteSchedule;
  if (!scheduleId) return;

  if (button.dataset.deleteSchedule) {
    if (!window.confirm("Delete this airing?")) return;
    try {
      await api(`admin/schedules/${encodeURIComponent(scheduleId)}`, { method: "DELETE" });
      report("Airing deleted.", "success");
      await loadSchedules();
    } catch (error) {
      report(error.message);
    }
    return;
  }

  const schedule = schedules.find((item) => item.id === scheduleId);
  if (!schedule) {
    report("That airing is no longer available.");
    return;
  }
  scheduleForm.hidden = false;
  scheduleForm.elements.id.value = schedule.id;
  scheduleForm.elements.programId.value = schedule.programId;
  scheduleForm.elements.startsAt.value = toLocalInput(schedule.startsAt);
  scheduleForm.elements.endsAt.value = toLocalInput(schedule.endsAt);
  scheduleForm.elements.startsAt.focus();
});

userRows.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const row = button.closest("tr");
  const userId = button.dataset.saveUser || button.dataset.deleteUser;
  if (!userId || userId === currentUser.id) return;

  if (button.dataset.deleteUser) {
    if (!window.confirm("Permanently delete this account and its favorites?")) return;
    try {
      await api(`admin/users/${encodeURIComponent(userId)}`, { method: "DELETE" });
      report("Account deleted.", "success");
      await loadUsers();
    } catch (error) {
      report(error.message);
    }
    return;
  }

  const role = row.querySelector("select").value;
  const isActive = row.querySelector('input[type="checkbox"]').checked;
  try {
    await api(`admin/users/${encodeURIComponent(userId)}`, {
      method: "PATCH",
      body: { role, isActive }
    });
    report("Account access updated.", "success");
    await loadUsers();
  } catch (error) {
    report(error.message);
  }
});

loadDashboard().catch((error) => {
  report(error.message);
});
