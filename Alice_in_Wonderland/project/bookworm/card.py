from . import entities
from . import info 
from . import lexdiv  
from . import similarity 
from . import summary 
from . import topics 

def card_all__id_response_text_page_to_scrape_task (id , response_text , page_to_scrape, task):
    dic ={}
    try :
        if task[0] =="yes":
            dic["info"] = info.info(id)
    except:
        pass
    
    try:
        if task[1] =="yes":
            dic["lexdiv"] = lexdiv.lexical_diversity(response_text)
    except:
        pass

    try:
        if task[2] =="yes":
            dic["topics"] = topics.topics(page_to_scrape)
    except:
        pass

    try:
        if task[3] =="yes":
            dic["entities"] = entities.extract_entities(response_text)
    except:
        pass
    
    try:
        if task[4] =="yes":
            dic["summary"] = summary.summarize(response_text)
    except:
        pass
    
    try:
        if task[5] =="yes":
            dic["similarity"] = similarity.similar(id , response_text)
    except:
        pass

    return dic
    
 
 
     