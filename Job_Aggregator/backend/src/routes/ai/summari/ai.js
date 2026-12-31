const express = require('express');
const router = express.Router();
const db = require('../../../config/db');
const { summarizeText } = require('../../../services/summarize');

/* 
  Aucun util.promisify n’est utilisé,
  tout reste dans le style callback qui vous était familier.
*/

router.get('/summerise/:id', async (req, res) => {
  const jobId = req.params.id;
  db.query('SELECT descriptionPreview FROM business WHERE id = ?' , [jobId] , async (err, results) => {
      if (err) {
        // erreur de la base de données
        return res.status(500).json({ error: err.message });
      }


      if (!results[0]) {
        return res.status(404).json({ error: 'Job not found' });
      }
      console.log(results);
      
      try {
        // summarizer est async – on attend le résultat
        const text = results[0].descriptionPreview;
        const summary = await summarizeText(results[0].descriptionPreview);

        // on renvoie le résumé sous forme de JSON
        return res.status(200).json({"no summary":text , "summary": summary });
      } catch (summaryErr) {
        // si une exception se produit dans summarizeText
        return res.status(500).json({ error: summaryErr.message });
      }
    }
  );
});

module.exports = router;
