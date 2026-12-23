export const state = {
  books: [],
  selectedIds: new Set(),
  editingId: null,
  searchFilter: null,
  preSortOrderIds: null,
  batch: {
    active: false,
    targetCount: 3,
    tempBooks: [],
  },
};