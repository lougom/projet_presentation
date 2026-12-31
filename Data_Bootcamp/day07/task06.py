from task01 import get_html

def count_paragraph_links(url: str)-> int:
    soup = get_html(url)
    https_int = 0
    if soup is None:
        return 0

    paragraphs = soup.find_all("p")
    return (str(paragraphs).count("href="))

    






