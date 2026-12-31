const { pipeline } = require('@xenova/transformers');

async function summarizeText(str) {
  const summarizer = await pipeline(
    'summarization',
    'Xenova/distilbart-cnn-6-6'
  );

  const result = await summarizer(str, {
    max_length: 60,
    min_length: 20,
  });

  
  return result[0].summary_text;
}

module.exports = { summarizeText };   