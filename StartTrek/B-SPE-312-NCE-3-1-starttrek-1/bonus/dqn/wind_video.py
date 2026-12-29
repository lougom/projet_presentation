"""Bonus : comparer le DQN avec et sans vent. Usage : python bonus/dqn/wind_video.py dqn_final.pth"""
import os
import sys
import numpy as np
import torch
import torch.nn as nn
import gymnasium as gym
import matplotlib
matplotlib.use("Agg")  # pas de fenêtre : on fabrique seulement des fichiers vidéo
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation, PillowWriter


# le même réseau que dans dqn.ipynb : il faut la même "boîte" pour y remettre les poids
class QNetwork(nn.Module):
    def __init__(self, state_dim=8, n_actions=4, hidden=64):
        super().__init__()
        self.net = nn.Sequential(nn.Linear(state_dim, hidden), nn.ReLU(),
                                 nn.Linear(hidden, hidden), nn.ReLU(),
                                 nn.Linear(hidden, n_actions))

    def forward(self, x):
        return self.net(x)


# joue un épisode complet et renvoie son score
# si on lui donne une liste "frames", elle y range chaque image avec le score du moment
def play(env, net, seed, frames=None):
    state, _ = env.reset(seed=seed)
    done, total = False, 0.0
    while not done:
        # l'agent prend toujours la meilleure action (aucune action au hasard)
        with torch.no_grad():
            action = int(net(torch.tensor(state).unsqueeze(0)).argmax())
        state, reward, terminated, truncated, _ = env.step(action)
        total += reward
        done = terminated or truncated
        if frames is not None:
            frames.append((env.render(), total))
    return total


# on recrée le réseau, puis on charge les poids entraînés dedans
net = QNetwork()
net.load_state_dict(torch.load(sys.argv[1] if len(sys.argv) > 1 else "dqn_final.pth", map_location="cpu"))
net.eval()

# le dossier des vidéos doit exister avant d'y enregistrer
os.makedirs("bonus/dqn", exist_ok=True)

# deux tours : d'abord sans vent, puis avec vent
for wind in (False, True):
    label = "avec vent" if wind else "sans vent"

    # 1) le score : 100 épisodes, toujours sur les mêmes terrains (graines 50 000 à 50 099)
    env = gym.make("LunarLander-v3", enable_wind=wind)
    mean_100 = np.mean([play(env, net, 50_000 + i) for i in range(100)])
    print(f"{label} : moyenne {mean_100:.1f} sur 100 épisodes")

    # 2) la vidéo : on rejoue le premier terrain en gardant les images
    env = gym.make("LunarLander-v3", enable_wind=wind, render_mode="rgb_array")
    frames = []
    play(env, net, 50_000, frames)

    # une image vide de la taille du jeu, sans axes, avec une zone de texte en haut
    fig = plt.figure(figsize=(6, 4), dpi=100)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.axis("off")
    image = ax.imshow(frames[0][0])
    text = ax.text(10, 25, "", color="white", fontsize=11,
                   bbox=dict(facecolor="black", alpha=0.6, edgecolor="none"))

    # pour chaque image de la vidéo : on change le dessin et le texte affiché
    def update(i):
        image.set_data(frames[i][0])
        text.set_text(f"DQN {label}  |  score de l'épisode : {frames[i][1]:.0f}  |  moyenne sur 100 : {mean_100:.1f}")

    # on garde une image sur deux (fichier plus léger) et on enregistre le GIF
    name = f"bonus/dqn/{'avec' if wind else 'sans'}_vent.gif"
    FuncAnimation(fig, update, frames=range(0, len(frames), 2)).save(name, writer=PillowWriter(fps=25))
    plt.close(fig)
    print(f"vidéo : {name}")