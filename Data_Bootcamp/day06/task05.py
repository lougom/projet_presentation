import sqlite3
import json

def insert_laureates(json_file: str, db_name: str) -> None:
    with open(json_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    conn = sqlite3.connect(db_name)
    conn.execute("PRAGMA foreign_keys = ON;")
    cur = conn.cursor()

    for l in data["laureates"]:
        firstname = (l.get("firstname") or "").strip()
        surname   = (l.get("surname") or "").strip()
        full_name = (firstname + " " + surname).strip() or None

        gender = (l.get("gender") or "").strip() or None
        born   = (l.get("born") or "").strip() or None
        died   = (l.get("died") or "").strip() or None

        born_country = l.get("bornCountry")
        died_country = l.get("diedCountry")


        born_country_id = None
        if born_country:
            cur.execute("SELECT id FROM country WHERE name = ?", (born_country,))
            row = cur.fetchone()
            if row:
                born_country_id = row[0]

        died_country_id = None
        if died_country:
            cur.execute("SELECT id FROM country WHERE name = ?", (died_country,))
            row = cur.fetchone()
            if row:
                died_country_id = row[0]


        cur.execute(
            """
            INSERT INTO laureate (name, gender, born, died, bornCountry_id, diedCountry_id)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (full_name, gender, born, died, born_country_id, died_country_id)
        )

    conn.commit()
    conn.close()
