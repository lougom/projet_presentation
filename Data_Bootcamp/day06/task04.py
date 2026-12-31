import sqlite3
import json

def insert_countries(json_file: str, db_name: str) -> None:
    with open(json_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    countries = []
    for l in data["laureates"]:
        code = l.get("bornCountryCode")
        name = l.get("bornCountry")
        if code and name:
            countries.append((code, name))

        
        code2 = l.get("diedCountryCode")
        name2 = l.get("diedCountry")
        if code2 and name2:
            countries.append((code2, name2))

    countries = sorted(set(countries)) 

    conn = sqlite3.connect(db_name)
    conn.execute("PRAGMA foreign_keys = ON;")
    cur = conn.cursor()


    for code, name in countries:
        cur.execute(
            "INSERT INTO country (code, name) VALUES (?, ?)",
            (code, name)
        )

    conn.commit()
    conn.close()
