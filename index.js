const STORAGE_KEY = "books_db_v9";

// Свойства объекта «Книга»
const BOOK_FIELDS = [
  { key: "title", label: "Название", type: "string" },
  { key: "author.lastName", label: "Фамилия автора", type: "string" },
  { key: "author.firstName", label: "Имя автора", type: "string" },
  { key: "year", label: "Год выхода", type: "number" },
  { key: "publisher", label: "Издательство", type: "string" },
  { key: "costPrice", label: "Себестоимость", type: "number" },
  { key: "price", label: "Цена", type: "number" },
  { key: "profit", label: "Прибыль", type: "number" },
];

const DEFAULT_BOOKS = [
  {
    id: "book_1",
    title: "Мастер и Маргарита",
    author: { lastName: "Булгаков", firstName: "Михаил" },
    year: 1967,
    publisher: "Москва",
    costPrice: 320,
    price: 680,
    profit: 360,
  },
  {
    id: "book_2",
    title: "Преступление и наказание",
    author: { lastName: "Достоевский", firstName: "Фёдор" },
    year: 1866,
    publisher: "АСТ",
    costPrice: 280,
    price: 590,
    profit: 310,
  },
  {
    id: "book_3",
    title: "Евгений Онегин",
    author: { lastName: "Пушкин", firstName: "Александр" },
    year: 1833,
    publisher: "Эксмо",
    costPrice: 210,
    price: 450,
    profit: 240,
  },
  {
    id: "book_4",
    title: "Чистый код",
    author: { lastName: "Мартин", firstName: "Роберт" },
    year: 2019,
    publisher: "Питер",
    costPrice: 850,
    price: 790,
    profit: -60,
  },
];

// Состояние приложения
let books = [];
let selectedIds = new Set();
let editingId = null;
let searchFilter = null;
let preSortOrderIds = null;

// Состояние формирования заданного количества объектов (N)
const batchState = {
  active: false,
  targetCount: 3,
  tempBooks: [],
};

// DOM-элементы
const bookForm = document.querySelector("#book-form");
const bookFormTitle = document.querySelector("#book-form-title");
const bookSubmitBtn = document.querySelector("#book-submit");
const formErrorEl = document.querySelector("#form-error");

const batchToggleBtn = document.querySelector("#batch-toggle");
const batchMenuEl = document.querySelector("#batch-menu");
const batchSizeInput = document.querySelector("#batch-size");
const batchStartBtn = document.querySelector("#batch-start");
const batchCancelBtn = document.querySelector("#batch-cancel");
const batchStatusEl = document.querySelector("#batch-status");

const searchForm = document.querySelector("#search-form");
const searchFieldSelect = document.querySelector("#search-field");
const searchOperatorSelect = document.querySelector("#search-operator");
const searchValueInput = document.querySelector("#search-value");

const sortForm = document.querySelector("#sort-form");
const sortFieldSelect = document.querySelector("#sort-field");

const listElement = document.querySelector("#book-list");
const emptyMessage = document.querySelector("#book-empty");
const listStatusEl = document.querySelector("#list-status");
const selectAllCheckbox = document.querySelector("#select-all-checkbox");
const deleteSelectedBtn = document.querySelector("#delete-selected");
const selectedCountEl = document.querySelector("#selected-count");
const templateElement = document.querySelector("#book-template");


function generateId() {
  return "book_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
}

function loadBooks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error("Ошибка чтения localStorage:", e);
  }
  return DEFAULT_BOOKS.map((b) => ({ ...b, author: { ...b.author } }));
}

function saveBooks(booksArray) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(booksArray));
}

function createBookObject(raw, existingId = null) {
  const costPrice = Number(Number(raw.costPrice).toFixed(2));
  const price = Number(Number(raw.price).toFixed(2));
  const profit = Number((price - costPrice).toFixed(2));

  return {
    id: existingId || generateId(),
    title: raw.title.trim(),
    author: {
      lastName: raw.authorLast.trim(),
      firstName: raw.authorFirst.trim(),
    },
    year: Number(raw.year),
    publisher: raw.publisher.trim(),
    costPrice,
    price,
    profit,
  };
}

