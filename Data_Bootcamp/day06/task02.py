import sqlite3

def create_database(db_path: str) -> None:
    connection = sqlite3.connect(db_path)


    connection.execute("PRAGMA foreign_keys = ON;")

    cursor = connection.cursor()

    cursor.executescript("""
        DROP TABLE IF EXISTS prize;
        DROP TABLE IF EXISTS laureate;
        DROP TABLE IF EXISTS category;
        DROP TABLE IF EXISTS country;

        CREATE TABLE category (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL
        );

        CREATE TABLE country (
            id INTEGER PRIMARY KEY,
            code TEXT,
            name TEXT
        );

        CREATE TABLE laureate (
            id INTEGER PRIMARY KEY,
            name TEXT,
            gender TEXT,
            born TEXT,
            died TEXT,
            bornCountry_id INTEGER,
            diedCountry_id INTEGER,
            FOREIGN KEY (bornCountry_id) REFERENCES country(id),
            FOREIGN KEY (diedCountry_id) REFERENCES country(id)
        );

        CREATE TABLE prize (
            id INTEGER PRIMARY KEY,
            laureate_id INTEGER,
            category_id INTEGER,
            motivation TEXT,
            year INTEGER,
            affiliation_id INTEGER,
            FOREIGN KEY (laureate_id) REFERENCES laureate(id),
            FOREIGN KEY (category_id) REFERENCES category(id),
            FOREIGN KEY (affiliation_id) REFERENCES country(id)
        );
    """)


    connection.commit()
    connection.close()
