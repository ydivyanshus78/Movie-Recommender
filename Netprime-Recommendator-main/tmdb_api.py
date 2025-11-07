import requests

def get_movie_details(title, api_key):
    """
    Get movie details from TMDB API

    Parameters:
    -----------
    title : str
        Movie title to search for
    api_key : str
        TMDB API key

    Returns:
    --------
    dict
        Movie details including poster, rating, overview, etc.
    """
    # Search for the movie
    search_url = f"https://api.themoviedb.org/3/search/movie?api_key={api_key}&query={title}"
    response = requests.get(search_url)

    if response.status_code != 200:
        return None

    search_results = response.json()

    if not search_results['results']:
        return None

    # Get the first result (most relevant)
    movie_id = search_results['results'][0]['id']

    # Get detailed movie information
    details_url = f"https://api.themoviedb.org/3/movie/{movie_id}?api_key={api_key}&append_to_response=credits"
    response = requests.get(details_url)

    if response.status_code != 200:
        return None

    movie_data = response.json()

    # Data URI for placeholder images
    PLACEHOLDER_POSTER = "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22300%22%20height%3D%22450%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20300%20450%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3Cstyle%20type%3D%22text%2Fcss%22%3E%23holder_text%20%7B%20fill%3A%23999%3Bfont-weight%3Anormal%3Bfont-family%3AHelvetica%2C%20monospace%3Bfont-size%3A20pt%20%7D%20%3C%2Fstyle%3E%3C%2Fdefs%3E%3Cg%20id%3D%22holder%22%3E%3Crect%20width%3D%22300%22%20height%3D%22450%22%20fill%3D%22%23E5E5E5%22%3E%3C%2Frect%3E%3Cg%3E%3Ctext%20x%3D%2296.5%22%20y%3D%22225%22%20id%3D%22holder_text%22%3ENo%20Poster%3C%2Ftext%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E"

    # Extract relevant information
    movie_details = {
        'tmdb_id': movie_data['id'],
        'poster_path': f"https://image.tmdb.org/t/p/w500{movie_data.get('poster_path', '')}" if movie_data.get('poster_path') else PLACEHOLDER_POSTER,
        'backdrop_path': f"https://image.tmdb.org/t/p/original{movie_data.get('backdrop_path', '')}" if movie_data.get('backdrop_path') else "",
        'overview': movie_data.get('overview', ''),
        'release_date': movie_data.get('release_date', ''),
        'runtime': movie_data.get('runtime', 0),
        'vote_average': movie_data.get('vote_average', 0),
        'vote_count': movie_data.get('vote_count', 0),
        'cast': []
    }

    # Extract cast information
    if 'credits' in movie_data and 'cast' in movie_data['credits']:
        for actor in movie_data['credits']['cast'][:10]:  # Limit to top 10 cast members
            movie_details['cast'].append({
                'id': actor['id'],
                'name': actor['name'],
                'character': actor['character'],
                'profile_path': f"https://image.tmdb.org/t/p/w200{actor.get('profile_path', '')}" if actor.get('profile_path') else PLACEHOLDER_POSTER
            })

    return movie_details

def get_actor_details(actor_id, api_key):
    """
    Get actor details from TMDB API

    Parameters:
    -----------
    actor_id : str
        TMDB actor ID
    api_key : str
        TMDB API key

    Returns:
    --------
    dict
        Actor details including biography, birthday, etc.
    """
    url = f"https://api.themoviedb.org/3/person/{actor_id}?api_key={api_key}"
    response = requests.get(url)

    if response.status_code != 200:
        return {'error': 'Failed to fetch actor details'}

    actor_data = response.json()

    # Data URI for placeholder images
    PLACEHOLDER_PROFILE = "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22300%22%20height%3D%22450%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20300%20450%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3Cstyle%20type%3D%22text%2Fcss%22%3E%23holder_text%20%7B%20fill%3A%23999%3Bfont-weight%3Anormal%3Bfont-family%3AHelvetica%2C%20monospace%3Bfont-size%3A20pt%20%7D%20%3C%2Fstyle%3E%3C%2Fdefs%3E%3Cg%20id%3D%22holder%22%3E%3Crect%20width%3D%22300%22%20height%3D%22450%22%20fill%3D%22%23E5E5E5%22%3E%3C%2Frect%3E%3Cg%3E%3Ctext%20x%3D%2296.5%22%20y%3D%22225%22%20id%3D%22holder_text%22%3ENo%20Image%3C%2Ftext%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E"

    # Extract relevant information
    actor_details = {
        'id': actor_data['id'],
        'name': actor_data.get('name', ''),
        'biography': actor_data.get('biography', ''),
        'birthday': actor_data.get('birthday', ''),
        'place_of_birth': actor_data.get('place_of_birth', ''),
        'profile_path': f"https://image.tmdb.org/t/p/w300{actor_data.get('profile_path', '')}" if actor_data.get('profile_path') else PLACEHOLDER_PROFILE,
        'known_for_department': actor_data.get('known_for_department', '')
    }

    return actor_details
