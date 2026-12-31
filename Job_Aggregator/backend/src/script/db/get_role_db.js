const db = require('../../config/db');
async function get_db (data){

    const sql = `
    SELECT * FROM business
    WHERE id LIKE ? 
    OR title LIKE ? 
    OR companyName LIKE ?
    OR descriptionPreview LIKE ?
    OR formattedPlaces LIKE ?
    OR profession LIKE ?
    OR skillsList LIKE ?
    OR requiredExperience LIKE ?
    OR contractTypes LIKE ?
    OR fallbackGalleryUrl LIKE ?;
    `;
    
    
    const values = `%${data?.letters}%`;
    console.log(values);
    
    
    
    const all_values = [
        values,
        values,
        values,
        values,
        values,
        values,
        values,
        values,
        values,
        values
    ];
    return new Promise((resolve, reject) => {
        db.query(sql, all_values,
            (err, result) => {
                if (err) {
                    console.error("error to INSERT ",  err);                                 
                    reject ({error:  err});
                }else{
                    console.log(result);
                    
                    resolve ({message : result});
                }
            }
        );
    });
}

module.exports = get_db;