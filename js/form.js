import { state } from "./state.js";
import { dom } from "./dom.js";
import {
  createBookObject,
  validateBookInput,
  appendBookToArray,
  formatMoney,
} from "./books.js";
import { saveBooks } from "./storage.js";

export function clearBookFields() {
  dom.bookForm.elements.title.value = "";
  dom.bookForm.elements.authorLast.value = "";
  dom.bookForm.elements.authorFirst.value = "";
  dom.bookForm.elements.year.value = "";
  dom.bookForm.elements.publisher.value = "";
  dom.bookForm.elements.costPrice.value = "";
  dom.bookForm.elements.price.value = "";
  dom.bookForm.elements.profitPreview.value = "0.00 ₽";
  dom.formErrorEl.textContent = "";
}

export function cancelEditMode() {
  state.editingId = null;
  if (!state.batch.active) {
    dom.bookFormTitle.textContent = "Добавление книги";
    dom.bookSubmitBtn.textContent = "Добавить в базу";
  }
}

export function startEditMode(book) {
  if (state.batch.active) resetBatchStateUI();
  state.editingId = book.id;
  dom.bookFormTitle.textContent = `Редактирование книги «${book.title}»`;
  dom.bookSubmitBtn.textContent = "Сохранить изменения";

  dom.bookForm.elements.title.value = book.title;
  dom.bookForm.elements.authorLast.value = book.author.lastName;
  dom.bookForm.elements.authorFirst.value = book.author.firstName;
  dom.bookForm.elements.year.value = book.year;
  dom.bookForm.elements.publisher.value = book.publisher;
  dom.bookForm.elements.costPrice.value = book.costPrice;
  dom.bookForm.elements.price.value = book.price;
  dom.bookForm.elements.profitPreview.value = formatMoney(book.profit);
  dom.formErrorEl.textContent = "";

  dom.bookForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function updateBatchStatusUI() {
  dom.batchStatusEl.classList.add("books__batch-status_active");
  const entered = state.batch.tempBooks.length;
  dom.batchStatusEl.textContent =
    `Идёт добавление нескольких книг: заполнено ${entered} из ${state.batch.targetCount}`;
}

function startBatchFormation(targetCount) {
  cancelEditMode();
  state.batch.active = true;
  state.batch.targetCount = targetCount;
  state.batch.tempBooks = [];

  dom.batchStartBtn.classList.add("books__panel_hidden");
  dom.batchCancelBtn.classList.remove("books__panel_hidden");
  dom.batchSizeInput.disabled = true;
  dom.batchToggleBtn.disabled = true;

  dom.bookFormTitle.textContent = "Добавление нескольких книг";
  dom.bookSubmitBtn.textContent = "Добавить книгу";
  updateBatchStatusUI();
}

export function resetBatchStateUI() {
  state.batch.active = false;
  state.batch.tempBooks = [];
  dom.batchStartBtn.classList.remove("books__panel_hidden");
  dom.batchCancelBtn.classList.add("books__panel_hidden");
  dom.batchSizeInput.disabled = false;
  dom.batchToggleBtn.disabled = false;
  dom.batchMenuEl.classList.add("books__panel_hidden");
  dom.batchToggleBtn.classList.remove("books__button_type_active");
  dom.batchToggleBtn.classList.add("books__button_type_secondary");

  dom.batchStatusEl.classList.remove("books__batch-status_active");
  dom.batchStatusEl.textContent = "Укажите количество книг для пакетного добавления";

  dom.bookFormTitle.textContent = "Добавление книги";
  dom.bookSubmitBtn.textContent = "Добавить в базу";
  clearBookFields();
}

function finishBatchFormation(onDataChange) {
  state.batch.tempBooks.forEach((book) => appendBookToArray(state.books, book));
  state.searchFilter = null;
  state.preSortOrderIds = null;
  saveBooks(state.books);
  resetBatchStateUI();
  onDataChange();
}

export function initForm(onDataChange) {
  const recalcProfitPreview = () => {
    const cost = parseFloat(dom.bookForm.elements.costPrice.value) || 0;
    const price = parseFloat(dom.bookForm.elements.price.value) || 0;
    dom.bookForm.elements.profitPreview.value = formatMoney(price - cost);
  };

  dom.bookForm.elements.costPrice.addEventListener("input", recalcProfitPreview);
  dom.bookForm.elements.price.addEventListener("input", recalcProfitPreview);

  dom.batchToggleBtn.addEventListener("click", () => {
    const isHidden = dom.batchMenuEl.classList.toggle("books__panel_hidden");
    dom.batchToggleBtn.classList.toggle("books__button_type_active", !isHidden);
    dom.batchToggleBtn.classList.toggle("books__button_type_secondary", isHidden);
  });

  dom.batchStartBtn.addEventListener("click", () => {
    const targetCount = Number(dom.batchSizeInput.value);
    if (!Number.isInteger(targetCount) || targetCount < 1 || targetCount > 99) {
      dom.formErrorEl.textContent = "Укажите количество книг от 1 до 99.";
      return;
    }
    dom.formErrorEl.textContent = "";
    startBatchFormation(targetCount);
  });

  dom.batchCancelBtn.addEventListener("click", resetBatchStateUI);

  dom.bookForm.addEventListener("submit", (event) => {
    event.preventDefault();
    dom.formErrorEl.textContent = "";

    const raw = {
      title: dom.bookForm.elements.title.value,
      authorLast: dom.bookForm.elements.authorLast.value,
      authorFirst: dom.bookForm.elements.authorFirst.value,
      year: dom.bookForm.elements.year.value,
      publisher: dom.bookForm.elements.publisher.value,
      costPrice: dom.bookForm.elements.costPrice.value,
      price: dom.bookForm.elements.price.value,
    };

    const err = validateBookInput(raw);
    if (err) {
      dom.formErrorEl.textContent = err;
      return;
    }

    if (state.batch.active) {
      state.batch.tempBooks.push(createBookObject(raw));
      clearBookFields();
      updateBatchStatusUI();

      if (state.batch.tempBooks.length >= state.batch.targetCount) {
        finishBatchFormation(onDataChange);
      }
      return;
    }

    if (state.editingId) {
      const idx = state.books.findIndex((b) => b.id === state.editingId);
      if (idx !== -1) {
        state.books[idx] = createBookObject(raw, state.editingId);
      }
      cancelEditMode();
    } else {
      appendBookToArray(state.books, createBookObject(raw));
      state.preSortOrderIds = null;
    }

    saveBooks(state.books);
    clearBookFields();
    onDataChange();
  });

  dom.bookResetBtn.addEventListener("click", () => {
    clearBookFields();
    cancelEditMode();
  });
}