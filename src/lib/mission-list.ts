import { matchesMemberSearch } from "./member-search";

export function missionListPage<T extends { title: string; description: string | null }>(items: T[], query: string, requestedPage: number) {
  const filtered = items.filter((item) => matchesMemberSearch(item.title, item.description, query));
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / 10));
  const page = Math.max(1, Math.min(totalPages, Math.floor(requestedPage)));
  return {
    pageItems: filtered.slice((page - 1) * 10, page * 10),
    currentPage: page - 1,
    totalPages,
    total,
    shownFrom: total ? (page - 1) * 10 + 1 : 0,
    shownTo: Math.min(page * 10, total),
  };
}