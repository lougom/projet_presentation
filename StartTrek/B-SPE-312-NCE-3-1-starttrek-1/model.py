#!/usr/bin/env python3
"""Évaluation d'un agent Lunar Lander entraîné (DQN ou PPO).

Utilisation : python model.py ALGO MODEL [EPISODES]
"""

import os
import sys

# texte de l'aide (-h), recopié tel quel depuis le sujet
USAGE = """USAGE
    python model.py ALGO MODEL [EPISODES]

DESCRIPTION
    ALGO         algorithm of the saved model: dqn or ppo
    MODEL        path to the saved model file
    EPISODES     number of episodes to run (default: 1)"""


def error(message):
    # les erreurs vont sur la sortie d'erreur, avec le code 84
    print(f"Erreur : {message}", file=sys.stderr)
    sys.exit(84)


# --------------------------------------------------------------------------- #
#                         lecture des arguments                               #
# --------------------------------------------------------------------------- #

def parse_args(argv):
    # -h ou --help : on affiche l'aide et on quitte normalement
    if len(argv) == 2 and argv[1] in ("-h", "--help"):
        print(USAGE)
        sys.exit(0)

    # il faut 2 ou 3 arguments : ALGO MODEL [EPISODES]
    if len(argv) not in (3, 4):
        print(USAGE, file=sys.stderr)
        error("mauvais nombre d'arguments")

    # l'algorithme : dqn ou ppo (majuscules acceptées)
    algo = argv[1].lower()
    if algo not in ("dqn", "ppo"):
        error(f"algorithme inconnu '{argv[1]}' (attendu : dqn ou ppo)")

    # le fichier du modèle doit exister
    model_path = argv[2]
    if not os.path.isfile(model_path):
        error(f"fichier de modèle '{model_path}' introuvable")

    # le nombre d'épisodes : 1 par défaut, sinon un entier positif
    episodes = 1
    if len(argv) == 4:
        try:
            episodes = int(argv[3])
        except ValueError:
            error(f"EPISODES doit être un entier, reçu '{argv[3]}'")
        if episodes < 1:
            error("EPISODES doit valoir au moins 1")

    return algo, model_path, episodes


algo, model_path, n_episodes = parse_args(sys.argv)

# imports lourds seulement après la vérification des arguments (-h reste rapide)
try:
    import torch
    import torch.nn as nn
    import gymnasium as gym
except ImportError as e:
    error(f"bibliothèque manquante : {e.name}")


# --------------------------------------------------------------------------- #
#                 réseaux (copiés depuis les notebooks)                       #
# --------------------------------------------------------------------------- #

# copié depuis dqn.ipynb
class QNetwork(nn.Module):
    def __init__(self, state_dim, n_actions, hidden=64):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(state_dim, hidden),   # 8 → 64
            nn.ReLU(),
            nn.Linear(hidden, hidden),      # 64 → 64
            nn.ReLU(),
            nn.Linear(hidden, n_actions),   # 64 → 4
        )

    def forward(self, x):
        return self.net(x)


# copié depuis ppo.ipynb (seules les parties utiles à l'évaluation)
class ActorCritic(nn.Module):
    def __init__(self, state_dimension, action_dimension, hidden_sizes=(128, 128), activation_name="Tanh"):
        super().__init__()
        activation_class = getattr(nn, activation_name)
        layers = []
        input_dim = int(state_dimension)
        for hidden_dim in hidden_sizes:
            layers.extend([nn.Linear(input_dim, hidden_dim), activation_class()])
            input_dim = hidden_dim

        self.shared_network = nn.Sequential(*layers)
        self.actor = nn.Linear(input_dim, int(action_dimension))
        self.critic = nn.Linear(input_dim, 1)

    def forward(self, state):
        features = self.shared_network(state)
        # seuls les scores (logits) de l'acteur servent à choisir l'action
        return self.actor(features)


# --------------------------------------------------------------------------- #
#                         chargement du modèle                                #
# --------------------------------------------------------------------------- #

def read_file(path):
    try:
        # chargement sûr : seulement des tenseurs et des types simples
        return torch.load(path, map_location="cpu", weights_only=True)
    except Exception:
        pass
    try:
        # le checkpoint PPO peut contenir d'autres objets Python
        return torch.load(path, map_location="cpu", weights_only=False)
    except Exception:
        error(f"'{path}' n'est pas un fichier de modèle PyTorch valide")


def load_model(algo, path, state_dim, n_actions):
    content = read_file(path)
    if not isinstance(content, dict):
        error(f"'{path}' ne contient pas de poids de réseau")

    try:
        if algo == "dqn":
            # dqn.ipynb sauvegarde directement les poids (state_dict)
            net = QNetwork(state_dim, n_actions)
            net.load_state_dict(content)
        else:
            # ppo.ipynb sauvegarde un checkpoint : poids + description du réseau
            # (ces noms de clés sont ceux du notebook PPO : il ne faut pas les traduire)
            net = ActorCritic(
                content["state_dimension"],
                content["action_dimension"],
                content["hidden_sizes"],
                content["activation"],
            )
            net.load_state_dict(content["model_state_dict"])
    except (KeyError, RuntimeError, TypeError, AttributeError):
        error(f"'{path}' n'est pas un modèle {algo.upper()} sauvegardé par nos notebooks")

    # mode évaluation : le réseau ne fait que décider
    net.eval()
    return net


# --------------------------------------------------------------------------- #
#                         épisodes affichés                                    #
# --------------------------------------------------------------------------- #

def choose_action(net, state):
    # aucune exploration : on prend toujours l'action la mieux notée
    # (Q-valeur la plus haute pour le DQN, action la plus probable pour le PPO)
    with torch.no_grad():
        s = torch.tensor(state, dtype=torch.float32).unsqueeze(0)
        return int(net(s).argmax(dim=1).item())


def main():
    # environnement avec fenêtre d'affichage
    try:
        env = gym.make("LunarLander-v3", render_mode="human")
    except Exception as e:
        error(f"impossible de créer l'environnement : {e}")

    state_dim = env.observation_space.shape[0]
    n_actions = env.action_space.n
    net = load_model(algo, model_path, state_dim, n_actions)

    scores = []
    try:
        for episode in range(1, n_episodes + 1):
            state, _ = env.reset()
            done = False
            total = 0.0
            # un épisode : l'agent joue jusqu'à l'atterrissage, le crash ou la limite de pas
            while not done:
                action = choose_action(net, state)
                state, reward, terminated, truncated, _ = env.step(action)
                total += reward
                done = terminated or truncated
            scores.append(total)
            print(f"Épisode {episode} : score {total:.2f}")
    except KeyboardInterrupt:
        print("\nInterrompu par l'utilisateur")
    finally:
        env.close()

    # moyenne seulement s'il y a plusieurs épisodes
    if len(scores) > 1:
        print(f"Score moyen sur {len(scores)} épisodes : {sum(scores) / len(scores):.2f}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except SystemExit:
        raise
    except Exception as e:
        # toute erreur imprévue sort aussi avec le code 84
        error(str(e))