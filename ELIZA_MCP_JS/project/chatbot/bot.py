import ollama
import discord
import os
from dotenv import load_dotenv
load_dotenv ()


# Permission pour le Bot 
intents = discord.Intents.all()

# Application des permissions 
client = discord.Client(intents=intents)



@client.event
async def on_ready ():

    
    print("ok")


Modèle = 'AeroGuide:latest'
Message = []


    
@client.event
async def on_message(message):

    if message.author.bot:
        return
   
    channel = message.channel 

    if message.content  == "init":
        for i in range(len(Message)):Message.pop()

        os.system('cls')
        
        await message.channel.purge(limit = 10000)
    else:
        prompt = message.content
        
        Message.append({"role": "user", "content": prompt})
        
        response = ollama.chat(
                    model=Modèle,
                    messages= Message,
                    
                )
        Message.append({"role": "assistant", "content": response['message']['content']})
        await channel.send(response['message']['content'])
        os.system('cls')
        for a in Message:
            print(a , end="\n\n")

# Le lancement du Bot avec son token 
client.run(str(os.getenv('TOKEN_DOT'))) 

