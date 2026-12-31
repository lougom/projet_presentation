import streamlit as st
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

st.title("Dashboard Analyse & Modèle de Prédiction")

st.sidebar.title("Menu")
page = st.sidebar.selectbox("Choisir une question :", [
    "Top 10 produits recommandés",
    "Top 10 produits vendus",
    "Prédiction du réachat"
])
@st.cache_data # je met ca sinon mon pc en PLS 
def load_data():
    orders = pd.read_csv("orders.csv")
    order_products = pd.read_csv("order_products.csv")
    products = pd.read_csv("products.csv")
    aisles = pd.read_csv("aisles.csv")
    departments = pd.read_csv("departments.csv")

    df = order_products.merge(orders, on="order_id")
    df = df.merge(products, on="product_id")
    df = df.merge(aisles, on="aisle_id")
    df = df.merge(departments, on="department_id")

    return df

df = load_data()

if page == "Top 10 produits recommandés":
    st.header("Top 10 produits les plus réachetés")

    top_reordered = df[df["reordered"] == 1] \
        .groupby("product_name")["reordered"] \
        .mean()\
        .sort_values(ascending=False) \
        .head(10)

    fig, ax = plt.subplots(figsize=(10,5))
    sns.barplot(x=top_reordered.values, y=top_reordered.index, ax=ax)
    st.pyplot(fig)

    st.markdown("""Ce graphique présente les 10 produits ayant le taux de réachat le plus élevé.  
                La longueur des barres indique la proportion de commandes où le produit a été racheté.  
                On observe que certains produits atteignent presque 100 % de réachat, signe d’une forte fidélité client""")


elif page == "Top 10 produits vendus":
    st.header("Top 10 produits les plus vendus")

    top_sold = df.groupby("product_name")["order_id"] \
        .count() \
        .sort_values(ascending=False) \
        .head(10)

    fig, ax = plt.subplots(figsize=(10,5))
    sns.barplot(x=top_sold.values, y=top_sold.index, ax=ax)
    st.pyplot(fig)

    st.markdown("""Ce graphique présente les 10 produits les plus vendus dans l’ensemble des commandes.  
La longueur des barres indique le nombre total de fois où chaque produit a été acheté.  
Ce graphique permet d’identifier les produits les plus populaires auprès des clients.
""")

elif page == "Prédiction du réachat":
    st.header("Répartition de la variable cible reordered")

    fig, ax = plt.subplots(figsize=(6,4))
    sns.countplot(data=df, x='reordered', palette='pastel', ax=ax)

    ax.set_title("Répartition de la variable cible reordered")
    ax.set_xlabel("Reordered (0 = première fois, 1 = re-achat)")
    ax.set_ylabel("Nombre de fois")

    st.pyplot(fig)

    st.markdown("""Ce graphique montre que la majorité des lignes de mon dataset, ils correspondent à des produits déjà réachetés (reordered = 1), 
ce qui signifie que les clients ont tendance à recommander des produits qu’ils ont déjà achetés. 
La variable cible est donc légèrement déséquilibrée, avec plus de réachats que de premières commandes.""")

