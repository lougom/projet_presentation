SELECT zipcode As "Zip codes" FROM profiles
GROUP BY zipcode
HAVING  COUNT (*)>1
ORDER BY zipcode ASC ;