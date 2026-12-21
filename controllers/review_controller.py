import math
import re
from datetime import datetime, timezone

from bson import ObjectId
from pymongo.errors import PyMongoError

from config import get_movies_collection, get_reviews_collection


# Add a review and comment
def add_review_controller(movie_id, data):
    if not isinstance(data, dict):
        return {'message': 'Missing data'}, 400

    if not isinstance(movie_id, str) or not ObjectId.is_valid(movie_id):
        return {'message': 'Invalid movie ID'}, 400

    movies_collection = get_movies_collection()
    reviews_collection = get_reviews_collection()
    movie_oid = ObjectId(movie_id)
    movie = movies_collection.find_one({'_id': movie_oid})
    if not movie:
        return {'message': 'Movie not found'}, 404

    username = data.get('username')
    rating = data.get('rating')
    comment = data.get('comment')

    if not isinstance(username, str) or not username.strip():
        return {'message': 'Username is required'}, 400

    if rating is None or isinstance(rating, bool):
        return {'message': 'Rating must be a number between 1 and 5'}, 400

    try:
        rating_num = float(rating)
    except (TypeError, ValueError, OverflowError):
        return {'message': 'Rating must be a number between 1 and 5'}, 400

    if not math.isfinite(rating_num) or not 1 <= rating_num <= 5:
        return {'message': 'Rating must be a number between 1 and 5'}, 400

    if not isinstance(comment, str) or not comment.strip():
        return {'message': 'Comment cannot be empty'}, 400

    cleaned_username = username.strip()
    existing_review = reviews_collection.find_one({
        'movie_id': movie_oid,
        'user_name': {
            '$regex': f'^{re.escape(cleaned_username)}$',
            '$options': 'i'
        }
    })
    if existing_review:
        return {'message': 'You have already submitted a review for this movie'}, 409

    review = {
        'movie_id': movie_oid,
        'user_name': cleaned_username,
        'rating': rating_num,
        'comment': comment.strip(),
        'created_at': datetime.now(timezone.utc)
    }

    try:
        result = reviews_collection.insert_one(review)
    except PyMongoError as error:
        return {'message': f'Failed to add review: {error}'}, 500

    return {
        'message': 'Review added successfully',
        'review_id': str(result.inserted_id),
        'movie_id': movie_id
    }, 201


# Get all reviews for a particular movie
def get_reviews_controller(movie_id):
    if not isinstance(movie_id, str) or not ObjectId.is_valid(movie_id):
        return {'message': 'Invalid movie ID'}, 400

    movies_collection = get_movies_collection()
    reviews_collection = get_reviews_collection()
    movie_oid = ObjectId(movie_id)

    try:
        movie = movies_collection.find_one({'_id': movie_oid})
        if not movie:
            return {'message': 'Movie not found'}, 404

        reviews = list(
            reviews_collection.find({'movie_id': movie_oid}).sort('created_at', -1)
        )
    except PyMongoError as error:
        return {'message': f'Failed to fetch reviews: {error}'}, 500

    for review in reviews:
        review['id'] = str(review['_id'])
        review['_id'] = str(review['_id'])
        if isinstance(review.get('movie_id'), ObjectId):
            review['movie_id'] = str(review['movie_id'])
        if isinstance(review.get('created_at'), datetime):
            review['created_at'] = review['created_at'].isoformat()

    return {
        'movie_id': movie_id,
        'movie_title': movie.get('title'),
        'total_reviews': len(reviews),
        'reviews': reviews
    }, 200
 