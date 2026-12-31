def get_towns(df, department: str | None = None) -> list[dict]:

    df.columns = df.columns.str.strip()

    df["Code INSEE de la commune"] = (
        df["Code INSEE de la commune"]
        .astype(str)
        .str.strip()
    )

    if department is not None:
        df = df.loc[
            df["Code INSEE du département"].astype(str) == str(department)]

        if df.empty:
            return []

    df = df.drop_duplicates(subset=["Code INSEE de la commune"])

    df = df.sort_values(
        by="Code INSEE de la commune",
        ascending=True
    )

    return [
        {"name": row["Nom de la commune"], "insee_code": row["Code INSEE de la commune"]}
        for _, row in df.iterrows()
    ]
