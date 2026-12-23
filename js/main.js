import { DEFAULT_BOOKS } from "./config.js";
import { state } from "./state.js";
import { loadBooks, saveBooks } from "./storage.js";
import {
  generateId,
  appendBookToArray,
  searchBooksByProperty,
  sortBooksByProperty,
  deleteBooksByIds,
} from "./books.js";
import { dom } from "./dom.js";
import {
  populateSelects,
  initView,
  updateToolbarSelection,
  renderApp,
} from "./view.js";
import { initForm, startEditMode, cancelEditMode } from "./form.js";

populateSelects();

initView({
  onToggleSelect: (bookId, checked) => {
    if (checked) state.selectedIds.add(bookId);
    else state.selectedIds.delete(bookId);
    updateToolbarSelection();
  },
  onEdit: (book) => {
    startEditMode(book);
  },
  onDuplicate: (book) => {
    const copy = { ...book, id: generateId(), author: { ...book.author } };
    appendBookToArray(state.books, copy);
    state.preSortOrderIds = null;
    saveBooks(state.books);
    renderApp();
  },
  onDelete: (book) => {
    state.books = deleteBooksByIds(state.books, new Set([book.id])).remaining;
    state.selectedIds.delete(book.id);
    if (state.editingId === book.id) cancelEditMode();
    saveBooks(state.books);
    renderApp();
  },
});

initForm(renderApp);

// Поиск
dom.searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = dom.searchValueInput.value.trim();
  state.searchFilter = query
    ? {
        property: dom.searchFieldSelect.value,
        operator: dom.searchOperatorSelect.value,
        query,
      }
    : null;
  renderApp();
});

dom.searchResetBtn.addEventListener("click", () => {
  state.searchFilter = null;
  dom.searchForm.reset();
  renderApp();
});

// Сортировка
dom.sortForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!state.preSortOrderIds) {
    state.preSortOrderIds = state.books.map((b) => b.id);
  }
  const direction = dom.sortForm.elements.sortDir.value;
  sortBooksByProperty(state.books, dom.sortFieldSelect.value, direction);
  saveBooks(state.books);
  renderApp();
});

dom.sortResetBtn.addEventListener("click", () => {
  if (state.preSortOrderIds) {
    const orderMap = new Map(state.preSortOrderIds.map((id, idx) => [id, idx]));
    state.books.sort(
      (a, b) => (orderMap.get(a.id) ?? 9999) - (orderMap.get(b.id) ?? 9999)
    );
    state.preSortOrderIds = null;
    saveBooks(state.books);
    renderApp();
  }
  dom.sortForm.reset();
});

// Групповое удаление
dom.selectAllCheckbox.addEventListener("change", (event) => {
  const visible = state.searchFilter
    ? searchBooksByProperty(
        state.books,
        state.searchFilter.property,
        state.searchFilter.operator,
        state.searchFilter.query
      )
    : state.books;

  visible.forEach((b) => {
    if (event.target.checked) state.selectedIds.add(b.id);
    else state.selectedIds.delete(b.id);
  });
  renderApp();
});

dom.deleteSelectedBtn.addEventListener("click", () => {
  if (state.selectedIds.size === 0) return;
  if (state.editingId && state.selectedIds.has(state.editingId)) {
    cancelEditMode();
  }
  state.books = deleteBooksByIds(state.books, state.selectedIds).remaining;
  state.selectedIds.clear();
  saveBooks(state.books);
  renderApp();
});

// Демо-данные и очистка БД
dom.demoBtn.addEventListener("click", () => {
  state.books = DEFAULT_BOOKS.map((b) => ({
    ...b,
    id: generateId(),
    author: { ...b.author },
  }));
  state.selectedIds.clear();
  state.searchFilter = null;
  state.preSortOrderIds = null;
  cancelEditMode();
  saveBooks(state.books);
  renderApp();
});

dom.clearBtn.addEventListener("click", () => {
  state.books = [];
  state.selectedIds.clear();
  state.searchFilter = null;
  state.preSortOrderIds = null;
  cancelEditMode();
  saveBooks(state.books);
  renderApp();
});

// Первичная загрузка
state.books = loadBooks();
renderApp();