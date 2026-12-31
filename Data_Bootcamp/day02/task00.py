def multiply(a, b):
 return a * b

def multiply2(x):
 return x * 2
 
def multiply10(x):
 return x*10
 
def getSecondMax(numbers):
    distinct = sorted(set(numbers),reverse=True)
    if len(distinct) < 2:
      raise ValueError ("List must have at least 2 elements")
    return(numbers[1])