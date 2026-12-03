const REQUEST_TIMEOUT_MS = 45000;[span_24](start_span)[span_24](end_span)

let currentMovieId = null;

const moviesStep = document.getElementById("movies-step");
const movieFormStep = document.getElementById("movie-form-step");
const movieDetailStep = document.getElementById("movie-detail-step");
const moviesList = document.getElementById("movies-list");[span_25](start_span)[span_25](end_span)
const reviewsList = document.getElementById("reviews-list");
const reviewMessages = document.getElementById("review-messages");[span_26](start_span)[span_26](end_span)
const statusMsg = document.getElementById("status-msg");
const backBtn = document.getElementById("back-btn");
const pageTitle = document.getElementById("page-title");

function setStatus(message = "") {
  if (statusMsg) statusMsg.textContent = message;
}

function showStep(step) {
  moviesStep.classList.add("hidden");
  movieFormStep.classList.add("hidden");
  movieDetailStep.classList.add("hidden"); 
  backBtn.classList.add("hidden");

  if (step === "movies") {
    moviesStep.classList.remove("hidden");
  } else if (step === "form") {
    movieFormStep.classList.remove("hidden");
    backBtn.classList.remove("hidden");
  } else if (step === "detail") {
    movieDetailStep.classList.remove("hidden");
    backBtn.classList.remove("hidden");
  }
}

function showMoviesStep() {
  pageTitle.textContent = "Movie Review System";
  setStatus("");
  showStep("movies");
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();[span_27](start_span)[span_27](end_span)
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);[span_28](start_span)[span_28](end_span)

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.headers || {})
      },
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Request timed out.");[span_34](start_span)[span_34](end_span)
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);[span_35](start_span)[span_35](end_span)
  }
}

function getMovieId(movie) {
  return movie._id || movie.id || movie.movie_id;
}

function getMovieTitle(movie) {
  return movie.movie_title || movie.title || "Untitled Movie";[span_36](start_span)[span_36](end_span)[span_37](start_span)[span_37](end_span)
}

// GET /api/movies
async function loadAllMovies() {
  pageTitle.textContent = "All Movies";
  showStep("movies");
  moviesList.innerHTML = "<p>Loading movies...</p>";
  setStatus("");

  try {
    const data = await fetchWithTimeout(`${API_BASE}/movies`, { method: "GET" });
    const movies = Array.isArray(data)
      ? data
      : Array.isArray(data.movies)
        ? data.movies
        : Array.isArray(data.data)
          ? data.data
          : [];
    renderMovieCards(movies);
  } catch (error) {
    console.error("Error loading movies:", error);
    moviesList.innerHTML = `<p>${error.message || "Error loading movies."}</p>`;
  }
}

// GET /api/movies/top-rated
async function loadTopRatedMovies() {
  pageTitle.textContent = "Top Rated Movies";
  showStep("movies");
  moviesList.innerHTML = "<p>Loading top-rated movies...</p>";
  setStatus("");

  try {
    const data = await fetchWithTimeout(`${API_BASE}/movies/top-rated`, { method: "GET" });
    const movies = Array.isArray(data)
      ? data
      : Array.isArray(data.top_rated_movies)
        ? data.top_rated_movies
        
        : Array.isArray(data.movies)
          ? data.movies
          : [];
    renderMovieCards(movies);
  } catch (error) {
    console.error("Error loading top-rated movies:", error);
    moviesList.innerHTML = `<p>${error.message || "Error loading movies."}</p>`;
  }
}

