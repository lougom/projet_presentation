##
## EPITECH PROJECT, 2026
## job_aggregator
## File description:
## summarize
##
from sumy.parsers.plaintext import PlaintextParser
from sumy.summarizers.text_rank import TextRankSummarizer
from sumy.nlp.tokenizers import Tokenizer

def summarize_book(text) -> str:

    parser = PlaintextParser.from_string(text, Tokenizer("english"))
    summarizer = TextRankSummarizer()
    summary_sentences = summarizer(parser.document, 3)

    summary = " ".join(str(sentence) for sentence in summary_sentences)
    return summary