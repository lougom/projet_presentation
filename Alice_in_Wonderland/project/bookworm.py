import argparse
import requests
from bookworm.card import card_all__id_response_text_page_to_scrape_task


def search_text(id):
    return requests.get(f"https://www.gutenberg.org/files/{id}/{id}-0.txt").text


def search_html(id):
    return requests.get(f"https://www.gutenberg.org/cache/epub/{id}/pg{id}-images.html")


parser = argparse.ArgumentParser()


parser.add_argument("id", type=int)


parser.add_argument("--card", action="store_true")
parser.add_argument("--info", action="store_true")
parser.add_argument("--lexdiv", action="store_true")
parser.add_argument("--topics", action="store_true")
parser.add_argument("--entities", action="store_true")
parser.add_argument("--summary", action="store_true")
parser.add_argument("--similar", action="store_true")

args = parser.parse_args()



if args.card:
    Step_liste = ["yes"] * 6
else:
    Step_liste = [
        "yes" if args.info else "",
        "yes" if args.lexdiv else "",
        "yes" if args.topics else "",
        "yes" if args.entities else "",
        "yes" if args.summary else "",
        "yes" if args.similar else "",
    ]


book_id = args.id

text = search_text(book_id)
html = search_html(book_id)

result = card_all__id_response_text_page_to_scrape_task(book_id,text,html,Step_liste)

print(result)