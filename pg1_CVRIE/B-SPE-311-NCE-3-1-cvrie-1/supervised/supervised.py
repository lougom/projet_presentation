#!/usr/bin/env python3
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, Dataset
from torchvision import transforms
from PIL import Image
import sys
import os
import argparse
import random
import gc
from tqdm import tqdm
import time
import shutil
import kagglehub


# ============================================================================ #
#                           Téléchargement du Dataset                          #
# ============================================================================ #
dataset_handle = "ninadaithal/imagesoasis"

extension_fichier = '.jpg', '.jpeg', '.png', '.bmp', '.tif', '.tiff' 
def verify_images_presence(path):
    if not os.path.exists(path):
        return False
    
    all_items = os.listdir(path)
    subfolders = []
    
    for item in all_items:
        full_item_path = os.path.join(path, item)
        if os.path.isdir(full_item_path):
            subfolders.append(item)
    
    if not subfolders:
        return False
    
    total_images_found = 0
    
    for folder in subfolders:
        folder_path = os.path.join(path, folder)
        files_in_folder = os.listdir(folder_path)
        
        for file in files_in_folder:
            file_lower = file.lower()
            if file_lower.endswith((extension_fichier)):
                total_images_found = total_images_found + 1
    
    if total_images_found > 0:
        print("Vérification réussie : " + str(total_images_found) + " images détectées.")
        return True
            
    return False

if verify_images_presence("./Data"):
    pass
else:
    print("Dataset a enregistré")

    temp_path = kagglehub.dataset_download(dataset_handle)
    print(temp_path)
    # 4. Copier les fichiers du cache vers le dossier du projet
    try:
        # shutil.copytree copie tout le dossier et son contenu
        # dirs_exist_ok=True permet de ne pas planter si le dossier existe déjà
        shutil.copytree(temp_path, "./", dirs_exist_ok=True)
        # L'arrêt de 1 seconde est là pour éviter le crash du programme.
        time.sleep(1)
    except Exception as e:
        print(f"❌ Erreur lors de la copie : {e}")



# ==============================================================================
# GESTION DE LA MÉMOIRE (Nettoyage RAM/GPU)
# ==============================================================================
def nettoyage_ram():
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()

