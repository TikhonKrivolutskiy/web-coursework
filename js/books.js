import { BOOK_FIELDS } from "./config.js";

export function generateId() {
  return "book_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
}

export function createBookObject(raw, existingId = null) {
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

export function validateBookInput(raw) {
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

export function getPropertyValue(book, propertyPath) {
  if (propertyPath === "author.lastName") return book.author.lastName;
  if (propertyPath === "author.firstName") return book.author.firstName;
  return book[propertyPath];
}

export function getFieldLabel(propertyPath) {
  const found = BOOK_FIELDS.find((f) => f.key === propertyPath);
  return found ? found.label : propertyPath;
}

export function formatMoney(num) {
  return `${Number(num).toFixed(2)} ₽`;
}

export function appendBookToArray(booksArray, newBook) {
  booksArray.push(newBook);
  return booksArray;
}

export function searchBooksByProperty(booksArray, property, operator, rawQuery) {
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

export function sortBooksByProperty(booksArray, property, direction = "asc") {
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

export function deleteBooksByIds(booksArray, idsSet) {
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