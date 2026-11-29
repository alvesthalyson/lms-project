import { usePrefs, translate, type Vars } from "./store";
import { bookTitle } from "./bookTitles";
import { DICTIONARIES, type Key, type Lang } from "./dictionaries";

/** What `bookName` needs of a book: its catalogued title and, when the server sent them, the titles per language. */
export type BookNamed = { title: string; title_i18n?: Partial<Record<Lang, string>> };

/**
 * The name of a book in the reader's language: the one the librarian wrote for that language (the server sends it in
 * `title_i18n`), else the built-in table of well-known titles, else the catalogued title.
 */
export function nameOf(book: BookNamed, lang: Lang): string {
  const own = book.title_i18n?.[lang];
  return own && own !== book.title ? own : bookTitle(book.title, lang);
}

/** `const { t } = useT(); t("shelf.empty")`. Re-renders when the language changes. */
export function useT(): { t: (key: Key, vars?: Vars) => string; lang: Lang; catName: (category: { name: string; slug: string }) => string; bookName: (book: BookNamed) => string } {
  const lang = usePrefs((s) => s.lang);
  return {
    t: (key, vars) => translate(lang, key, vars),
    lang,
    // Categories live in the database in Portuguese; known ones (by slug) are shown in the reader's language.
    catName: (category) => {
      const key = `cat.${category.slug}`;
      return key in DICTIONARIES[lang] ? translate(lang, key as Key) : category.name;
    },
    // Likewise the titles: the reader sees the book's name in their language when it is known.
    bookName: (book) => nameOf(book, lang),
  };
}
