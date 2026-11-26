const MOVIES_API_URL = "/api/movies/top-rated";
const REQUEST_TIMEOUT_MS = 45000;

// Load Top Rated Movies
async function LoadTopRatedMovies() {

    const container = document.getElementById("movies-list");

    if (!container) {
        console.error("Movies list container not found!");
        return;  
    }

    container.innerHTML = "<p>Loading top-rated movies...</p>";
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {

        const response = await fetch(MOVIES_API_URL, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            },
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();

        const movies = Array.isArray(data)
         ? data
         :(Array.isArray(data.top_rated_movies) ? data.top_rated_movies : []);

        if (movies.length === 0) {
            container.innerHTML = "<p>No movies found.</p>";
            return;
        }

        container.innerHTML = "";

        movies.forEach(movie => {
            const movieElement = document.createElement("div");
            movieElement.className = "movie-card";

            const title = document.createElement("h2");
            title.textContent = movie.title || "Untitled Movie";

            const rating = document.createElement("p");
            rating.textContent = `Rating: ${movie.average_rating ?? "Not available"}`;

            movieElement.appendChild(title);
            movieElement.appendChild(rating);
            container.appendChild(movieElement);
        });

    } catch (error) {
        console.error("Error loading movies:", error);
        const message = error.name === "AbortError"
            ? "Loading movies timed out."
            : "Error loading movies.";
        container.innerHTML = `<p>${message} </p>`;
    } finally {
        clearTimeout(timeoutId);
    }
}

LoadTopRatedMovies();