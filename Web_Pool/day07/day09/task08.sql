SELECT COUNT( title ) AS "Numberofmoviesending with ""tion""" FROM movies
WHERE LOWER (title) LIKE "%tion";