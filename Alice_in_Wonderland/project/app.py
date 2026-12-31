import streamlit as st
import requests
from PIL import Image
from io import BytesIO
from bookworm.preprocess import download_book, clean_text
from bookworm.summary import summarize
from bookworm.topics import topics


st.title("Mon application Streamlit")
st.write("Bienvenue choissisez votre livre !")

age = st.slider("Quel est votre âge ?", 0, 100, 25)
st.write(f"Vous avez {age} ans.")

nom = st.text_input("Quel est votre nom ?", "John Doe")
st.write(f"Bonjour, {nom} !")

if "page" not in st.session_state:
    st.session_state.page = 1

def next_page():
    st.session_state.page += 1

# la premiere page
if st.session_state.page == 1:
    st.title("Page 1 : Choix du livre")
    st.write("Bienvenue choisissez votre livre !")

    book_id = st.selectbox("ID du livre :", ["11", "84", "1342", "2701"])
    st.session_state.book_id = book_id

    st.button("Suivant ", on_click=next_page)

# la deuxieme page

elif st.session_state.page == 2:
    st.title("Page 2 : Couverture du livre")

    book_id = st.session_state.book_id
    url = f"https://www.gutenberg.org/cache/epub/{book_id}/pg{book_id}.cover.medium.jpg"

    response = requests.get(url)
    if response.status_code == 200:
        img = Image.open(BytesIO(response.content))
        st.image(img, caption=f"Couverture du livre {book_id}", use_column_width=True)
    else:
        st.error("Pas de couverture disponible.")

    st.button("Suivant ", on_click=next_page)

# la trosieme page

st.header("Résumé du livre")

with st.spinner("Telecharger le livre"):
    text = download_book(f"https://www.gutenberg.org/files/11/11-0.txt") # je telcharge le livre
    clean = clean_text(text)
    summary = summarize(clean)

st.write(summary)

topis = topics(clean)

st.header(" Topics mots les plus fréquents")

for mot, count in topis:
    st.write(f"{mot} :{count}")
  
