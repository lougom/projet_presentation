def get_departments(df) -> list[str]:

    df.columns = df.columns.str.strip()

    departments = (
        df["Code INSEE du département"]
        .astype(str)
        .str.strip()
        .drop_duplicates()
        .sort_values()
    )

    return departments.tolist()