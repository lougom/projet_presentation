import streamlit as st
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import joblib

st.set_page_config(page_title="Instacart Dashboard", layout="wide")

st.title("Analysis Dashboard & Prediction Model")

st.sidebar.title("Menu")
page = st.sidebar.selectbox("Choose a question:", [
    "Use prediction model",
    "Which departments have the highest sales volume?",
    "What is the relationship between day of the week and number of sales?",
    "Which products are the least sold?",
    "Which items do customers put in their cart first?",
    "What other products do users frequently order with chocolate?",
    "What is the average cart size for orders containing bakery products?",
    "What is the proportion of vegetable orders?"
])

@st.cache_data
def load_data():
    orders = pd.read_csv("orders.csv")
    departments = pd.read_csv("departments.csv")
    products = pd.read_csv("products.csv")
    order_products = pd.read_csv("order_products.csv")
    aisles = pd.read_csv("aisles.csv")
    return orders, departments, products, order_products, aisles

orders, departments, products, order_products, aisles = load_data()


# ======================================
# Use prediction model
# ======================================
if page == "Use prediction model":
    st.header("Use prediction model")
    st.write("Enter a user ID to predict when they may return and what they are most likely to buy.")

    @st.cache_resource
    def load_models():
        return joblib.load("modele_delai.joblib"), joblib.load("modele_produits.joblib")

    delay_model, product_model = load_models()

    user_id = st.number_input("User ID", min_value=1, step=1)
    top_n = st.slider("Number of recommended products", min_value=1, max_value=20, value=10)

    if st.button("Predict"):
        user_history = orders[orders["user_id"] == user_id].sort_values("order_number")
        user_products = product_model[product_model["user_id"] == user_id]

        if len(user_history) < 2:
            st.warning("Not enough order history for this user.")
        else:
            user_features = pd.DataFrame([{
                "nb_orders": len(user_history),
                "avg_days_between_orders": user_history["days_since_prior_order"].mean(),
                "last_days_between_orders": user_history["days_since_prior_order"].dropna().iloc[-1] if user_history["days_since_prior_order"].dropna().shape[0] > 0 else 0,
                "avg_order_hour": user_history["order_hour_of_day"].mean(),
                "favorite_day_of_week": user_history["order_dow"].mode().iloc[0] if not user_history["order_dow"].mode().empty else 0,
                "avg_basket_size": user_history["basket_size"].mean() if "basket_size" in user_history.columns else 0
            }]).fillna(0)

            predicted_days = delay_model.predict(user_features)[0]
            st.success(f"Estimated next order in {predicted_days:.1f} days")

            if user_products.empty:
                st.info("No product recommendations found for this user.")
            else:
                recommendations = (
                    user_products
                    .sort_values("times_bought", ascending=False)
                    .head(top_n)[["product_name"]]
                )
                st.subheader("Most likely products")
                st.dataframe(recommendations, use_container_width=True, hide_index=True)


# ======================================
# Which departments have the highest sales volume?
# ======================================
if page == "Which departments have the highest sales volume?":
    st.header("Top 10 departments by sales volume")

    df_merged = order_products.merge(products, on="product_id", how="left") \
                              .merge(departments, on="department_id", how="left")

    top_depts = df_merged["department"].value_counts().head(10).reset_index()
    top_depts.columns = ["department", "count"]

    fig, ax = plt.subplots(figsize=(12, 7))
    sns.set_style("ticks")
    plot = sns.barplot(data=top_depts, x="count", y="department", palette="Blues_r", ax=ax)

    ax.set_title("Top 10 departments by sales volume", fontsize=16, fontweight="bold")
    ax.set_xlabel("Number of products sold")
    ax.set_ylabel("Department")

    for container in plot.containers:
        plot.bar_label(container, fmt="%.0f", padding=5)

    plt.tight_layout()
    st.pyplot(fig)

    st.markdown("""
This chart shows the 10 departments with the highest sales volume.  
The produce department clearly dominates, followed by dairy eggs and snacks.  
Other departments such as bakery, deli, and dry goods pasta have noticeably lower sales volumes.
""")


