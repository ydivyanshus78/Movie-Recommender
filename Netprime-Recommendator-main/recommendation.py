import numpy as np
import pandas as pd
import traceback
from sklearn.metrics.pairwise import cosine_similarity

def get_recommendations(query, search_type, data, nlp_model, transform, n=10):
    """
    Get movie recommendations based on search query and type

    Parameters:
    -----------
    query : str
        The search query (movie title, actor name, director name, or genre)
    search_type : str
        Type of search ('title', 'actor', 'director', 'genre')
    data : pandas.DataFrame
        The movie dataset
    nlp_model : object
        The NLP model for similarity calculation
    transform : object
        The transform model for feature extraction
    n : int
        Number of recommendations to return

    Returns:
    --------
    list
        List of recommended movies with their details
    """
    try:
        print(f"Recommendation request - Query: '{query}', Type: '{search_type}'")

        # Convert query to lowercase for case-insensitive matching
        query = query.lower()

        # Filter data based on search type
        if search_type == 'title':
            # Find the exact movie or closest match
            filtered_data = data[data['movie_title'].str.lower() == query]
            if filtered_data.empty:
                # If no exact match, find movies that contain the query
                filtered_data = data[data['movie_title'].str.lower().str.contains(query)]
        elif search_type == 'actor':
            # Find movies with the actor in any of the actor columns
            actor_columns = ['actor_1_name', 'actor_2_name', 'actor_3_name']
            mask = data[actor_columns[0]].str.lower().str.contains(query, na=False)
            for col in actor_columns[1:]:
                mask |= data[col].str.lower().str.contains(query, na=False)
            filtered_data = data[mask]
        elif search_type == 'director':
            # Find movies by the director
            filtered_data = data[data['director_name'].str.lower().str.contains(query, na=False)]
        elif search_type == 'genre':
            # Find movies with the specified genre
            filtered_data = data[data['genres'].str.lower().str.contains(query, na=False)]
        else:
            raise ValueError(f"Invalid search type: {search_type}")

        print(f"Found {len(filtered_data)} movies matching the query")

        if filtered_data.empty:
            print("No movies found matching the query")
            return []

        # Special handling for movie title, director, and actor searches
        if search_type == 'title' or search_type == 'director' or search_type == 'actor':
            if search_type == 'title':
                print(f"Special handling for movie title search")

                # Check if we have an exact match
                exact_match = data[data['movie_title'].str.lower() == query]

                if not exact_match.empty:
                    print(f"Found exact match for movie title: {query}")

                    # Get the exact match movie
                    exact_movie = exact_match.iloc[0]

                    # Find similar movies based on director, genre, and actors
                    similar_movies = pd.DataFrame()

                    # Find movies by the same director
                    director = exact_movie['director_name']
                    director_movies = data[data['director_name'] == director]
                    similar_movies = pd.concat([similar_movies, director_movies])

                    # Find movies with similar genres
                    genres = exact_movie['genres']
                    genre_movies = data[data['genres'].str.contains(genres, na=False)]
                    similar_movies = pd.concat([similar_movies, genre_movies])

                    # Find movies with the same actors
                    for actor_col in ['actor_1_name', 'actor_2_name', 'actor_3_name']:
                        actor = exact_movie[actor_col]
                        if pd.notna(actor) and actor != '':
                            actor_movies = data[(data['actor_1_name'] == actor) |
                                               (data['actor_2_name'] == actor) |
                                               (data['actor_3_name'] == actor)]
                            similar_movies = pd.concat([similar_movies, actor_movies])

                    # Remove duplicates and the exact match movie
                    similar_movies = similar_movies.drop_duplicates(subset=['movie_title'])
                    similar_movies = similar_movies[similar_movies['movie_title'] != exact_movie['movie_title']]

                    # Sort by similarity (for now, just use the index as a proxy for similarity)
                    similar_movies = similar_movies.sort_index()

                    # Combine the exact match and similar movies
                    # First, create a DataFrame with just the exact match
                    exact_match_df = pd.DataFrame([exact_movie])

                    # Then concatenate with the similar movies
                    top_movies = pd.concat([exact_match_df, similar_movies.head(n-1)])

                    print(f"Returning exact match plus {len(top_movies)-1} similar movies")
                else:
                    # No exact match, just return the filtered movies
                    print(f"No exact match found, returning filtered movies")
                    top_movies = filtered_data.head(n)

            elif search_type == 'director':
                print(f"Special handling for director search")

                # Get all movies by this director
                director_movies = filtered_data

                if not director_movies.empty:
                    print(f"Found {len(director_movies)} movies by director: {query}")

                    # If we have fewer than n movies by this director, find similar movies
                    if len(director_movies) < n:
                        print(f"Finding additional similar movies based on actors and genres")

                        # Find similar movies based on actors and genres from the director's movies
                        similar_movies = pd.DataFrame()

                        # For each movie by this director
                        for _, movie in director_movies.iterrows():
                            # Find movies with similar genres
                            genres = movie['genres']
                            genre_movies = data[data['genres'].str.contains(genres, na=False)]
                            similar_movies = pd.concat([similar_movies, genre_movies])

                            # Find movies with the same actors
                            for actor_col in ['actor_1_name', 'actor_2_name', 'actor_3_name']:
                                actor = movie[actor_col]
                                if pd.notna(actor) and actor != '':
                                    actor_movies = data[(data['actor_1_name'] == actor) |
                                                       (data['actor_2_name'] == actor) |
                                                       (data['actor_3_name'] == actor)]
                                    similar_movies = pd.concat([similar_movies, actor_movies])

                        # Remove duplicates and the director's movies
                        similar_movies = similar_movies.drop_duplicates(subset=['movie_title'])
                        for _, movie in director_movies.iterrows():
                            similar_movies = similar_movies[similar_movies['movie_title'] != movie['movie_title']]

                        # Sort by similarity (for now, just use the index as a proxy for similarity)
                        similar_movies = similar_movies.sort_index()

                        # Combine the director's movies and similar movies
                        top_movies = pd.concat([director_movies, similar_movies.head(n - len(director_movies))])

                        print(f"Returning {len(director_movies)} director movies plus {len(top_movies) - len(director_movies)} similar movies")
                    else:
                        # We have enough movies by this director
                        top_movies = director_movies.head(n)
                        print(f"Returning {len(top_movies)} movies by this director")
                else:
                    # No movies by this director, just return the filtered movies
                    print(f"No movies found by this director, returning filtered movies")
                    top_movies = filtered_data.head(n)

            elif search_type == 'actor':
                print(f"Special handling for actor search")

                # Get all movies featuring this actor
                actor_movies = filtered_data

                if not actor_movies.empty:
                    print(f"Found {len(actor_movies)} movies featuring actor: {query}")

                    # If we have fewer than n movies featuring this actor, find similar movies
                    if len(actor_movies) < n:
                        print(f"Finding additional similar movies based on directors and genres")

                        # Find similar movies based on directors and genres from the actor's movies
                        similar_movies = pd.DataFrame()

                        # For each movie featuring this actor
                        for _, movie in actor_movies.iterrows():
                            # Find movies by the same director
                            director = movie['director_name']
                            if pd.notna(director) and director != '':
                                director_movies = data[data['director_name'] == director]
                                similar_movies = pd.concat([similar_movies, director_movies])

                            # Find movies with similar genres
                            genres = movie['genres']
                            genre_movies = data[data['genres'].str.contains(genres, na=False)]
                            similar_movies = pd.concat([similar_movies, genre_movies])

                            # Find movies with other actors from this movie
                            for actor_col in ['actor_1_name', 'actor_2_name', 'actor_3_name']:
                                other_actor = movie[actor_col]
                                if pd.notna(other_actor) and other_actor != '' and other_actor.lower() != query.lower():
                                    other_actor_movies = data[(data['actor_1_name'] == other_actor) |
                                                            (data['actor_2_name'] == other_actor) |
                                                            (data['actor_3_name'] == other_actor)]
                                    similar_movies = pd.concat([similar_movies, other_actor_movies])

                        # Remove duplicates and the actor's movies
                        similar_movies = similar_movies.drop_duplicates(subset=['movie_title'])
                        for _, movie in actor_movies.iterrows():
                            similar_movies = similar_movies[similar_movies['movie_title'] != movie['movie_title']]

                        # Sort by similarity (for now, just use the index as a proxy for similarity)
                        similar_movies = similar_movies.sort_index()

                        # Combine the actor's movies and similar movies
                        top_movies = pd.concat([actor_movies, similar_movies.head(n - len(actor_movies))])

                        print(f"Returning {len(actor_movies)} actor movies plus {len(top_movies) - len(actor_movies)} similar movies")
                    else:
                        # We have enough movies featuring this actor
                        top_movies = actor_movies.head(n)
                        print(f"Returning {len(top_movies)} movies featuring this actor")
                else:
                    # No movies featuring this actor, just return the filtered movies
                    print(f"No movies found featuring this actor, returning filtered movies")
                    top_movies = filtered_data.head(n)
            else:
                # No exact match, just return the filtered movies
                print(f"No exact match found, returning filtered movies")
                top_movies = filtered_data.head(n)
        else:
            # For other search types, just return the filtered movies
            print(f"Using simplified recommendation approach for {search_type} search")
            top_movies = filtered_data.head(n)

        print(f"Found {len(top_movies)} movies to recommend")

        # Get the recommended movies
        recommendations = []
        for i, (_, movie) in enumerate(top_movies.iterrows()):

            # No recommendation reason needed

            recommendations.append({
                'title': movie['movie_title'],
                'director': movie['director_name'],
                'actors': [
                    movie['actor_1_name'],
                    movie['actor_2_name'],
                    movie['actor_3_name']
                ],
                'genres': movie['genres'].split(),
                # Use a data URI for the placeholder image instead of via.placeholder.com
                'poster_path': "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22300%22%20height%3D%22450%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20300%20450%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3Cstyle%20type%3D%22text%2Fcss%22%3E%23holder_text%20%7B%20fill%3A%23999%3Bfont-weight%3Anormal%3Bfont-family%3AHelvetica%2C%20monospace%3Bfont-size%3A20pt%20%7D%20%3C%2Fstyle%3E%3C%2Fdefs%3E%3Cg%20id%3D%22holder%22%3E%3Crect%20width%3D%22300%22%20height%3D%22450%22%20fill%3D%22%23E5E5E5%22%3E%3C%2Frect%3E%3Cg%3E%3Ctext%20x%3D%2296.5%22%20y%3D%22225%22%20id%3D%22holder_text%22%3ENo%20Poster%3C%2Ftext%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E",
                'overview': 'No overview available.',
                'release_date': '',
                'runtime': 0,
                'vote_average': 0,
                'vote_count': 0,
                'cast': []
            })

        print(f"Returning {len(recommendations)} recommendations")
        return recommendations

    except Exception as e:
        error_traceback = traceback.format_exc()
        print(f"Error in get_recommendations: {str(e)}")
        print(f"Traceback: {error_traceback}")
        # Return an empty list in case of error
        return []
