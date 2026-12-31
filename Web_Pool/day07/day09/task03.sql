SELECT title AS "Title of the last 42 movies"
FROM movies
ORDER BY movies.id DESC
LIMIT 42;