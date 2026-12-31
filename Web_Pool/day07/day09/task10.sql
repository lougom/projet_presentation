SELECT room_number AS "Room numbers", name AS "Room names" FROM rooms 
WHERE rooms.seats >0 AND rooms.floor !=1;