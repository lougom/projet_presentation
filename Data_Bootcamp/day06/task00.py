import json

def load_json(filepath: str)-> dict:
    f = open(filepath, 'r')

    raw = f.read()

    print(raw[:100])

    data = json.loads(raw)
    
    return data
    