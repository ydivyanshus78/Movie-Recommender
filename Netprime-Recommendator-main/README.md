# Movie Recommendation System

A web application that recommends movies based on movie titles, actors, directors, or genres, and provides detailed information about movies and actors using the TMDB API.

## Features

- Recommend movies based on movie title, actor name, director name, or genre
- Display movie details including poster, rating, overview, runtime, release year, etc.
- Show cast information for each recommended movie
- View actor/actress biographies in a popup window
- Integration with TMDB API for up-to-date movie information

## Setup Instructions

1. Clone this repository
2. Install the required dependencies:
   ```
   pip install -r requirements.txt
   ```
3. Add your TMDB API key to the `app.py` file:
   ```python
   TMDB_API_KEY = "your_api_key_here"  # Replace with your actual API key
   ```
4. Run the application:
   ```
   python app.py
   ```
5. Open your web browser and navigate to `http://127.0.0.1:5000/`

## Data Files

The application uses the following data files:
- `main_data.csv`: Contains movie information including titles, directors, actors, and genres
- `nlp_model.pkl`: Pre-trained NLP model for movie recommendations
- `tranform.pkl`: Transformation model for feature extraction

## How to Use

1. Select the search type (Movie Title, Actor Name, Director Name, or Genre)
2. Enter your search query
3. Click "Get Recommendations" to see movie recommendations
4. Click on any actor in the cast list to view their biography

## Technologies Used

- Flask: Web framework
- Pandas: Data manipulation
- Scikit-learn: Machine learning for recommendations
- TMDB API: Movie and actor information
- Bootstrap: Frontend styling
