from task01 import get_html

def list_all_links(url: str) -> list[str]:
    soup = get_html(url)
    result = []
    if soup is None:
        return[""]
    
    
    for a in soup.find_all("a"):    
        href = a.get("href")         
        if href is not None:         
            result.append(href)

    return result

    