function renderMovieCards(movies) {
  moviesList.innerHTML = "";

  if (!movies.length) {
    moviesList.innerHTML = "<p>No movies found.</p>";
    return;
  }

  movies.forEach((movie) => {[span_51](start_span)[span_51](end_span)
    const id = getMovieId(movie);
    const titleText = getMovieTitle(movie);
    const ratingVal = movie.average_rating ?? movie.rating ?? "Not available";
    const genreText = movie.genre || movie.description || "";
    const posterUrl = movie.poster_url || movie.poster || "";

    const movieElement = document.createElement("div");[span_53](start_span)[span_53](end_span)
    movieElement.className = "movie-card card";[span_54](start_span)[span_54](end_span)

    if (posterUrl) {
      const img = document.createElement("img");
      img.src = posterUrl;
      img.alt = titleText;
      img.style.width = "100%";
      img.style.height = "220px";
      img.style.objectFit = "cover";
      movieElement.appendChild(img);
    }

    const title = document.createElement("h2");[span_55](start_span)[span_55](end_span)
    title.textContent = titleText;[span_56](start_span)[span_56](end_span)

    const rating = document.createElement("p");[span_57](start_span)[span_57](end_span)
    rating.textContent = `Rating: ${ratingVal}`;[span_58](start_span)[span_58](end_span)

    movieElement.appendChild(title);[span_59](start_span)[span_59](end_span)
    movieElement.appendChild(rating);[span_60](start_span)[span_60](end_span)

    if (genreText) {
      const genre = document.createElement("p");
      genre.textContent = genreText;
      movieElement.appendChild(genre);
    }

    const actionRow = document.createElement("div");
    actionRow.className = "actions";

    const viewBtn = document.createElement("button");
    viewBtn.type = "button";
    viewBtn.textContent = "Reviews & Details";
    viewBtn.onclick = () => openMovieDetail(id);

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "Edit";
    editBtn.onclick = () => openEditMovieForm(id);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.textContent = "Delete";
    deleteBtn.onclick = () => deleteMovie(id);

    actionRow.appendChild(viewBtn);
    actionRow.appendChild(editBtn);
    actionRow.appendChild(deleteBtn);
    movieElement.appendChild(actionRow);

    moviesList.appendChild(movieElement);[span_61](start_span)[span_61](end_span)
  });
}

function openAddMovieForm() {
  pageTitle.textContent = "Add Movie";
  document.getElementById("movie-form-heading").textContent = "Add Movie";
  document.getElementById("movie-submit-btn").textContent = "Add Movie";
  document.getElementById("edit-movie-id").value = "";
  document.getElementById("movie-title").value = "";
  document.getElementById("movie-genre").value = "";
  document.getElementById("movie-poster").value = "";
  setStatus("");
  showStep("form");
}

// GET /api/movies/<movie_id>
async function openEditMovieForm(movieId) {
  pageTitle.textContent = "Edit Movie";
  document.getElementById("movie-form-heading").textContent = "Update Movie";
  document.getElementById("movie-submit-btn").textContent = "Update Movie";
  setStatus("Loading movie...");
  showStep("form");

  try {
    const data = await fetchWithTimeout(`${API_BASE}/movies/${movieId}`, { method: "GET" });
    const movie = data.movie || data;

    document.getElementById("edit-movie-id").value = movieId;
    document.getElementById("movie-title").value = getMovieTitle(movie);
    document.getElementById("movie-genre").value = movie.genre || movie.description || "";
    document.getElementById("movie-poster").value = movie.poster_url || movie.poster || "";
    setStatus("");
  } catch (error) {
    console.error("Error loading movie:", error);
    setStatus(error.message || "Failed to load movie.");
  }
}

// POST /api/movies or PUT /api/movies/<movie_id>
document.getElementById("movie-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const movieId = document.getElementById("edit-movie-id").value.trim();
  const titleVal = document.getElementById("movie-title").value.trim();
  const genreVal = document.getElementById("movie-genre").value.trim();
  const posterVal = document.getElementById("movie-poster").value.trim();

  const payload = {
    movie_title: titleVal,
    title: titleVal,
    genre: genreVal,
    poster_url: posterVal
  };

  setStatus(movieId ? "Updating movie..." : "Adding movie...");

  try {
    const url = movieId ? `${API_BASE}/movies/${movieId}` : `${API_BASE}/movies`;
    const method = movieId ? "PUT" : "POST";

    await fetchWithTimeout(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    setStatus(movieId ? "Movie updated successfully." : "Movie added successfully.");
    await loadAllMovies();
  } catch (error) {
    console.error("Error saving movie:", error);
    setStatus(error.message || "Failed to save movie.");
  }
});

