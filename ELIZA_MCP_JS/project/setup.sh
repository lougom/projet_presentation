#!/bin/bash

#. installation of Ollama
echo "In the necessary installation of Ollama."
curl -fsSL https://ollama.com/install.sh | sh
 
./create_new_modele.sh
#. Create the virtual environment
python3 -m venv .venv

#. Enable Environment
source venv/bin/activate

#. Install dependencies (if you already had the requirements.txt)


echo "Virtual environment 'venv' created and activated."
echo "Installing the necessary libraries for you 'pip install -r requirements.txt'"

cd chatbot 

pip install -r requirements.txt

echo "Creating the ( .env ) for you"

touch .env 
echo -n "TOKEN_DOT = Replaced_with_your_Discord_token" > .env

ollama rm AeroGuide:latest

ollama pull gpt-oss:20b-cloud

cd chatbot

ollama create AeroGuide -f ModelFile

echo "Creating the ( .env ) for you"

echo "End of installation ;)"