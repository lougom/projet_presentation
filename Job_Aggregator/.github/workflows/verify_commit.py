##
## EPITECH PROJECT, 2026
## job_aggregator
## File description:
## verify_commit
##
import sys

def print_log(ret_code:int):
    error_message = [
        "there must be a type section before anything",
        "the type section must be filled with a valid type",
        "you have to put a scope section between ()",
        "the scope must be single (if multiple word use \"-\")",
        "there must be \":\" right after the scope",
        "there muste be a short description of the commit after the scope"
    ]

    for i in range(5):
        if ret_code & (1 << i):
            print(error_message[i])
    
    if ret_code == 0:
        print("no error in commit message")

def verify_commit(commit_message:str):
    ret_code:int = 0

    allowed_type = [
        "feat",
        "fix",
        "perf",
        "docs",
        "style",
        "refactor",
        "test",
        "build"
    ]

    #check the first section len and if its only alphabetical
    try:
        if commit_message[0] == '(':
            ret_code |= 1 << 0
    except:
        pass

    try:
        if len(commit_message.split('(')[0]) not in allowed_type:
            ret_code |= 1 << 1
    except:
        pass
    
    try:
        if commit_message.split()[0].isalpha():
            ret_code |= (1 << 2)
    except:
        pass

    #check the inner ()
    try:
        if len(commit_message.split('()')[1].split("/+ ")) > 1:
            ret_code |= 1 << 3
    except:
        pass

    #check the ':' at the end of the ()
    try:
        if commit_message.split('()')[2][0] != ':':
            ret_code |= 1 << 4
    except:
        pass

    #check if there is the subject at the end
    try:
        if len(commit_message.split(")")) < 2:
            ret_code |= 1 << 5
    except:
        pass

    print_log(ret_code)
    sys.exit(1 if ret_code else 0)

if __name__ == "__main__":
    verify_commit(sys.argv[1])
