import { STORAGE_KEY, DEFAULT_BOOKS } from "./config.js";

export function loadBooks() {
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

export function saveBooks(booksArray) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(booksArray));
}