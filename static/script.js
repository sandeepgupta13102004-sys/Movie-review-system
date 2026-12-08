const MOVIES_API_URL = "/api/movies/top_rated";
const REQUEST_TIMEOUT_MS = 45000;



//Load top rated movies 
async function loadTopRatedMovies() {

    const container = document.getElementById("movies-list");

  if (!container) {
    console.error(" Movies list Container not found");
    return;
}

container.innerHTML = "<p>Loading top rated movies...</p>";
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

try{

  const response = await fetch(MOVIES_API_URL, { 
    method: "GET",
    headers: {
      "Accept": "application/json",
},
    signal: controller.signal
});

if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  const data = await response.json();
  const movies = Array.isArray(data)
   ? data
   : (Array.isArray(data.top_rated_movies) ? data.top_rated_movies : []);

  if (movies.length === 0) {
    container.innerHTML = "<p>No top rated movies found.</p>";
    return;
  }

  container.innerHTML = "";

  movies.forEach(movie => {
    const movieElement = document.createElement("div");
    movieElement.className = "movie-card";

    const title = document.createElement("h2");
    title.textContent = movie.title;
    
    const rating = document.createElement("p");
    rating.textContent = `Rating: ${movie.rating}`;

    movieElement.appendChild(title);
    movieElement.appendChild(rating);
    container.appendChild(movieElement);
  });

} catch (error) {
  console.error("Error loading top rated movies:", error);
  const errorMessage = error.name === 'AbortError' ? "Request timed out. Please try again later." : "Failed to load top rated movies.";
  container.innerHTML = `<p>${errorMessage}</p>`;
} finally {
  clearTimeout(timeoutId);
  }
}

LoadtopratedMovies();