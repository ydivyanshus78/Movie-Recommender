import os
import pickle
import pandas as pd
import traceback
from flask import Flask, render_template, request, jsonify
# Use the main recommendation function with ML model
from recommendation import get_recommendations
from tmdb_api import get_movie_details, get_actor_details

app = Flask(__name__)

# Load data and models
try:
    print("Loading data from main_data.csv...")
    data = pd.read_csv('main_data.csv')
    print(f"Data loaded successfully. Shape: {data.shape}")

    print("Loading NLP model...")
    with open('nlp_model.pkl', 'rb') as f:
        nlp_model = pickle.load(f)
    print("NLP model loaded successfully.")

    print("Loading transform model...")
    with open('tranform.pkl', 'rb') as f:
        transform = pickle.load(f)
    print("Transform model loaded successfully.")

    # Print column names for debugging
    print(f"Data columns: {data.columns.tolist()}")

    # Check for missing values in key columns
    for col in ['movie_title', 'director_name', 'actor_1_name', 'genres', 'comb']:
        if col in data.columns:
            missing = data[col].isnull().sum()
            print(f"Missing values in {col}: {missing}")
        else:
            print(f"Column {col} not found in data!")

except Exception as e:
    print(f"Error loading data or models: {str(e)}")
    traceback.print_exc()

# TMDB API key
TMDB_API_KEY = "aa0233e4fa8a52a510dc5cbdfea68379"  # You'll need to add your API key here

@app.route('/')
def index():
    # Get a list of all movie titles for the search dropdown
    movie_titles = sorted(data['movie_title'].unique())
    return render_template('index.html', movie_titles=movie_titles)

@app.route('/search_suggestions', methods=['POST'])
def search_suggestions():
    try:
        search_type = request.form.get('search_type', 'title')
        query = request.form.get('query', '').lower()

        if not query or len(query) < 2:
            return jsonify([])

        # Get suggestions based on search type
        if search_type == 'title':
            suggestions = data[data['movie_title'].str.lower().str.contains(query)]['movie_title'].unique().tolist()
        elif search_type == 'actor':
            # Search in all actor columns
            actor_cols = ['actor_1_name', 'actor_2_name', 'actor_3_name']
            suggestions = []
            for col in actor_cols:
                if col in data.columns:
                    matches = data[data[col].str.lower().str.contains(query, na=False)][col].unique().tolist()
                    suggestions.extend(matches)
            suggestions = list(set(suggestions))  # Remove duplicates
        elif search_type == 'director':
            suggestions = data[data['director_name'].str.lower().str.contains(query, na=False)]['director_name'].unique().tolist()
        elif search_type == 'genre':
            # For genres, we need to search within the genre string
            all_genres = data['genres'].dropna().unique().tolist()
            suggestions = [genre for genre in all_genres if query in genre.lower()]
        else:
            suggestions = []

        # Limit to 5 suggestions
        suggestions = sorted(suggestions)[:5]
        return jsonify(suggestions)
    except Exception as e:
        print(f"Error getting suggestions: {str(e)}")
        return jsonify([]), 500

@app.route('/recommend', methods=['POST'])
def recommend():
    try:
        search_type = request.form.get('search_type', 'title')
        search_query = request.form.get('search_query', '')

        if not search_query:
            return jsonify({'error': 'No search query provided'})

        # Get recommendations based on search type and query
        recommendations = get_recommendations(
            search_query,
            search_type,
            data,
            nlp_model,
            transform,
            n=12
        )

        # Enable TMDB API calls to fetch movie details
        for movie in recommendations:
            try:
                details = get_movie_details(movie['title'], TMDB_API_KEY)
                if details:
                    movie.update(details)
            except Exception as e:
                print(f"Error fetching details for {movie['title']}: {str(e)}")
                # Continue with next movie even if this one fails

        return jsonify({'recommendations': recommendations})
    except Exception as e:
        error_traceback = traceback.format_exc()
        print(f"Error in recommendation process: {str(e)}")
        print(f"Traceback: {error_traceback}")
        # Return more detailed error information
        return jsonify({
            'error': f'An error occurred: {str(e)}',
            'traceback': error_traceback
        }), 500

@app.route('/actor/<actor_id>')
def actor_details(actor_id):
    try:
        # Get actor details from TMDB API
        actor_info = get_actor_details(actor_id, TMDB_API_KEY)
        return jsonify(actor_info)
    except Exception as e:
        print(f"Error fetching actor details for ID {actor_id}: {str(e)}")
        return jsonify({'error': f'Failed to fetch actor details: {str(e)}'}), 500

if __name__ == '__main__':
    app.run(debug=True)
