def get_department_prices(df):

    df.columns = df.columns.str.strip()

    df["Valeur foncière"] = (
        df["Valeur foncière"]
        .astype(str)
        .str.replace(",", ".", regex=False)
        .astype(float)
    )

    grouped = (
        df.groupby("Code INSEE du département")["Valeur foncière"]
        .mean()
        .sort_index()
    )

    return {
        str(dept): float(price)
        for dept, price in grouped.items()
    }