# ==============================================================================
# ARCHITECTURE DU MODÈLE (Version v2 - 3 classes)
# ==============================================================================
class MedicalCNN(nn.Module):
    def __init__(self):
        super(MedicalCNN, self).__init__()
        self.pipeline = nn.Sequential(
            nn.Conv2d(3, 16, kernel_size=3, stride=1, padding=1),
            nn.BatchNorm2d(16),
            nn.ReLU(),
            nn.MaxPool2d(2, 2),

            nn.Conv2d(16, 32, kernel_size=3, stride=1, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(),
            nn.MaxPool2d(2, 2),

            nn.Conv2d(32, 128, kernel_size=3, stride=1, padding=1),
            nn.BatchNorm2d(128),
            nn.ReLU(),
            nn.MaxPool2d(2, 2),

            nn.AdaptiveAvgPool2d(1), 
            nn.Flatten(), 

            nn.Linear(128, 32*32*32),
            nn.ReLU(),

            nn.Dropout(0.3),
            nn.Linear(32*32*32, 1200),
            nn.ReLU(),

            nn.Dropout(0.3),
            nn.Linear(1200, 32),
            nn.ReLU(),
            nn.Linear(32, 3) # 3 classes : On a omis "Moderate Dementia"
        )

    def forward(self, x):
        return self.pipeline(x)

# ==============================================================================
# CHARGEMENT DES DONNÉES EN RAM
# ==============================================================================
class PatientDataset(Dataset):
    def __init__(self, data_dict, transform=None):
        self.transform = transform
        self.images_cache = [] 
        self.labels = []
        
        sorted_classes = sorted(data_dict.keys())
        self.class_to_idx = {cls_name: i for i, cls_name in enumerate(sorted_classes)}

        for cls_name, paths in tqdm(data_dict.items(), desc="Chargement RAM"):
            for p in paths:
                try:
                    image = Image.open(p).convert("RGB")
                    if self.transform:
                        image = self.transform(image)
                    self.images_cache.append(image) 
                    self.labels.append(self.class_to_idx[cls_name])
                except Exception as e:
                    print(f"Erreur image {p}: {e}", file=sys.stderr)
        
    def __len__(self):
        return len(self.images_cache)

    def __getitem__(self, idx):
        return self.images_cache[idx], self.labels[idx]

def prepare_data(root_path, max_patients=21):
    # Structure : { "Classe": { "Patient_ID": [liste_images] } }
    data_dict = {}
    ignored_class = "Moderate Dementia"
    
    for folder in os.listdir(root_path):
        if folder == ignored_class: continue
        folder_path = os.path.join(root_path, folder)
        if not os.path.isdir(folder_path): continue

        all_images = [os.path.join(folder_path, f) for f in os.listdir(folder_path) 
                      if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
        
        class_patients = {}
        for img in all_images:
            p_id = "_".join(os.path.basename(img).split("_")[:2])
            if p_id not in class_patients:
                if len(class_patients) < max_patients:
                    class_patients[p_id] = []
                else: continue
            class_patients[p_id].append(img)
        
        data_dict[folder] = class_patients # On garde le dictionnaire {p_id: [imgs]}
    
    return data_dict


# ==============================================================================
# FONCTION D'ENTRAÎNEMENT
# ==============================================================================
def train_model(data_path, model_save_path, epochs=200):
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Entraînement sur : {device}")

    # Préparation des données
    data_dict = prepare_data(data_path)
    
    train_data, test_data = {}, {}
    
    for cls, patients_dict in data_dict.items():
        # On récupère la liste des IDs de patients pour cette classe
        patient_ids = list(patients_dict.keys())
        random.shuffle(patient_ids)
        
        # Split des IDs de patients (80% train, 20% test)
        split_idx = int(len(patient_ids) * 0.8)
        train_pids = patient_ids[:split_idx]
        test_pids = patient_ids[split_idx:]
        
        # On regroupe les images en fonction des IDs choisis
        train_data[cls] = []
        for pid in train_pids:
            train_data[cls].extend(patients_dict[pid])
            
        test_data[cls] = []
        for pid in test_pids:
            test_data[cls].extend(patients_dict[pid])

    # Transforms
    my_transforms = transforms.Compose([
        transforms.Resize((128, 128)),
        transforms.Grayscale(num_output_channels=3),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])

    # Chargement en RAM
    train_dataset = PatientDataset(train_data, transform=my_transforms)
    test_dataset = PatientDataset(test_data, transform=my_transforms)
    train_loader = DataLoader(train_dataset, batch_size=32, shuffle=True)
    test_loader = DataLoader(test_dataset, batch_size=32, shuffle=False)

    model = MedicalCNN().to(device)
    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.parameters(), lr=0.0003)

    best_acc = 0.0
    for epoch in range(epochs):
        model.train()
        for images, labels in tqdm(train_loader, desc=f"Epoch {epoch+1}/{epochs}"):
            images, labels = images.to(device), labels.to(device)
            optimizer.zero_grad()
            loss = criterion(model(images), labels)
            loss.backward()
            optimizer.step()

        # Validation
        model.eval()
        correct, total = 0, 0
        with torch.no_grad():
            for images, labels in test_loader:
                images, labels = images.to(device), labels.to(device)
                outputs = model(images)
                _, predicted = torch.max(outputs.data, 1)
                total += labels.size(0)
                correct += (predicted == labels).sum().item()
        
        acc = 100 * correct / total
        print(f"Accuracy Epoch {epoch+1}: {acc:.2f}%")
        if acc > best_acc:
            best_acc = acc
            torch.save({
                'state_dict': model.state_dict(),
                'sorted_classes': sorted(data_dict.keys()),
                'best_accuracy': acc
            }, model_save_path)

    print(f"Entraînement terminé. Meilleure précision : {best_acc:.2f}%")

# ==============================================================================
# MAIN (L'INTERRUPTEUR)
# ==============================================================================
def main():
    parser = argparse.ArgumentParser(description="CVRIE Supervised Tool")
    parser.add_argument("--train", action="store_true", help="Lancer l'entraînement")
    parser.add_argument("--data_path", type=str, default="./Data", help="Chemin vers le dossier Data")
    parser.add_argument("--model_path", type=str, default="medical_model.pth", help="Chemin du fichier .pth")
    parser.add_argument("--image", type=str, help="Image à prédire")
    
    args = parser.parse_args()

    try:
        if args.train:
            # ==- MODE ENTRAÎNEMENT ==-
            nettoyage_ram()
            train_model(args.data_path, args.model_path)
        
        elif args.image:
            # ==- MODE PRÉDICTION ==-
            if not os.path.exists(args.model_path):
                print(f"Erreur: Modèle {args.model_path} introuvable.", file=sys.stderr)
                sys.exit(84)
            
            device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
            checkpoint = torch.load(args.model_path, map_location=device)
            model = MedicalCNN().to(device)
            model.load_state_dict(checkpoint['state_dict'])
            classes = checkpoint['sorted_classes']
            
            my_transforms = transforms.Compose([
                transforms.Resize((128, 128)),
                transforms.Grayscale(num_output_channels=3),
                transforms.ToTensor(),
                transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
            ])
            
            img = Image.open(args.image).convert("RGB")
            img_t = my_transforms(img).unsqueeze(0).to(device)
            model.eval()
            with torch.no_grad():
                output = model(img_t)
                probabilities = torch.nn.functional.softmax(output, dim=1)
                conf, pred = torch.max(probabilities, 1)
            confidence_score = conf.item() * 100
            label = classes[pred.item()]

            result = {
                "Non Demented": "n'est pas atteint d'Alzheimer.",

                "Very mild Dementia": "est atteint d'un stade léger d'Alzheimer.",

                "Mild Dementia": "est atteint d'un stade modéré d'Alzheimer"
            }

            print(f" Ce cerveau {result.get(label , 0)} \n Avec un score de confiance de {round(confidence_score , 2)}%")
        
        else:
            print("Erreur: Utilisez --train ou --image", file=sys.stderr)
            sys.exit(84)

    except Exception as e:
        print(f"Erreur critique : {e}", file=sys.stderr)
        sys.exit(84)

    sys.exit(0)

if __name__ == "__main__":
    main()
