export const STORAGE_KEY = "books_db_v9";

export const BOOK_FIELDS = [
  { key: "title", label: "Название", type: "string" },
  { key: "author.lastName", label: "Фамилия автора", type: "string" },
  { key: "author.firstName", label: "Имя автора", type: "string" },
  { key: "year", label: "Год выхода", type: "number" },
  { key: "publisher", label: "Издательство", type: "string" },
  { key: "costPrice", label: "Себестоимость", type: "number" },
  { key: "price", label: "Цена", type: "number" },
  { key: "profit", label: "Прибыль", type: "number" },
];

export const DEFAULT_BOOKS = [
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