// DELETE /api/movies/<movie_id>
async function deleteMovie(movieId) {
  if (!confirm("Are you sure you want to delete this movie?")) return;
  setStatus("Deleting movie...");

  try {
    await fetchWithTimeout(`${API_BASE}/movies/${movieId}`, { method: "DELETE" });
    setStatus("Movie deleted.");
    await loadAllMovies();
  } catch (error) {
    console.error("Error deleting movie:", error);
    setStatus(error.message || "Failed to delete movie.");
  }
}

// GET /api/movies/<movie_id> + GET /api/movies/<movie_id>/reviews
async function openMovieDetail(movieId) {
  currentMovieId = movieId;
  pageTitle.textContent = "Movie & Reviews";
  reviewMessages.textContent = "";[span_68](start_span)[span_68](end_span)
  setStatus("Loading movie and reviews...");
  showStep("detail");

  try {
    const [movieData, reviewsData] = await Promise.all([
      fetchWithTimeout(`${API_BASE}/movies/${movieId}`, { method: "GET" }),
      fetchWithTimeout(`${API_BASE}/movies/${movieId}/reviews`, { method: "GET" })
    ]);

    const movie = movieData.movie || movieData;
    const ratingVal = movie.average_rating ?? movie.rating ?? "Not available";
    const genreText = movie.genre || movie.description || "";

    document.getElementById("movie-detail-info").innerHTML = `
      <h2>${getMovieTitle(movie)}</h2>
      <p>Rating: ${ratingVal}</p>
      ${genreText ? `<p>${genreText}</p>` : ""}
    `;

    const reviews = Array.isArray(reviewsData)
      ? reviewsData
      : Array.isArray(reviewsData.reviews)
        ? reviewsData.reviews
        : Array.isArray(reviewsData.data)
          ? reviewsData.data
          : [];

    renderReviews(reviews);
    setStatus("");
  } catch (error) {
    console.error("Error loading movie detail:", error);
    setStatus(error.message || "Failed to load movie details or reviews.");
  }
}

function renderReviews(reviews) {
  reviewsList.innerHTML = "";

  if (!reviews.length) {
    reviewsList.innerHTML = "<p>No reviews yet.</p>";
    return;
  }

  reviews.forEach((rev) => {
    const user = rev.username || rev.user_name || "Anonymous";[span_71](start_span)[span_71](end_span)
    const rating = rev.rating ?? "N/A";[span_72](start_span)[span_72](end_span)
    const comment = rev.comment || "";[span_73](start_span)[span_73](end_span)
    const createdAt = rev.created_at ? ` (${rev.created_at})` : "";[span_74](start_span)[span_74](end_span)

    const item = document.createElement("div");
    item.style.border = "1px solid #555";
    item.style.padding = "10px";
    item.style.marginBottom = "10px";
    item.style.borderRadius = "6px";
    item.innerHTML = `
      <strong>${user}</strong> — Rating: ${rating}/5<span>${createdAt}</span>
      <p style="margin-top: 6px;">${comment}</p>
    `;
    reviewsList.appendChild(item);
  });
}

// POST /api/movies/<movie_id>/reviews
document.getElementById("review-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentMovieId) return;

  const username = document.getElementById("username").value.trim();
  const rating = Number(document.getElementById("rating").value);
  const comment = document.getElementById("comment").value.trim();

  reviewMessages.textContent = "Submitting review...";

  try {
    await fetchWithTimeout(`${API_BASE}/movies/${currentMovieId}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, rating, comment })
    });

    document.getElementById("review-form").reset();
    await openMovieDetail(currentMovieId);
    reviewMessages.textContent = "Review submitted successfully.";
  } catch (error) {
    console.error("Error submitting review:", error);
    reviewMessages.textContent = error.message || "Failed to submit review.";
  }
});

loadTopRatedMovies();
