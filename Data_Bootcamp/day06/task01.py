import json

def display_info() -> None:
    with open("nobels.json", "r", encoding="utf-8") as f:
        data = json.load(f)

    laureates = data.get("laureates", [])

    categories = sorted({
        prize["category"]
        for l in laureates
        for prize in l.get("prizes", [])
        if "category" in prize
    })

    names = sorted({
        f"{l.get('firstname', '')} {l.get('surname', '')}".strip()
        for l in laureates
    })

    countries = sorted({
        (l["bornCountryCode"], l["bornCountry"])
        for l in laureates
        if "bornCountryCode" in l and "bornCountry" in l
    })

    print(categories, names, countries, sep="\n")


