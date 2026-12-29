import ollama
import json
import subprocess

MODEL_TEST = "granite3.1-moe:3b"      # modèle de base
CANDIDAT = "granite3.1-moe:3b_2.0"        # nom du modèle reconstruit à chaque configuration


def modelfile(config):
    # Construit le texte du Modelfile à partir de la configuration proposée
    lines = [f"FROM {MODEL_TEST}"]
    for nom, valeur in config["options"].items():
        lines.append(f"PARAMETER {nom} {valeur}")
    for m in config.get("examples", []):
        lines.append(f"MESSAGE {m['role']} {json.dumps(m['content'], ensure_ascii=False)}")
    if config.get("template"):
        lines.append('TEMPLATE """' + config["template"] + '"""')
    lines.append('SYSTEM """' + config["system_prompt"] + '"""')
    return "\n".join(lines) + "\n"


def preparer(config):
    # Écrit le Modelfile du candidat puis appelle la commande "ollama create"
    fichier = "Modelfile_candidat"
    with open(fichier, "w", encoding="utf-8") as f:
        f.write(modelfile(config))

    res = subprocess.run(
        ["ollama", "create", CANDIDAT, "-f", fichier],
        capture_output=True, text=True,
    )
    if res.returncode != 0:
        raise RuntimeError(res.stderr.strip() or "ollama create a échoué")
    return CANDIDAT
def repondre(nom_modele, question):
    try:
        r = ollama.chat(
            model=nom_modele,
            messages=[{'role': 'user', 'content': question}],
        )
    except ollama.ResponseError as e:
        # Le serveur refuse la requête : réponse vide, notée 0, le script continue
        print(f"\n[ERREUR SERVEUR] {e}")
        return ""
    return (r['message'].get('content') or '').strip()