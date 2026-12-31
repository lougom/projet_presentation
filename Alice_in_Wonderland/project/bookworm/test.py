from entities import extract_entities
from preprocess import download_book, clean_text
from lexdiv import lexical_diversity

print(extract_entities("Alice va à Londres avec Bob."))

url = "https://www.gutenberg.org/files/11/11-0.txt"
text = download_book(url)
clean = clean_text(text)
print(clean[:300])

print(lexical_diversity(["alice", "rabbit", "alice"]))
