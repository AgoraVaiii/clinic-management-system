import { useState } from 'react';

/**
 * Selection + pagination for the dashboard lists (Request and Queue).
 *
 * - If the parent passes `selectedId` (anything but undefined) the list is "controlled".
 * - Otherwise the list remembers its own selection, so it also works on its own.
 * - When the selection changes, the list jumps to the page that contains it.
 */
export default function usePagedSelection(list, perPage, selectedId, onSelect) {
  const [localId, setLocalId] = useState(null);
  const activeId = selectedId !== undefined ? selectedId : localId;
  const [page, setPage] = useState(1);

  // Jump to the selected item's page when the selection changes (adjusting state during
  // render is React's recommended alternative to an effect here).
  const [lastActiveId, setLastActiveId] = useState(activeId);
  if (activeId !== lastActiveId) {
    setLastActiveId(activeId);
    const index = list.findIndex((s) => s.id === activeId);
    if (index >= 0) setPage(Math.floor(index / perPage) + 1);
  }

  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  const current = Math.min(Math.max(page, 1), totalPages);
  const select = (item) => {
    setLocalId(item.id);
    onSelect?.(item);
  };
  const start = (current - 1) * perPage;
  return { activeId, select, page: current, setPage, visible: list.slice(start, start + perPage) };
}