function validateBookInput(raw) {
  const maxYear = new Date().getFullYear() + 1;
  if (!raw.title.trim()) return "Введите название книги.";
  if (!raw.authorLast.trim()) return "Введите фамилию автора.";
  if (!raw.authorFirst.trim()) return "Введите имя автора.";

  const year = Number(raw.year);
  if (!Number.isInteger(year) || year < 1400 || year > maxYear) {
    return `Укажите корректный год выхода (1400–${maxYear}).`;
  }
  if (!raw.publisher.trim()) return "Введите издательство.";

  const costPrice = Number(raw.costPrice);
  if (raw.costPrice === "" || Number.isNaN(costPrice) || costPrice < 0) {
    return "Себестоимость должна быть неотрицательным числом.";
  }

  const price = Number(raw.price);
  if (raw.price === "" || Number.isNaN(price) || price < 0) {
    return "Цена должна быть неотрицательным числом.";
  }
  return null;
}

function clearBookFields() {
  bookForm.elements.title.value = "";
  bookForm.elements.authorLast.value = "";
  bookForm.elements.authorFirst.value = "";
  bookForm.elements.year.value = "";
  bookForm.elements.publisher.value = "";
  bookForm.elements.costPrice.value = "";
  bookForm.elements.price.value = "";
  bookForm.elements.profitPreview.value = "0.00 ₽";
  formErrorEl.textContent = "";
}

function getPropertyValue(book, propertyPath) {
  if (propertyPath === "author.lastName") return book.author.lastName;
  if (propertyPath === "author.firstName") return book.author.firstName;
  return book[propertyPath];
}

function getFieldLabel(propertyPath) {
  const found = BOOK_FIELDS.find((f) => f.key === propertyPath);
  return found ? found.label : propertyPath;
}

function formatMoney(num) {
  return `${Number(num).toFixed(2)} ₽`;
}

function populateSelects() {
  [searchFieldSelect, sortFieldSelect].forEach((select) => {
    select.innerHTML = "";
    BOOK_FIELDS.forEach((field) => {
      const option = document.createElement("option");
      option.value = field.key;
      option.textContent = field.label;
      select.appendChild(option);
    });
  });
}

/* ============================================================================
 * ФУНКЦИИ РАБОТЫ С БАЗОЙ ДАННЫХ (МАССИВОМ ОБЪЕКТОВ)
 * ========================================================================== */

/**
 * 1. Формирование нового массива заданного количества объектов (N).
 */
function startBatchFormation(targetCount) {
  cancelEditMode();
  batchState.active = true;
  batchState.targetCount = targetCount;
  batchState.tempBooks = [];

  batchStartBtn.classList.add("books__panel_hidden");
  batchCancelBtn.classList.remove("books__panel_hidden");
  batchSizeInput.disabled = true;
  batchToggleBtn.disabled = true;

  bookFormTitle.textContent = "Добавление нескольких книг";
  bookSubmitBtn.textContent = "Добавить книгу";
  updateBatchStatusUI();
}

function finishBatchFormation() {
  batchState.tempBooks.forEach((book) => appendBookToArray(books, book));
  searchFilter = null;
  preSortOrderIds = null;
  saveBooks(books);
  resetBatchStateUI();
  renderApp();
}

function resetBatchStateUI() {
  batchState.active = false;
  batchState.tempBooks = [];
  batchStartBtn.classList.remove("books__panel_hidden");
  batchCancelBtn.classList.add("books__panel_hidden");
  batchSizeInput.disabled = false;
  batchToggleBtn.disabled = false;
  batchMenuEl.classList.add("books__panel_hidden");
  batchToggleBtn.classList.remove("books__button_type_active");
  batchToggleBtn.classList.add("books__button_type_secondary");

  batchStatusEl.classList.remove("books__batch-status_active");
  batchStatusEl.textContent = "Механизм ввода: заранее заданное количество объектов";

  bookFormTitle.textContent = "Добавление книги";
  bookSubmitBtn.textContent = "Добавить в базу";
  clearBookFields();
}

/**
 * 2. Просмотр содержимого массива объектов.
 */
