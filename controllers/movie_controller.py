import re
from datetime import datetime
from bson import ObjectId
from pymongo.errors import DuplicateKeyError, PyMongoError
from config import get_movies_collection, get_reviews_collection


def serialize_movie(movie):
    if movie is None:
        return None

    serialized = dict(movie)
    if '_id' in serialized:
        serialized['id'] = str(serialized.pop('_id'))
    if 'release_date' in serialized and isinstance(serialized['release_date'], datetime):
        serialized['release_date'] = serialized['release_date'].strftime('%Y-%m-%d')
    if 'movie_id' in serialized and isinstance(serialized['movie_id'], ObjectId):
        serialized['movie_id'] = str(serialized['movie_id'])
    return serialized

def _validate_movie_payload(data, movies_collection, exclude_movie_id=None):
    if not isinstance(data, dict):
        return None, ({'error': "Missing data"}, 400)

    title = (data.get('title') or '').strip()
    genre = (data.get('genre') or '').strip()
    release_date = data.get('release_date')
    year = data.get('year')
    description = (data.get('description') or '').strip()

    if not all([title, genre, release_date, year, description]):
        return {'error': 'All fields are required'}, 400

    try:
        if isinstance(release_date, str):
            release_date = datetime.strptime(release_date, '%Y-%m-%d')
        year = int(year)
    except (TypeError, ValueError):
        return {'error': 'Year must be a valid number and release date must be YYYY-MM-DD'}, 400

    if isinstance(release_date, datetime):
        data['release_date'] = release_date
    else:
        try:
            data['release_date'] = datetime.strptime(release_date, '%Y-%m-%d')
        except (TypeError, ValueError):
            return {'error': 'Release date must be YYYY-MM-DD'}, 400

    duplicate_query = {"title": {"$regex": f"^{re.escape(title)}$", "$options": "i"}}
    if exclude_movie_id is not None:
        duplicate_query['_id'] = {'$ne': ObjectId(exclude_movie_id)}

    if movies_collection.find_one(duplicate_query):
        return {'error': 'Movie with this title already exists'}, 409

    return {
        'title': title,
        'genre': genre,
        'release_date': release_date,
        'year': year,
        'description': description
    }, None


# Create movie
def add_movie_controller(data):
    try:
        movies_collection = get_movies_collection()
        payload, error = _validate_movie_payload(data, movies_collection)
        if error:
            return error[0], error[1]

        result = movies_collection.insert_one(payload)
        return {'message': 'Movie added successfully', 'id': str(result.inserted_id)}, 201
    except Exception as exc:
        return {"error": f"Failed to add movie: {exc}"}, 500


# Get all movies
def get_all_movies_controller():
    try:
        movies_collection = get_movies_collection()
        movies = list(movies_collection.find())
        return [serialize_movie(movie) for movie in movies], 200
    except Exception as exc:
        return {"error": f"Failed to fetch movies: {exc}"}, 500



# Get a movie by ID
def get_movie_controller(movie_id, data=None):
    if not ObjectId.is_valid(movie_id):
        return {"error": "Invalid movie ID"}, 400

    try:
        movies_collection = get_movies_collection()
        movie = movies_collection.find_one({'_id': ObjectId(movie_id)})
        if not movie:
            return {"error": "Movie not found"}, 404
        return {"movie": serialize_movie(movie)}, 200

    except Exception as exc:
        return {"error": f"Failed to fetch movie: {exc}"}, 500


# Update a movie
def update_movie_controller(movie_id, data):
    if not ObjectId.is_valid(movie_id):
        return {"error": "Invalid movie ID"}, 400

    try:
        movies_collection = get_movies_collection()
        ObjectId = ObjectId(movie_id)
        payload, error = _validate_movie_payload(data, movies_collection, exclude_movie_id=ObjectId)
        if error:
            return error[0], error[1]

        result = movies_collection.update_one(
            {'_id': ObjectId(movie_id)},
            {'$set': payload}
        )
        if result.matched_count == 0:
            return {"error": "Movie not found"}, 404
        return {"message": "Movie updated successfully"}, 200
    except Exception as exc:
        return {"error": f"Failed to update movie: {exc}"}, 500

   
# Delete a movie
def delete_movie_controller(movie_id):
    if not ObjectId.is_valid(movie_id):
        return {'error': 'Invalid movie ID'}, 400

    try:
        movies_collection = get_movies_collection()
        reviews_collection = get_reviews_collection()
        ObjectId = ObjectId(movie_id)

        result = movies_collection.delete_one({'_id': ObjectId(movie_id)})
        if result.deleted_count == 0:
            return {'error': 'Movie not found'}, 404

        reviews_collection.delete_many({'movie_id': ObjectId(movie_id)})
        return {'message': 'Movie deleted successfully'}, 200
    except Exception as exc:
        return {'error': f"Failed to delete movie: {exc}"}, 500


# Get top-rated movies
def get_top_rated_movies_controller():
    try:
        movies_collection = get_movies_collection()
        reviews_collection = get_reviews_collection()

        top_movies = list(movies_collection.find().sort("imdb.rating", -1).limit(10))
        ranked_movies = []

        for movie in top_movies:
            reviews = list(reviews_collection.find({'movie_id': movie['_id']}))
            if reviews:
                avg_rating = sum(float(review.get('rating', 0)) for review in reviews) / len(reviews)
            else:
                avg_rating = 0
            ranked_movies.append({
                'movie_id': str(movie['_id']),
                'title': movie.get('title'),
                'average_rating': round(avg_rating, 2)
            })

            ranked_movies.sort(key=lambda item: item['average_rating'], reverse=True)
            return {'top_rated_movies': ranked_movies[:10]}, 200
    except Exception as exc:
         return {'error': f"Failed to fetch top-rated movies: {exc}"}, 500