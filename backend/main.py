from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import pandas as pd
import pickle
import os
import requests
from sklearn.metrics.pairwise import cosine_similarity

load_dotenv()

app = FastAPI(title="Movie Recommendation API")

TMDB_API_KEY = os.getenv("TMDB_API_KEY", "")
TMDB_BASE_URL = "https://api.themoviedb.org/3"
TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500"
TMDB_BACKDROP_BASE_URL = "https://image.tmdb.org/t/p/original"

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_PATH = os.path.join(os.path.dirname(__file__), "data")
MOVIES_DF_PATH = os.path.join(DATA_PATH, "movies_dataframe.pkl")
TFIDF_VECTORIZER_PATH = os.path.join(DATA_PATH, "tfidf_vectorizer.pkl")

try:
    movies_df = pd.read_pickle(MOVIES_DF_PATH)
    with open(TFIDF_VECTORIZER_PATH, 'rb') as f:
        vectorizer = pickle.load(f)
    
    
    
    tfidf_matrix = vectorizer.transform(movies_df['combined_features'])
    
    print(f"Data loaded successfully. Matrix shape: {tfidf_matrix.shape}")
except Exception as e:
    print(f"Error loading data: {e}")
    movies_df = None
    tfidf_matrix = None

def get_movie_metadata(movie_name: str):
    if not TMDB_API_KEY:
        return {"poster_url": None, "backdrop_url": None}
    
    try:
        search_url = f"{TMDB_BASE_URL}/search/multi"
        params = {
            "api_key": TMDB_API_KEY,
            "query": movie_name,
            "page": 1
        }
        response = requests.get(search_url, params=params)
        data = response.json()
        
        if data.get("results"):
            result = data["results"][0]
            return {
                "poster_url": f"{TMDB_IMAGE_BASE_URL}{result.get('poster_path')}" if result.get('poster_path') else None,
                "backdrop_url": f"{TMDB_BACKDROP_BASE_URL}{result.get('backdrop_path')}" if result.get('backdrop_path') else None
            }
    except Exception as e:
        print(f"Error fetching TMDB metadata: {e}")
        
    return {"poster_url": None, "backdrop_url": None}

@app.get("/movies")
async def get_movies():
    if movies_df is None:
        raise HTTPException(status_code=500, detail="Data not loaded")
    return movies_df['MOVIES'].unique().tolist()

@app.get("/recommend/{movie_name}")
async def recommend(movie_name: str):
    if movies_df is None or tfidf_matrix is None:
        raise HTTPException(status_code=500, detail="Data or recommendation model not loaded")
    
    
    matches = movies_df[movies_df['MOVIES'].str.lower() == movie_name.lower()]
    if matches.empty:
        
        matches = movies_df[matches.index[0] if not matches.empty else movies_df['MOVIES'].str.lower().str.contains(movie_name.lower(), na=False)]
        
    if matches.empty:
        raise HTTPException(status_code=404, detail="Movie not found")
    
    idx = matches.index[0]
    
    
    similarity_scores = cosine_similarity(tfidf_matrix[idx], tfidf_matrix).flatten()
    
    
    similar_indices = similarity_scores.argsort()[::-1][1:11]
    
    recommendations = []
    for i in similar_indices:
        movie = movies_df.iloc[i]
        metadata = get_movie_metadata(movie['MOVIES'])
        recommendations.append({
            "title": str(movie['MOVIES']),
            "year": str(movie['YEAR']),
            "genre": str(movie['GENRE']),
            "rating": str(movie['RATING']),
            "description": str(movie['ONE-LINE']),
            "stars": str(movie['STARS']),
            "runtime": str(movie['RunTime']),
            "poster_url": metadata["poster_url"],
            "backdrop_url": metadata["backdrop_url"]
        })
        
    
    searched_movie_metadata = get_movie_metadata(movie_name)
        
    return {
        "recommendations": recommendations,
        "hero_metadata": searched_movie_metadata
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
