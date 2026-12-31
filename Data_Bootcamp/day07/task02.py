from task01 import get_html

def scrape_title(url: str) -> str:
    soup = get_html(url)

    

    if soup is None:
        return ""
    
    if soup.title is None:
        return ""

    return soup.title.text.strip()

      


