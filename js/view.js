import { BOOK_FIELDS } from "./config.js";
import { state } from "./state.js";
import { dom } from "./dom.js";
import { formatMoney, getFieldLabel, searchBooksByProperty } from "./books.js";

let cardHandlers = {
  onEdit: () => {},
  onDuplicate: () => {},
  onDelete: () => {},
  onToggleSelect: () => {},
};

export function initView(handlers) {
  cardHandlers = { ...cardHandlers, ...handlers };
}

export function populateSelects() {
  [dom.searchFieldSelect, dom.sortFieldSelect].forEach((select) => {
    select.innerHTML = "";
    BOOK_FIELDS.forEach((field) => {
      const option = document.createElement("option");
      option.value = field.key;
      option.textContent = field.label;
      select.appendChild(option);
    });
  });
}

function createBookCard(book) {
  const clone = dom.templateElement.content
    .querySelector(".books__list-item")
    .cloneNode(true);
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

  checkbox.checked = state.selectedIds.has(book.id);
  card.classList.toggle("books__card_selected", checkbox.checked);

  checkbox.addEventListener("change", () => {
    card.classList.toggle("books__card_selected", checkbox.checked);
    cardHandlers.onToggleSelect(book.id, checkbox.checked);
  });

  clone
    .querySelector(".books__item-button_type_edit")
    .addEventListener("click", () => cardHandlers.onEdit(book));

  clone
    .querySelector(".books__item-button_type_duplicate")
    .addEventListener("click", () => cardHandlers.onDuplicate(book));

  clone
    .querySelector(".books__item-button_type_delete")
    .addEventListener("click", () => cardHandlers.onDelete(book));

  return clone;
}

export function viewBooksArray(booksToDisplay) {
  dom.listElement.innerHTML = "";
  dom.emptyMessage.hidden = booksToDisplay.length > 0;

  let totalCost = 0;
  let totalPrice = 0;
  let totalProfit = 0;

  booksToDisplay.forEach((book) => {
    totalCost += book.costPrice;
    totalPrice += book.price;
    totalProfit += book.profit;
    dom.listElement.append(createBookCard(book));
  });

  dom.sumCountEl.textContent = String(booksToDisplay.length);
  dom.sumCostEl.textContent = formatMoney(totalCost);
  dom.sumPriceEl.textContent = formatMoney(totalPrice);
  dom.sumProfitEl.textContent = formatMoney(totalProfit);
}

export function updateToolbarSelection(visibleBooks = null) {
  const currentVisible =
    visibleBooks ||
    (state.searchFilter
      ? searchBooksByProperty(
          state.books,
          state.searchFilter.property,
          state.searchFilter.operator,
          state.searchFilter.query
        )
      : state.books);

  dom.selectedCountEl.textContent = String(state.selectedIds.size);
  dom.deleteSelectedBtn.disabled = state.selectedIds.size === 0;
  dom.selectAllCheckbox.checked =
    currentVisible.length > 0 &&
    currentVisible.every((b) => state.selectedIds.has(b.id));
}

export function renderApp() {
  let displayed = state.books;

  if (state.searchFilter) {
    displayed = searchBooksByProperty(
      state.books,
      state.searchFilter.property,
      state.searchFilter.operator,
      state.searchFilter.query
    );
    dom.listStatusEl.textContent =
      `Поиск по «${getFieldLabel(state.searchFilter.property)}»: найдено ${displayed.length} из ${state.books.length}`;
  } else {
    dom.listStatusEl.textContent = `Показаны все записи (${state.books.length})`;
  }

  viewBooksArray(displayed);
  updateToolbarSelection(displayed);
}