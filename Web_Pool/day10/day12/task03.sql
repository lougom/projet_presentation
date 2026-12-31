SELECT floor As "Floor number" 
,SUM(seats) AS "Total number of seats" 
,COUNT(room_number) AS "Total number of rooms"

FROM rooms

GROUP BY floor
HAVING  COUNT (floor)>1 
ORDER BY "Total number of seats" ASC ;