function viewBooksArray(booksToDisplay) {
  listElement.innerHTML = "";
  emptyMessage.hidden = booksToDisplay.length > 0;

  let totalCost = 0;
  let totalPrice = 0;
  let totalProfit = 0;

  booksToDisplay.forEach((book) => {
    totalCost += book.costPrice;
    totalPrice += book.price;
    totalProfit += book.profit;
    listElement.append(createBookCard(book));
  });

  document.querySelector("#sum-count").textContent = String(booksToDisplay.length);
  document.querySelector("#sum-cost").textContent = formatMoney(totalCost);
  document.querySelector("#sum-price").textContent = formatMoney(totalPrice);
  document.querySelector("#sum-profit").textContent = formatMoney(totalProfit);
}

/**
 * 3. Дополнение уже существующего массива новым объектом.
 */
function appendBookToArray(booksArray, newBook) {
  booksArray.push(newBook);
  return booksArray;
}

/**
 * 4. Поиск и отбор объектов с заданным значением свойства.
 */
function searchBooksByProperty(booksArray, property, operator, rawQuery) {
  const result = [];
  const query = String(rawQuery).trim();
  const fieldMeta = BOOK_FIELDS.find((f) => f.key === property);
  const isNumeric = fieldMeta && fieldMeta.type === "number";

  for (let i = 0; i < booksArray.length; i++) {
    const val = getPropertyValue(booksArray[i], property);
    let matched = false;

    if (isNumeric) {
      const numVal = Number(val);
      const numQuery = Number(query);
      if (Number.isNaN(numQuery)) continue;

      if (operator === "equals") matched = numVal === numQuery;
      else if (operator === "gte") matched = numVal >= numQuery;
      else if (operator === "lte") matched = numVal <= numQuery;
      else matched = String(numVal).includes(query);
    } else {
      const strVal = String(val).toLowerCase();
      const strQuery = query.toLowerCase();
      matched = operator === "equals" ? strVal === strQuery : strVal.includes(strQuery);
    }

    if (matched) result.push(booksArray[i]);
  }

  return result;
}

/**
 * 5. Упорядочение массива структур по заданному свойству (Bubble Sort).
 */
function sortBooksByProperty(booksArray, property, direction = "asc") {
  const n = booksArray.length;

  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - 1 - i; j++) {
      const a = getPropertyValue(booksArray[j], property);
      const b = getPropertyValue(booksArray[j + 1], property);

      const cmp =
        typeof a === "number" && typeof b === "number"
          ? a - b
          : String(a).localeCompare(String(b), "ru", { sensitivity: "base" });

      const needSwap = direction === "desc" ? cmp < 0 : cmp > 0;
      if (needSwap) {
        const tmp = booksArray[j];
        booksArray[j] = booksArray[j + 1];
        booksArray[j + 1] = tmp;
        swapped = true;
      }
    }
    if (!swapped) break;
  }

  return booksArray;
}

/**
 * 6. Удаление одного или нескольких объектов из массива.
 */
function deleteBooksByIds(booksArray, idsSet) {
  const remaining = [];
  let deletedCount = 0;

  for (let i = 0; i < booksArray.length; i++) {
    if (idsSet.has(booksArray[i].id)) {
      deletedCount++;
    } else {
      remaining.push(booksArray[i]);
    }
  }
  return { remaining, deletedCount };
}

/* ============================================================================
 * КАРТОЧКА КНИГИ И ОТРИСОВКА
 * ========================================================================== */

