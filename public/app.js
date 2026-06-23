const apiBase = "/api/lessons";

const apiStatus = document.querySelector("#apiStatus");
const lessonForm = document.querySelector("#lessonForm");
const lessonId = document.querySelector("#lessonId");
const titleInput = document.querySelector("#titleInput");
const categoryInput = document.querySelector("#categoryInput");
const statusInput = document.querySelector("#statusInput");
const descriptionInput = document.querySelector("#descriptionInput");
const formTitle = document.querySelector("#formTitle");
const submitButton = document.querySelector("#submitButton");
const cancelEditButton = document.querySelector("#cancelEditButton");
const formMessage = document.querySelector("#formMessage");
const lessonList = document.querySelector("#lessonList");
const lessonCount = document.querySelector("#lessonCount");
const searchInput = document.querySelector("#searchInput");
const categoryFilter = document.querySelector("#categoryFilter");
const clearFiltersButton = document.querySelector("#clearFiltersButton");
const lessonTemplate = document.querySelector("#lessonTemplate");

let lessons = [];

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }

  return data;
}

function setApiStatus(ok) {
  apiStatus.textContent = ok ? "API Online" : "API Offline";
  apiStatus.classList.toggle("online", ok);
  apiStatus.classList.toggle("offline", !ok);
}

function setMessage(text, isError = false) {
  formMessage.textContent = text;
  formMessage.classList.toggle("error", isError);
}

function getFilters() {
  return {
    search: searchInput.value.trim(),
    category: categoryFilter.value,
  };
}

async function loadLessons() {
  const filters = getFilters();
  const params = new URLSearchParams();

  if (filters.search) {
    params.set("search", filters.search);
  }

  if (filters.category) {
    params.set("category", filters.category);
  }

  lessons = await requestJson(`${apiBase}?${params.toString()}`);
  renderLessons();
  renderCategoryFilter();
}

function renderCategoryFilter() {
  const currentValue = categoryFilter.value;
  const categories = [...new Set(lessons.map((lesson) => lesson.category))].sort((a, b) =>
    a.localeCompare(b, "th"),
  );

  categoryFilter.innerHTML = '<option value="">ทั้งหมด</option>';

  for (const category of categories) {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.append(option);
  }

  categoryFilter.value = categories.includes(currentValue) ? currentValue : "";
}

function renderLessons() {
  lessonList.innerHTML = "";
  lessonCount.textContent = `${lessons.length} รายการ`;

  if (!lessons.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "ยังไม่มีบทเรียน หรือไม่พบผลลัพธ์จากตัวกรอง";
    lessonList.append(empty);
    return;
  }

  for (const lesson of lessons) {
    const item = lessonTemplate.content.firstElementChild.cloneNode(true);
    const title = item.querySelector("h3");
    const status = item.querySelector(".lesson-status");
    const meta = item.querySelector(".lesson-meta");
    const description = item.querySelector(".lesson-description");
    const editButton = item.querySelector(".edit-button");
    const deleteButton = item.querySelector(".delete-button");

    title.textContent = lesson.title;
    status.textContent = lesson.status;
    status.classList.toggle("archived", lesson.status === "archived");
    meta.textContent = `${lesson.category} • อัปเดต ${formatDate(lesson.updated_at)}`;
    description.textContent = lesson.description;

    editButton.addEventListener("click", () => startEdit(lesson));
    deleteButton.addEventListener("click", () => deleteLesson(lesson));

    lessonList.append(item);
  }
}

function formatDate(value) {
  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(`${value}Z`));
}

function getFormData() {
  return {
    title: titleInput.value,
    category: categoryInput.value,
    status: statusInput.value,
    description: descriptionInput.value,
  };
}

function resetForm() {
  lessonForm.reset();
  lessonId.value = "";
  formTitle.textContent = "เพิ่มบทเรียน";
  submitButton.textContent = "บันทึกบทเรียน";
  cancelEditButton.hidden = true;
  setMessage("");
}

function startEdit(lesson) {
  lessonId.value = lesson.id;
  titleInput.value = lesson.title;
  categoryInput.value = lesson.category;
  statusInput.value = lesson.status;
  descriptionInput.value = lesson.description;
  formTitle.textContent = "แก้ไขบทเรียน";
  submitButton.textContent = "อัปเดตบทเรียน";
  cancelEditButton.hidden = false;
  setMessage("กำลังแก้ไขรายการที่เลือก");
  titleInput.focus();
}

async function saveLesson(event) {
  event.preventDefault();

  const id = lessonId.value;
  const isEditing = Boolean(id);
  const url = isEditing ? `${apiBase}/${id}` : apiBase;
  const method = isEditing ? "PUT" : "POST";

  try {
    submitButton.disabled = true;
    await requestJson(url, {
      method,
      body: JSON.stringify(getFormData()),
    });
    resetForm();
    await loadLessons();
    setMessage(isEditing ? "อัปเดตบทเรียนแล้ว" : "เพิ่มบทเรียนแล้ว");
  } catch (error) {
    setMessage(error.message, true);
  } finally {
    submitButton.disabled = false;
  }
}

async function deleteLesson(lesson) {
  const confirmed = window.confirm(`ต้องการลบ "${lesson.title}" ใช่ไหม?`);

  if (!confirmed) {
    return;
  }

  try {
    await requestJson(`${apiBase}/${lesson.id}`, {
      method: "DELETE",
    });
    await loadLessons();
    setMessage("ลบบทเรียนแล้ว");
  } catch (error) {
    setMessage(error.message, true);
  }
}

async function checkApi() {
  try {
    await requestJson("/api/health");
    setApiStatus(true);
  } catch {
    setApiStatus(false);
  }
}

function debounce(callback, delay = 250) {
  let timerId;

  return (...args) => {
    window.clearTimeout(timerId);
    timerId = window.setTimeout(() => callback(...args), delay);
  };
}

lessonForm.addEventListener("submit", saveLesson);
cancelEditButton.addEventListener("click", resetForm);
searchInput.addEventListener("input", debounce(loadLessons));
categoryFilter.addEventListener("change", loadLessons);
clearFiltersButton.addEventListener("click", () => {
  searchInput.value = "";
  categoryFilter.value = "";
  loadLessons();
});

checkApi();
loadLessons().catch((error) => {
  setApiStatus(false);
  setMessage(error.message, true);
});
