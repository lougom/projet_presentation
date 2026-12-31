SELECT SUBSTR(summary,0,92) As "Summaries" FROM movies
WHERE id%2 !=0
AND id BETWEEN 42 AND 84;