import sqlite3
import json

def insert_categories(json_file: str, db_name: str) -> None:
    with open(json_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    categories = []
    for l in data["laureates"]:
        for p in l.get("prizes", []):
            cat = p.get("category")
            if cat:
                categories.append(cat)

    categories = sorted(set(categories))

    conn = sqlite3.connect(db_name)
    conn.execute("PRAGMA foreign_keys = ON;")
    cur = conn.cursor()


    for name in categories:
        cur.execute("INSERT INTO category (name) VALUES (?)", (name,))  

    conn.commit()
    conn.close()
