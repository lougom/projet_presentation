from task01 import get_html

def scrape_paragraph(url: str) -> str:
    soup = get_html(url)

    if soup is None:
        return ""

    paragraphs = soup.find_all("p")

   
    for p in paragraphs:                 
        if p.get_text(strip=True):
            return f"{p}"
        
    return f""