# ======================================
# What is the relationship between day of the week and number of sales?
# ======================================
if page == "What is the relationship between day of the week and number of sales?":
    st.header("Sales distribution by day of the week")

    days_mapping = {
        0: "Sunday",
        1: "Monday",
        2: "Tuesday",
        3: "Wednesday",
        4: "Thursday",
        5: "Friday",
        6: "Saturday"
    }

    orders_by_day = orders["order_dow"].value_counts().sort_index().reset_index()
    orders_by_day.columns = ["order_dow", "count"]
    orders_by_day["day_name"] = orders_by_day["order_dow"].map(days_mapping)

    fig, ax = plt.subplots(figsize=(10, 6))
    sns.set_style("ticks")
    plot = sns.barplot(data=orders_by_day, x="day_name", y="count", palette="Blues_r", ax=ax)

    ax.set_title("Sales distribution by day of the week", fontsize=16, fontweight="bold")
    ax.set_xlabel("Day of the week")
    ax.set_ylabel("Number of orders")

    for container in plot.containers:
        plot.bar_label(container, fmt="%.0f", padding=3)

    plt.tight_layout()
    st.pyplot(fig)

    st.markdown("""
This chart shows how the number of orders is distributed across the days of the week.  
Sunday and Monday have the highest sales levels, while Wednesday and Thursday are the lowest.  
Overall, sales tend to be slightly stronger at the beginning and end of the week than in the middle.
""")


# ======================================
# Which products are the least sold?
# ======================================
if page == "Which products are the least sold?":
    st.header("Top 10 least sold products")

    product_sales = order_products["product_id"].value_counts().reset_index()
    product_sales.columns = ["product_id", "sales_count"]

    low_sales = pd.merge(
        products[["product_id", "product_name"]],
        product_sales,
        on="product_id",
        how="left"
    )

    low_sales["sales_count"] = low_sales["sales_count"].fillna(0)
    sold_at_least_once = low_sales[low_sales["sales_count"] > 0]
    bottom_10 = sold_at_least_once.sort_values(by="sales_count").head(10)

    fig, ax = plt.subplots(figsize=(10, 6))
    ax.barh(bottom_10["product_name"], bottom_10["sales_count"], color="salmon")
    ax.set_xlabel("Number of sales")
    ax.set_ylabel("Product name")
    ax.set_title("Top 10 least sold products")
    ax.invert_yaxis()

    plt.tight_layout()
    st.pyplot(fig)

    st.markdown("""
This chart displays the 10 least sold products that still recorded at least one purchase.  
It helps identify low-turnover items.  
These results are useful for deciding whether to discount or discontinue such products.
""")


# ======================================
# Which items do customers put in their cart first?
# ======================================
if page == "Which items do customers put in their cart first?":
    st.header("Products most frequently added first to the cart")

    first_products = order_products[order_products["add_to_cart_order"] == 1]
    df_first = first_products.merge(products, on="product_id", how="left")
    top_first = df_first["product_name"].value_counts().head(20)

    fig, ax = plt.subplots(figsize=(12, 6))
    top_first.plot(kind="bar", ax=ax, color="skyblue")

    ax.set_title("Top 20 products most frequently added first to the cart")
    ax.set_xlabel("Product name")
    ax.set_ylabel("Number of times added first")
    plt.xticks(rotation=45, ha="right")

    plt.tight_layout()
    st.pyplot(fig)

    st.markdown("""
This chart shows the products most often added first to the shopping cart.  
Bananas stand out clearly, suggesting that they are a very common staple item.  
The strong presence of fruit and organic products indicates that many carts begin with fresh essentials.
""")


