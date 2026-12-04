ALTER TABLE public.books ADD COLUMN book_number integer;

WITH numbered_books AS (
  SELECT id, row_number() OVER (ORDER BY created_at ASC NULLS FIRST, id) AS book_number
  FROM public.books
  WHERE book_number IS NULL
)
UPDATE public.books AS books
SET book_number = numbered_books.book_number
FROM numbered_books
WHERE books.id = numbered_books.id;