from summary import summarize
from preprocess import download_book, clean_text

url = "https://www.gutenberg.org/files/11/11-0.txt"

text = download_book(url)

clean = clean_text(text)

res = summarize(clean, t=3)

print("Resumer des 3 phrases : ")
print(res)

