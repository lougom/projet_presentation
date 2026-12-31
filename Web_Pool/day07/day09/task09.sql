SELECT COUNT (title)
FROM movies
JOIN genres ON movies.genre_id = genres.id 
JOIN  producers ON movies.producer_id = producers.id
WHERE producers.name IN ('tartan movies','lionsgate uk') AND genres.name IN ('western');
    