function createBookCard(book) {
  const clone = templateElement.content.querySelector(".books__list-item").cloneNode(true);
  const card = clone.querySelector(".books__card");
  const checkbox = clone.querySelector(".books__checkbox");

  clone.querySelector(".books__card-title").textContent = book.title;
  clone.querySelector(".books__card-author").textContent =
    `${book.author.lastName} ${book.author.firstName}`;

  clone.querySelector('[data-key="year"]').textContent = `${book.year} г.`;
  clone.querySelector('[data-key="publisher"]').textContent = book.publisher;
  clone.querySelector('[data-key="costPrice"]').textContent = formatMoney(book.costPrice);
  clone.querySelector('[data-key="price"]').textContent = formatMoney(book.price);

  const profitEl = clone.querySelector('[data-key="profit"]');
  profitEl.textContent = formatMoney(book.profit);
  profitEl.classList.add(
    book.profit >= 0 ? "books__spec-value_positive" : "books__spec-value_negative"
  );

  // Выбор чекбоксом
  checkbox.checked = selectedIds.has(book.id);
  card.classList.toggle("books__card_selected", checkbox.checked);

  checkbox.addEventListener("change", () => {
    if (checkbox.checked) selectedIds.add(book.id);
    else selectedIds.delete(book.id);
    card.classList.toggle("books__card_selected", checkbox.checked);
    updateToolbarSelection();
  });

  // Редактирование через главную форму
  clone.querySelector(".books__item-button_type_edit").addEventListener("click", () => {
    if (batchState.active) resetBatchStateUI();
    editingId = book.id;
    bookFormTitle.textContent = `Редактирование книги «${book.title}»`;
    bookSubmitBtn.textContent = "Сохранить изменения";

    bookForm.elements.title.value = book.title;
    bookForm.elements.authorLast.value = book.author.lastName;
    bookForm.elements.authorFirst.value = book.author.firstName;
    bookForm.elements.year.value = book.year;
    bookForm.elements.publisher.value = book.publisher;
    bookForm.elements.costPrice.value = book.costPrice;
    bookForm.elements.price.value = book.price;
    bookForm.elements.profitPreview.value = formatMoney(book.profit);
    formErrorEl.textContent = "";

    bookForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  // Копирование записи
  clone.querySelector(".books__item-button_type_duplicate").addEventListener("click", () => {
    const copy = { ...book, id: generateId(), author: { ...book.author } };
    appendBookToArray(books, copy);
    preSortOrderIds = null;
    saveBooks(books);
    renderApp();
  });

  // Удаление одной записи
  clone.querySelector(".books__item-button_type_delete").addEventListener("click", () => {
    books = deleteBooksByIds(books, new Set([book.id])).remaining;
    selectedIds.delete(book.id);
    if (editingId === book.id) cancelEditMode();
    saveBooks(books);
    renderApp();
  });

  return clone;
}

function cancelEditMode() {
  editingId = null;
  if (!batchState.active) {
    bookFormTitle.textContent = "Добавление книги";
    bookSubmitBtn.textContent = "Добавить в базу";
  }
}

function updateBatchStatusUI() {
  batchStatusEl.classList.add("books__batch-status_active");
  const entered = batchState.tempBooks.length;
  batchStatusEl.textContent =
    `Идет добавление нескольких книг: заполнено ${entered} из ${batchState.targetCount}`;
}

function updateToolbarSelection(visibleBooks = null) {
  const currentVisible =
    visibleBooks ||
    (searchFilter
      ? searchBooksByProperty(books, searchFilter.property, searchFilter.operator, searchFilter.query)
      : books);

  selectedCountEl.textContent = String(selectedIds.size);
  deleteSelectedBtn.disabled = selectedIds.size === 0;
  selectAllCheckbox.checked =
    currentVisible.length > 0 && currentVisible.every((b) => selectedIds.has(b.id));
}

function renderApp() {
  let displayed = books;

  if (searchFilter) {
    displayed = searchBooksByProperty(
      books,
      searchFilter.property,
      searchFilter.operator,
      searchFilter.query
    );
    listStatusEl.textContent =
      `Поиск по «${getFieldLabel(searchFilter.property)}»: найдено ${displayed.length} из ${books.length}`;
  } else {
    listStatusEl.textContent = `Показаны все записи (${books.length})`;
  }

  viewBooksArray(displayed);
  updateToolbarSelection(displayed);
}

/* ============================================================================
 * ОБРАБОТЧИКИ СОБЫТИЙ
 * ========================================================================== */

// Авторасчёт прибыли в форме
const recalcProfitPreview = () => {
  const cost = parseFloat(bookForm.elements.costPrice.value) || 0;
  const price = parseFloat(bookForm.elements.price.value) || 0;
  bookForm.elements.profitPreview.value = formatMoney(price - cost);
};
bookForm.elements.costPrice.addEventListener("input", recalcProfitPreview);
bookForm.elements.price.addEventListener("input", recalcProfitPreview);

// Показ/скрытие меню «Добавление нескольких книг»
batchToggleBtn.addEventListener("click", () => {
  const isHidden = batchMenuEl.classList.toggle("books__panel_hidden");
  batchToggleBtn.classList.toggle("books__button_type_active", !isHidden);
  batchToggleBtn.classList.toggle("books__button_type_secondary", isHidden);
});

// Запуск формирования заданного количества объектов (N)
batchStartBtn.addEventListener("click", () => {
  const targetCount = Number(batchSizeInput.value);
  if (!Number.isInteger(targetCount) || targetCount < 1 || targetCount > 99) {
    formErrorEl.textContent = "Укажите количество книг от 1 до 99.";
    return;
  }
  formErrorEl.textContent = "";
  startBatchFormation(targetCount);
});

batchCancelBtn.addEventListener("click", resetBatchStateUI);

// Отправка главной формы (Формирование массива / Добавление книги / Редактирование)
bookForm.addEventListener("submit", (event) => {
  event.preventDefault();
  formErrorEl.textContent = "";

  const raw = {
    title: bookForm.elements.title.value,
    authorLast: bookForm.elements.authorLast.value,
    authorFirst: bookForm.elements.authorFirst.value,
    year: bookForm.elements.year.value,
    publisher: bookForm.elements.publisher.value,
    costPrice: bookForm.elements.costPrice.value,
    price: bookForm.elements.price.value,
  };

  const err = validateBookInput(raw);
  if (err) {
    formErrorEl.textContent = err;
    return;
  }

  if (batchState.active) {
    batchState.tempBooks.push(createBookObject(raw));
    clearBookFields();
    updateBatchStatusUI();

    if (batchState.tempBooks.length >= batchState.targetCount) {
      finishBatchFormation();
    }
    return;
  }

  if (editingId) {
    const idx = books.findIndex((b) => b.id === editingId);
    if (idx !== -1) {
      books[idx] = createBookObject(raw, editingId);
    }
    cancelEditMode();
  } else {
    appendBookToArray(books, createBookObject(raw));
    preSortOrderIds = null;
  }

  saveBooks(books);
  clearBookFields();
  renderApp();
});

// Очистка полей формы добавления книги
document.querySelector("#book-reset").addEventListener("click", () => {
  clearBookFields();
  cancelEditMode();
});

// Поиск
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = searchValueInput.value.trim();
  searchFilter = query
    ? {
        property: searchFieldSelect.value,
        operator: searchOperatorSelect.value,
        query,
      }
    : null;
  renderApp();
});

