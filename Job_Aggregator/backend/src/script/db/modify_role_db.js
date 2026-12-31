const db = require('../../config/db');
const maDate = new Date();
async function modify_db (data){

    const sql = `
    UPDATE business
    SET 
        title = ?, 
        companyName = ?, 
        descriptionPreview = ?, 
        formattedPlaces = ?, 
        profession = ?, 
        skillsList = ?, 
        requiredExperience = ?, 
        contractTypes = ?, 
        fallbackGalleryUrl = ?, 
        date = ? 
    WHERE id = ?
    `;

    const values = [
        String(data?.title), 
        String(data?.companyName), 
        String(data?.descriptionPreview), 
        String(data?.formattedPlaces), 
        String(data?.profession), 
        String(data?.skillsList), 
        String(data?.requiredExperience), 
        String(data?.contractTypes), 
        String(data?.fallbackGalleryUrl),
        String(maDate.toLocaleDateString("en")),
        String(data?.id)
    ];
    return new Promise((resolve, reject) => {
        db.query(sql, values,
            (err, result) => {
                if (err) {
                    console.error("error to INSERT ",  err);                                 
                    resolve ({error:  err});
                }else{
                        
                    if(result.affectedRows == 0) resolve ({erro : `This rule ${data?.id || undefined} doesn't exist`});
                    
                    resolve ({message : `Successful for a changement of the role, ${data?.id}`});
                }
            }
        );
    });
}

module.exports = modify_db;