# ======================================
# What other products do users frequently order with chocolate?
# ======================================
if page == "What other products do users frequently order with chocolate?":
    st.header("Products frequently ordered with chocolate")

    product_options = sorted(products["product_name"].dropna().unique().tolist())
    search = st.selectbox(
        "Start typing to find a product:",
        options=product_options,
        index=None,
        placeholder="Ex: Banana"
    )

    if search is None:
        st.info("Type a few letters and select a product.")
        matches = pd.DataFrame()
    else:
        matches = products[products["product_name"] == search]

    if matches.empty:
        st.warning("No product found with this keyword.")
    else:
        target_ids = matches["product_id"].unique()

        orders_with_target = order_products.loc[
            order_products["product_id"].isin(target_ids), "order_id"
        ]

        filtered = order_products[order_products["order_id"].isin(orders_with_target)]
        filtered = filtered[~filtered["product_id"].isin(target_ids)]

        counts = filtered["product_id"].value_counts().head(10).reset_index()
        counts.columns = ["product_id", "count"]
        counts = counts.merge(products[["product_id", "product_name"]], on="product_id")

        if counts.empty:
            st.info("No co-purchased products found for this keyword.")
        else:
            fig, ax = plt.subplots(figsize=(10, 5))
            ax.barh(counts["product_name"], counts["count"], color="plum")
            ax.set_xlabel(f"Number of purchases with {search}")
            ax.set_ylabel("Product")
            ax.set_title(f"Products frequently bought with {search}")
            ax.invert_yaxis()

            plt.tight_layout()
            st.pyplot(fig)

        st.markdown("""
This chart shows the products most frequently purchased together with chocolate.  
Fruits and sweet products appear very often, suggesting dessert or snack-related purchasing behavior.  
Some convenience items also appear, reflecting mixed shopping habits.
""")


# ======================================
# What is the average cart size for orders containing bakery products?
# ======================================
if page == "What is the average cart size for orders containing bakery products?":
    st.header("Average cart size for orders containing bakery products")

    bakery_products = products[products["aisle_id"].isin([8, 93])]["product_id"]

    orders_with_bakery = order_products[
        order_products["product_id"].isin(bakery_products)
    ]["order_id"].unique()

    basket_sizes = order_products.groupby("order_id").size()
    bakery_basket_sizes = basket_sizes.loc[orders_with_bakery]

    average_size = bakery_basket_sizes.mean()
    min_size = bakery_basket_sizes.min()
    max_size = bakery_basket_sizes.max()

    col1, col2, col3 = st.columns(3)
    col1.metric("Average", f"{average_size:.2f}")
    col2.metric("Minimum", f"{min_size}")
    col3.metric("Maximum", f"{max_size}")

    fig, ax = plt.subplots(figsize=(10, 5))
    ax.hist(bakery_basket_sizes, bins=30, edgecolor="black")
    ax.set_title("Distribution of cart sizes containing bakery products")
    ax.set_xlabel("Number of items")
    ax.set_ylabel("Number of orders")

    plt.tight_layout()
    st.pyplot(fig)

    st.markdown(f"""
Orders containing bakery products have an average of **{average_size:.1f} items**.  
The size ranges from **{min_size}** to **{max_size} items**.  
Bakery products therefore appear in both very small and very large shopping baskets.
""")


# ======================================
# What is the proportion of vegetable orders?
# ======================================
if page == "What is the proportion of vegetable orders?":
    st.header("Proportion of orders containing vegetables")

    total_orders = order_products["order_id"].nunique()

    vegetable_products = products[products["aisle_id"].isin([18, 81, 83, 123])]["product_id"]

    orders_with_vegetables = order_products[
        order_products["product_id"].isin(vegetable_products)
    ]["order_id"].nunique()

    percentage = (orders_with_vegetables / total_orders) * 100

    st.metric("Orders containing vegetables", f"{percentage:.2f}%")

    fig, ax = plt.subplots(figsize=(5, 5))
    ax.pie(
        [orders_with_vegetables, total_orders - orders_with_vegetables],
        labels=["With vegetables", "Without vegetables"],
        autopct="%1.1f%%",
        startangle=90
    )
    ax.set_title("Share of orders containing vegetables")

    st.pyplot(fig)

    st.markdown(f"""
**{percentage:.2f}%** of orders contain vegetables or plant-based products.  
This highlights the strong presence of fresh food in customer baskets.  
Consumers therefore seem to regularly include plant-based items in their shopping habits.
""")