document.querySelector("#search-reset").addEventListener("click", () => {
  searchFilter = null;
  searchForm.reset();
  renderApp();
});

// Сортировка (считывание значения выбранного радиобаттона)
sortForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!preSortOrderIds) {
    preSortOrderIds = books.map((b) => b.id);
  }
  const direction = sortForm.elements.sortDir.value;
  sortBooksByProperty(books, sortFieldSelect.value, direction);
  saveBooks(books);
  renderApp();
});

document.querySelector("#sort-reset").addEventListener("click", () => {
  if (preSortOrderIds) {
    const orderMap = new Map(preSortOrderIds.map((id, idx) => [id, idx]));
    books.sort((a, b) => (orderMap.get(a.id) ?? 9999) - (orderMap.get(b.id) ?? 9999));
    preSortOrderIds = null;
    saveBooks(books);
    renderApp();
  }
  sortForm.reset();
});

// Групповое удаление
selectAllCheckbox.addEventListener("change", (event) => {
  const visible = searchFilter
    ? searchBooksByProperty(books, searchFilter.property, searchFilter.operator, searchFilter.query)
    : books;
  visible.forEach((b) => {
    if (event.target.checked) selectedIds.add(b.id);
    else selectedIds.delete(b.id);
  });
  renderApp();
});

deleteSelectedBtn.addEventListener("click", () => {
  if (selectedIds.size === 0) return;
  if (editingId && selectedIds.has(editingId)) cancelEditMode();
  books = deleteBooksByIds(books, selectedIds).remaining;
  selectedIds.clear();
  saveBooks(books);
  renderApp();
});

// Демо-данные и полная очистка БД
document.querySelector("#btn-demo").addEventListener("click", () => {
  books = DEFAULT_BOOKS.map((b) => ({ ...b, id: generateId(), author: { ...b.author } }));
  selectedIds.clear();
  searchFilter = null;
  preSortOrderIds = null;
  cancelEditMode();
  saveBooks(books);
  renderApp();
});

document.querySelector("#btn-clear").addEventListener("click", () => {
  books = [];
  selectedIds.clear();
  searchFilter = null;
  preSortOrderIds = null;
  cancelEditMode();
  saveBooks(books);
  renderApp();
});

// Инициализация
populateSelects();
books = loadBooks();
renderApp();