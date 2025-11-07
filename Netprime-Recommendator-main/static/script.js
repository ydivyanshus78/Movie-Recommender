document.addEventListener('DOMContentLoaded', function() {
    const recommendationForm = document.getElementById('recommendation-form');
    const recommendationsContainer = document.getElementById('recommendations-container');
    const recommendationsDiv = document.getElementById('recommendations');
    const actorModal = new bootstrap.Modal(document.getElementById('actorModal'));

    // Autocomplete functionality
    const searchInput = document.getElementById('search-query');
    const searchTypeSelect = document.getElementById('search-type');
    const suggestionsContainer = document.getElementById('search-suggestions');
    const clearButton = document.getElementById('clear-search');

    let currentFocus = -1;
    let suggestions = [];

    // Show/hide clear button based on input content
    searchInput.addEventListener('input', function() {
        clearButton.style.display = this.value.trim() ? 'flex' : 'none';
    });

    // Clear search input when clear button is clicked
    clearButton.addEventListener('click', function() {
        searchInput.value = '';
        suggestionsContainer.style.display = 'none';
        clearButton.style.display = 'none';
        searchInput.focus();
    });

    // Function to fetch suggestions from the server
    function fetchSuggestions(query, searchType) {
        if (query.length < 2) {
            suggestionsContainer.style.display = 'none';
            return;
        }

        const formData = new FormData();
        formData.append('query', query);
        formData.append('search_type', searchType);

        fetch('/search_suggestions', {
            method: 'POST',
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            suggestions = data;
            renderSuggestions();
        })
        .catch(error => {
            console.error('Error fetching suggestions:', error);
        });
    }

    // Function to render suggestions
    function renderSuggestions() {
        // Clear previous suggestions
        suggestionsContainer.innerHTML = '';

        if (suggestions.length === 0 && searchInput.value.trim().length >= 2) {
            // Show 'No results found' message
            const noResults = document.createElement('div');
            noResults.className = 'suggestion-item no-results';
            noResults.innerHTML = `
                <span class="suggestion-icon"><i class="fas fa-search"></i></span>
                <span class="suggestion-text">No results found</span>
            `;
            suggestionsContainer.appendChild(noResults);
            suggestionsContainer.style.display = 'block';
            return;
        } else if (suggestions.length === 0) {
            suggestionsContainer.style.display = 'none';
            return;
        }

        // Get search type icon
        const searchType = searchTypeSelect.value;
        let iconClass = 'fa-film'; // Default movie icon

        if (searchType === 'actor') {
            iconClass = 'fa-user';
        } else if (searchType === 'director') {
            iconClass = 'fa-video';
        } else if (searchType === 'genre') {
            iconClass = 'fa-tag';
        }

        // Create suggestion items
        suggestions.forEach((suggestion, index) => {
            const item = document.createElement('div');
            item.className = 'suggestion-item';
            // Highlight the matching text
            const query = searchInput.value.trim().toLowerCase();
            const suggestionLower = suggestion.toLowerCase();
            const matchIndex = suggestionLower.indexOf(query);

            let highlightedText = suggestion;
            if (matchIndex !== -1) {
                const before = suggestion.substring(0, matchIndex);
                const match = suggestion.substring(matchIndex, matchIndex + query.length);
                const after = suggestion.substring(matchIndex + query.length);
                highlightedText = `${before}<span class="highlight">${match}</span>${after}`;
            }

            item.innerHTML = `
                <span class="suggestion-icon"><i class="fas ${iconClass}"></i></span>
                <span class="suggestion-text">${highlightedText}</span>
            `;

            // Add click event to select suggestion
            item.addEventListener('click', function() {
                searchInput.value = suggestion;
                suggestionsContainer.style.display = 'none';
            });

            suggestionsContainer.appendChild(item);
        });

        suggestionsContainer.style.display = 'block';
    }

    // Event listener for input changes
    searchInput.addEventListener('input', function() {
        const query = this.value.trim();
        const searchType = searchTypeSelect.value;
        fetchSuggestions(query, searchType);
    });

    // Event listener for search type changes
    searchTypeSelect.addEventListener('change', function() {
        const query = searchInput.value.trim();
        if (query.length >= 2) {
            fetchSuggestions(query, this.value);
        }
    });

    // Handle keyboard navigation
    searchInput.addEventListener('keydown', function(e) {
        const items = suggestionsContainer.getElementsByClassName('suggestion-item');

        if (items.length === 0) return;

        // Down arrow
        if (e.keyCode === 40) {
            currentFocus++;
            if (currentFocus >= items.length) currentFocus = 0;
            setActive(items);
            e.preventDefault();
        }
        // Up arrow
        else if (e.keyCode === 38) {
            currentFocus--;
            if (currentFocus < 0) currentFocus = items.length - 1;
            setActive(items);
            e.preventDefault();
        }
        // Enter key
        else if (e.keyCode === 13 && currentFocus > -1) {
            if (items[currentFocus]) {
                items[currentFocus].click();
                e.preventDefault();
            }
        }
    });

    // Function to set active suggestion
    function setActive(items) {
        if (!items) return;

        // Remove active class from all items
        for (let i = 0; i < items.length; i++) {
            items[i].classList.remove('active');
        }

        // Add active class to current focus
        if (currentFocus >= 0 && currentFocus < items.length) {
            items[currentFocus].classList.add('active');
            // Scroll to active item if needed
            items[currentFocus].scrollIntoView({ block: 'nearest' });
        }
    }

    // Close suggestions when clicking outside
    document.addEventListener('click', function(e) {
        if (!searchInput.contains(e.target) && !suggestionsContainer.contains(e.target)) {
            suggestionsContainer.style.display = 'none';
        }
    });

    // Event delegation for movie card clicks
    recommendationsDiv.addEventListener('click', function(e) {
        // Find the closest clickable-movie element
        const movieCard = e.target.closest('.clickable-movie');
        if (movieCard) {
            try {
                // Get the movie data from the data-movie attribute
                const movieData = JSON.parse(movieCard.dataset.movie);

                // Get the search type
                const searchType = 'title';

                // Create a new array with this movie as the first item
                const newRecommendations = [movieData];

                // Show loading state
                const loaderContainer = document.createElement('div');
                loaderContainer.className = 'loader-container';
                loaderContainer.innerHTML = '<img src="static/netflix-loader.svg" class="loader" alt="Loading...">';
                document.body.appendChild(loaderContainer);
                recommendationsContainer.style.display = 'block';

                // Darken the background image for better visibility
                document.body.classList.add('results-active');

                // Make a request to get recommendations for this movie
                fetch('/recommend', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: `search_type=${searchType}&search_query=${encodeURIComponent(movieData.title)}`
                })
                .then(response => response.json())
                .then(data => {
                    // Remove loader
                    const loader = document.querySelector('.loader-container');
                    if (loader) {
                        document.body.removeChild(loader);
                    }

                    if (data.error) {
                        console.error('Error:', data.error);
                        return;
                    }

                    // Skip the first recommendation (which is the movie itself)
                    // and add the rest to our newRecommendations array
                    if (data.recommendations && data.recommendations.length > 1) {
                        newRecommendations.push(...data.recommendations.slice(1));
                    }

                    // Display the new recommendations
                    displayRecommendations(newRecommendations, searchType);

                    // Scroll to the top of the recommendations
                    recommendationsContainer.scrollIntoView({ behavior: 'smooth' });
                })
                .catch(error => {
                    console.error('Error:', error);
                });
            } catch (error) {
                console.error('Error parsing movie data:', error);
            }
        }
    });

    recommendationForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const formData = new FormData(recommendationForm);

        // Show loading state
        const loaderContainer = document.createElement('div');
        loaderContainer.className = 'loader-container';
        loaderContainer.innerHTML = '<img src="static/netflix-loader.svg" class="loader" alt="Loading...">';
        document.body.appendChild(loaderContainer);
        recommendationsContainer.style.display = 'block';

        // Darken the background image for better visibility
        document.body.classList.add('results-active');

        // Store the search type in a variable for later use
        const searchType = document.getElementById('search-type').value;

        fetch('/recommend', {
            method: 'POST',
            body: formData
        })
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            // Remove loader
            const loader = document.querySelector('.loader-container');
            if (loader) {
                document.body.removeChild(loader);
            }

            if (data.error) {
                recommendationsDiv.innerHTML = `<div class="col-12 text-center"><p class="text-danger">${data.error}</p></div>`;
                return;
            }

            if (!data.recommendations || data.recommendations.length === 0) {
                recommendationsDiv.innerHTML = '<div class="col-12 text-center"><p>No recommendations found. Try a different search.</p></div>';
                return;
            }

            // Display recommendations with the search type
            displayRecommendations(data.recommendations, searchType);
        })
        .catch(error => {
            console.error('Error:', error.message || error);
            recommendationsDiv.innerHTML = `<div class="col-12 text-center"><p class="text-danger">An error occurred: ${error.message || 'Unknown error'}. Please try again.</p></div>`;
        });
    });

    function displayRecommendations(recommendations, searchType) {
        recommendationsDiv.innerHTML = '';

        // Use the provided search type or get it from the form as a fallback
        searchType = searchType || document.getElementById('search-type').value;

        // Data URI for placeholder images
        const PLACEHOLDER_POSTER = "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22300%22%20height%3D%22450%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20300%20450%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3Cstyle%20type%3D%22text%2Fcss%22%3E%23holder_text%20%7B%20fill%3A%23999%3Bfont-weight%3Anormal%3Bfont-family%3AHelvetica%2C%20monospace%3Bfont-size%3A20pt%20%7D%20%3C%2Fstyle%3E%3C%2Fdefs%3E%3Cg%20id%3D%22holder%22%3E%3Crect%20width%3D%22300%22%20height%3D%22450%22%20fill%3D%22%23E5E5E5%22%3E%3C%2Frect%3E%3Cg%3E%3Ctext%20x%3D%2296.5%22%20y%3D%22225%22%20id%3D%22holder_text%22%3ENo%20Poster%3C%2Ftext%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E";

        // Special layout for movie title search
        if (searchType === 'title' && recommendations.length > 0) {
            // Get the first movie (the one searched for)
            const mainMovie = recommendations[0];

            // Handle missing properties safely
            const posterUrl = mainMovie.poster_path || PLACEHOLDER_POSTER;
            const releaseYear = mainMovie.release_date ? new Date(mainMovie.release_date).getFullYear() : 'N/A';
            const runtime = mainMovie.runtime ? `${mainMovie.runtime} min` : 'N/A';
            const rating = mainMovie.vote_average ? mainMovie.vote_average.toFixed(1) : 'N/A';
            const overview = mainMovie.overview || 'No overview available.';
            const genres = mainMovie.genres && Array.isArray(mainMovie.genres) ? mainMovie.genres.join(', ') : 'N/A';

            // Create the main movie section with poster on left, details on right
            const mainMovieSection = document.createElement('div');
            mainMovieSection.className = 'row mb-4 justify-content-center';
            mainMovieSection.innerHTML = `
                <div class="col-md-4">
                    <div class="position-relative">
                        <img src="${posterUrl}" class="img-fluid main-movie-img" alt="${mainMovie.title}">
                        <div class="main-movie-overlay"></div>
                    </div>
                </div>
                <div class="col-md-8" style="text-shadow: 2px 2px 4px rgba(0, 0, 0, 1), 0px 0px 10px rgba(0, 0, 0, 0.8); padding: 20px;">
                    <h2 class="mb-3 text-uppercase">${mainMovie.title || 'Unknown Title'}</h2>
                    <p class="lead">${overview}</p>
                    <div class="movie-details mb-4">
                        <p><strong>Director:</strong> ${mainMovie.director || 'N/A'}</p>
                        <p><strong>Year:</strong> ${releaseYear}</p>
                        <p><strong>Runtime:</strong> ${runtime}</p>
                        <p><strong>Rating:</strong> <span class="main-movie-rating">${rating}</span></p>
                        <p><strong>Genres:</strong> ${genres}</p>
                    </div>
                </div>
            `;

            recommendationsDiv.appendChild(mainMovieSection);

            // Add the cast section below the main movie
            if (mainMovie.cast && mainMovie.cast.length > 0) {
                const castSection = document.createElement('div');
                castSection.className = 'row mb-5';
                castSection.innerHTML = `
                    <div class="col-12 cast-section">
                        <h3 style="color: #ff9e80; text-shadow: 2px 2px 4px rgba(0, 0, 0, 1), 0px 0px 10px rgba(0, 0, 0, 0.8);">Cast & Crew</h3>
                        <div class="cast-list-large">
                            ${displayCast(mainMovie.cast, 30)}
                        </div>
                    </div>
                `;
                recommendationsDiv.appendChild(castSection);
            }

            // Add the 'More recommendations like this' heading
            if (recommendations.length > 1) {
                const recommendationsHeading = document.createElement('div');
                recommendationsHeading.className = 'row mb-4';
                recommendationsHeading.innerHTML = `
                    <div class="col-12" style="padding: 15px;">
                        <h3 class="border-bottom pb-2" style="color: #ff9e80; text-shadow: 2px 2px 4px rgba(0, 0, 0, 1), 0px 0px 10px rgba(0, 0, 0, 0.8);">More recommendations like this</h3>
                    </div>
                `;
                recommendationsDiv.appendChild(recommendationsHeading);

                // Create a row for the similar movies grid
                const similarMoviesRow = document.createElement('div');
                similarMoviesRow.className = 'row row-cols-1 row-cols-md-3 g-4';

                // Add the similar movies (skip the first one, which is the main movie)
                recommendations.slice(1).forEach(movie => {
                    const movieCard = document.createElement('div');
                    movieCard.className = 'col';

                    // Handle missing properties safely
                    const posterUrl = movie.poster_path || PLACEHOLDER_POSTER;
                    const releaseYear = movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A';
                    const runtime = movie.runtime ? `${movie.runtime} min` : 'N/A';
                    const rating = movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A';
                    const overview = movie.overview ? (movie.overview.length > 150 ? movie.overview.substring(0, 150) + '...' : movie.overview) : 'No overview available.';
                    const genres = movie.genres && Array.isArray(movie.genres) ? movie.genres.join(', ') : 'N/A';

                    // Store the movie data as a JSON string in a data attribute
                    const movieData = JSON.stringify(movie);

                    movieCard.innerHTML = `
                        <div class="card movie-card clickable-movie" data-movie='${movieData}'>
                            <div class="position-relative">
                                <img src="${posterUrl}" class="card-img-top movie-poster" alt="${movie.title}">
                                <div class="movie-overlay">
                                    <button class="view-details-btn">View Details</button>
                                </div>
                            </div>
                            <div class="card-body simplified-card-body">
                                <h5 class="card-title movie-title text-uppercase">${movie.title || 'Unknown Title'}</h5>
                                <p class="card-text movie-year">${releaseYear}</p>
                            </div>
                        </div>
                    `;

                    similarMoviesRow.appendChild(movieCard);
                });

                recommendationsDiv.appendChild(similarMoviesRow);
            }
        } else {
            // Standard grid layout for other search types
            const moviesRow = document.createElement('div');
            moviesRow.className = 'row row-cols-1 row-cols-md-3 g-4';
            recommendationsDiv.appendChild(moviesRow);

            recommendations.forEach(movie => {
                const movieCard = document.createElement('div');
                movieCard.className = 'col';

                // Handle missing properties safely
                const posterUrl = movie.poster_path || PLACEHOLDER_POSTER;
                const releaseYear = movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A';
                const runtime = movie.runtime ? `${movie.runtime} min` : 'N/A';
                const rating = movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A';
                const overview = movie.overview ? (movie.overview.length > 150 ? movie.overview.substring(0, 150) + '...' : movie.overview) : 'No overview available.';
                const genres = movie.genres && Array.isArray(movie.genres) ? movie.genres.join(', ') : 'N/A';

                // Store the movie data as a JSON string in a data attribute
                const movieData = JSON.stringify(movie);

                movieCard.innerHTML = `
                    <div class="card movie-card clickable-movie" data-movie='${movieData}'>
                        <div class="position-relative">
                            <img src="${posterUrl}" class="card-img-top movie-poster" alt="${movie.title}">
                            <div class="movie-overlay">
                                <button class="view-details-btn">View Details</button>
                            </div>
                        </div>
                        <div class="card-body simplified-card-body">
                            <h5 class="card-title movie-title text-uppercase">${movie.title || 'Unknown Title'}</h5>
                            <p class="card-text movie-year">${releaseYear}</p>
                        </div>
                    </div>
                `;

                moviesRow.appendChild(movieCard);
            });
        }
    }

    function displayCast(cast, limit = 20) {
        if (!cast || cast.length === 0) {
            return '<p>No cast information available.</p>';
        }

        // Limit the number of cast members to display
        const displayCast = cast.slice(0, limit);

        return displayCast.map(actor => {
            if (!actor) return '';

            // Data URI for placeholder profile images
            const PLACEHOLDER_PROFILE = "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%2280%22%20height%3D%2280%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2080%2080%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3Cstyle%20type%3D%22text%2Fcss%22%3E%23holder_text%20%7B%20fill%3A%23999%3Bfont-weight%3Anormal%3Bfont-family%3AHelvetica%2C%20monospace%3Bfont-size%3A10pt%20%7D%20%3C%2Fstyle%3E%3C%2Fdefs%3E%3Cg%20id%3D%22holder%22%3E%3Crect%20width%3D%2280%22%20height%3D%2280%22%20fill%3D%22%23E5E5E5%22%3E%3C%2Frect%3E%3Cg%3E%3Ctext%20x%3D%2210%22%20y%3D%2245%22%20id%3D%22holder_text%22%3ENo%20Image%3C%2Ftext%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E";

            const profileImg = actor.profile_path || PLACEHOLDER_PROFILE;
            const actorId = actor.id || 0;
            const actorName = actor.name || 'Unknown';
            const character = actor.character || 'Unknown Role';

            return `
                <div class="cast-item" data-actor-id="${actorId}" onclick="showActorDetails(${actorId})">
                    <img src="${profileImg}" class="cast-image" alt="${actorName}">
                    <div class="cast-name">${actorName}</div>
                    <div class="cast-character">${character}</div>
                </div>
            `;
        }).join('');
    }

    // Make the function globally available
    window.showActorDetails = function(actorId) {
        const actorDetails = document.getElementById('actor-details');
        actorDetails.innerHTML = '<div class="text-center"><img src="static/netflix-loader.svg" width="80" height="80" alt="Loading..."></div>';

        document.getElementById('actorModalLabel').textContent = 'Loading...';
        actorModal.show();

        fetch(`/actor/${actorId}`)
            .then(response => response.json())
            .then(actor => {
                if (actor.error) {
                    actorDetails.innerHTML = `<p class="text-danger">${actor.error}</p>`;
                    return;
                }

                document.getElementById('actorModalLabel').textContent = actor.name;

                // Data URI for placeholder actor profile images
                const PLACEHOLDER_ACTOR = "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22300%22%20height%3D%22450%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20300%20450%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3Cstyle%20type%3D%22text%2Fcss%22%3E%23holder_text%20%7B%20fill%3A%23999%3Bfont-weight%3Anormal%3Bfont-family%3AHelvetica%2C%20monospace%3Bfont-size%3A20pt%20%7D%20%3C%2Fstyle%3E%3C%2Fdefs%3E%3Cg%20id%3D%22holder%22%3E%3Crect%20width%3D%22300%22%20height%3D%22450%22%20fill%3D%22%23E5E5E5%22%3E%3C%2Frect%3E%3Cg%3E%3Ctext%20x%3D%2296.5%22%20y%3D%22225%22%20id%3D%22holder_text%22%3ENo%20Image%3C%2Ftext%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E";

                const profileImg = actor.profile_path || PLACEHOLDER_ACTOR;
                const birthday = actor.birthday ? new Date(actor.birthday).toLocaleDateString() : 'Unknown';

                actorDetails.innerHTML = `
                    <div class="actor-profile">
                        <img src="${profileImg}" class="actor-image" alt="${actor.name}">
                        <div class="actor-bio">
                            <h3 class="actor-name">${actor.name}</h3>
                            <div class="actor-info">
                                <p><strong>Born:</strong> ${birthday}</p>
                                <p><strong>Place of Birth:</strong> ${actor.place_of_birth || 'Unknown'}</p>
                                <p><strong>Known For:</strong> ${actor.known_for_department || 'Acting'}</p>
                            </div>
                        </div>
                    </div>
                    <div class="actor-biography">
                        ${actor.biography || 'No biography available.'}
                    </div>
                `;
            })
            .catch(error => {
                console.error('Error:', error);
                actorDetails.innerHTML = '<p class="text-danger">An error occurred while loading actor details. Please try again.</p>';
            });
    };
});
