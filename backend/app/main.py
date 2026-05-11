from fastapi import FastAPI 


app = FastAPI()


@app.get("/health") #is a health check enpoint or API 
def health_check():
    return {"status":"ok"}