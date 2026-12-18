const MOVIES_API_URL = "/api/movies";
const TOP_RATED_MOVIES_API_URL = "/api/movies/top-rated";
const REQUEST_TIMEOUT_MS = 45000;

async function apiRequest(url, options = {}) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        const response = await fetch(url, {
            ...options,
            signal: controller.signal,
            headers: {
                "Content-Type": "application/json",
                ...options.headers
            }
        });

        const contentType = response.headers.get("Content-Type") || "";
        const data = contentType.includes("application/json")
            ? await response.json()
            : null;

        if (!response.ok) {
            const message = data && (data.message || data.error);
            throw new Error(message || `Request failed with status ${response.status}`);
        }

        return data;
    } catch (error) {
        if (error.name === "AbortError") {
            throw new Error("Request timed out. Please try again.");
        }
        throw error;
    } finally {
        clearTimeout(timeoutId);
    }
}

function getMovieId(movie) {
    return movie._id || movie.id || movie.movie_id;
}

function populateMovieSelect(movies) {
    const select = document.getElementById("review-movie-id");
    if (!select) return;

    const selectedMovieId = select.value;
    select.replaceChildren(new Option("Select a movie", ""));

    movies.forEach((movie) => {
        const movieId = getMovieId(movie);
        if (movieId) {
            select.add(new Option(movie.title || "Untitled", movieId));
        }
    });

    if (movies.some((movie) => getMovieId(movie) === selectedMovieId)) {
        select.value = selectedMovieId;
    }
}

async function loadAllMovies() {
    const container = document.getElementById("all-movie-list");
    if (container) {
        container.textContent = "Loading movies...";
    }

    try {
        const data = await apiRequest(MOVIES_API_URL);
        const movies = Array.isArray(data) ? data : (data.movies || []);

        populateMovieSelect(movies);

        if (!container) return;
        container.replaceChildren();

        if (movies.length === 0) {
            container.textContent = "No movies found.";
            return;
        }

        movies.forEach((movie) => {
            const card = document.createElement("div");
            card.className = "movie-card";

            const title = document.createElement("h3");
            title.textContent = movie.title || "Untitled";

            const details = document.createElement("p");
            details.textContent =
                `Year: ${movie.year || "N/A"} | Genre: ${movie.genre || "N/A"}`;

            const description = document.createElement("p");
            description.textContent = movie.description || "";

            const button = document.createElement("button");
            button.type = "button";
            button.textContent = "View Reviews";
            button.addEventListener("click", () => {
                const movieId = getMovieId(movie);
                if (!movieId) return;

                const select = document.getElementById("review-movie-id");
                if (select) select.value = movieId;
                loadReviews(movieId);
            });

            card.append(title, details, description, button);
            container.appendChild(card);
        });
    } catch (error) {
        if (container) {
            container.textContent = error.message;
        }
        console.error("Error loading movies:", error);
    }
}

async function addMovie(event) {
    event.preventDefault();

    const SubmitBtn = event.target.querySelector('button[type="submit"]');
    const title = document.getElementById("movie-title").value.trim();
    const yearValue = document.getElementById("movie-year").value;
    const genre = document.getElementById("movie-genre").value.trim();
    const description = document.getElementById("movie-description").value.trim();

    const year = Number(yearValue);
    if (!title || !Number.isInteger(year) || !genre || !description) {
        alert("Please fill in all movie details.");
        return;
    }
    if (SubmitBtn) SubmitBtn.disabled = true;

    try {
        const result = await fetch(MOVIES_API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title,
                year: Number(year),
                genre,
                description,
                release_date: `${year}-01-01`
            })
        });

        const data = await result.json().catch(() => ({}));
        if (!result.ok) {
            alert (data.error|| "Could not add movie.");
            return;
        }
        alert(result.message || "Movie added successfully!");
        event.target.reset();

        await loadAllMovies();
        await loadTopRatedMovies();
    } catch (error) {
        alert("Error adding movie: " + error.message);
        console.error(error);
    }  finally {
        if (SubmitBtn) SubmitBtn.disabled = false;
    }
}

async function loadTopRatedMovies() {
    const container = document.getElementById("movie-list");
    if (!container) return;

    container.textContent = "Loading top rated movies...";

    try {
        const data = await apiRequest(TOP_RATED_MOVIES_API_URL);
        const movies = Array.isArray(data)
            ? data
            : (data.top_rated_movies || []);

        container.replaceChildren();

        if (movies.length === 0) {
            container.textContent = "No top rated movies found.";
            return;
        }

        movies.forEach((movie) => {
            const card = document.createElement("div");
            card.className = "movie-card";

            const title = document.createElement("h3");
            title.textContent = movie.title || "Untitled";

            const rating = document.createElement("p");
            rating.textContent = `Rating: ${movie.average_rating ?? "N/A"}`;

            card.append(title, rating);
            container.appendChild(card);
        });
    } catch (error) {
        container.textContent = error.message;
        console.error("Error loading top rated movies:", error);
    }
}

async function submitReview(event) {
    event.preventDefault();

    const movieId = document.getElementById("review-movie-id").value;
    const username = document.getElementById("username").value.trim();
    const rating = document.getElementById("rating").value;
    const review = document.getElementById("review-text").value.trim();

    if (!movieId || !username || !rating || !review) {
        alert("Please fill in all review details and select a movie.");
        return;
    }

    try {
        const result = await apiRequest(
            `${MOVIES_API_URL}/${encodeURIComponent(movieId)}/reviews`,
            {
                method: "POST",
                body: JSON.stringify({
                    username,
                    rating: Number(rating),
                    comment: review
                })
            }
        );

        alert(result.message || "Review submitted successfully!");
        event.target.reset();

        const select = document.getElementById("review-movie-id");
        if (select) select.value = movieId;

        await loadReviews(movieId);
        await loadTopRatedMovies();
    } catch (error) {
        alert("Error submitting review: " + error.message);
        console.error(error);
    }
}

async function loadReviews(movieId) {
    const container = document.getElementById("review-messages");
    if (!container) return;

    container.textContent = "Loading reviews...";

    try {
        const data = await apiRequest(
            `${MOVIES_API_URL}/${encodeURIComponent(movieId)}/reviews`
        );
        const reviews = Array.isArray(data) ? data : (data.reviews || []);

        container.replaceChildren();

        if (reviews.length === 0) {
            container.textContent = "No reviews found.";
            return;
        }

        reviews.forEach((review) => {
            const card = document.createElement("div");
            card.className = "review-card";

            const username = document.createElement("h4");
            username.textContent = review.username || review.user_name || "Anonymous";

            const rating = document.createElement("p");
            rating.textContent = `Rating: ${review.rating ?? "N/A"}`;

            const comment = document.createElement("p");
            comment.textContent =
                `Comment: ${review.comment || review.review || "No comment"}`;

            card.append(username, rating, comment);
            container.appendChild(card);
        });
    } catch (error) {
        container.textContent = error.message;
        console.error("Error loading reviews:", error);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadAllMovies();
    loadTopRatedMovies();

    const addMovieForm = document.getElementById("add-movie-form");
    if (addMovieForm) {
        addMovieForm.addEventListener("submit", addMovie);
    }

    const reviewForm = document.getElementById("review-form");
    if (reviewForm) {
        reviewForm.addEventListener("submit", submitReview);
    }

    const movieSelect = document.getElementById("review-movie-id");
    if (movieSelect) {
        movieSelect.addEventListener("change", (event) => {
            if (event.target.value) {
                loadReviews(event.target.value);
            }
        });
    }
});
