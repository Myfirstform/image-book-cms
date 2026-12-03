alter table public.books
  add column if not exists book_number integer;

with numbered_books as (
  select
    id,
    row_number() over (order by created_at desc, id) as position
  from public.books
)
update public.books as book
set book_number = numbered_books.position
from numbered_books
where book.id = numbered_books.id
  and book.book_number is null;

create unique index if not exists books_book_number_key
  on public.books (book_number)
  where book_number is not null;
