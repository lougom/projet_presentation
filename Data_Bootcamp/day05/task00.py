import pandas as pd

def make_dataframe(path: str):
    data = pd.read_csv(path, sep=';')

   
    clean = data.dropna(subset=["Longitude", "Latitude"])
    
    return clean
