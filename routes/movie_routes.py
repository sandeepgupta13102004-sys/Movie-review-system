from flask import Blueprint, request, jsonify
from controllers.movie_controller import (
    add_movie_controller,
    get_all_movies_controller,
    get_movie_controller,
    update_movie_controller,
    delete_movie_controller,
    get_top_rated_movies_controller,
)

movie_bp = Blueprint('movie', __name__)

def _parse_json_body():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None, ({"error": "Request body must be a valid JSON."}, 400)
    return data, None


# Create a new movie
@movie_bp.route('/movies', methods=['POST'])
def add_movie():
    data, error = _parse_json_body()
    if error:
        return jsonify(error[0]), error[1]

    try:
        result, status_code = add_movie_controller(data)
        return jsonify(result), status_code

    except Exception as exc:
        return jsonify({"error": f"failed to add movie: {exc}"}), 500

# Get all movies
@movie_bp.route('/movies', methods=['GET'])
def get_movies():
    try:
        result, status_code = get_all_movies_controller()
        return jsonify(result), status_code
    except Exception as exc:
        return jsonify({"error": f"failed to get movies: {exc}"}), 500


# Get a movie by ID
@movie_bp.route('/movies/<string:movie_id>', methods=['GET'])
def get_movie(movie_id):
    if not movie_id.strip():
        return jsonify({"error": "Movie ID required."}), 400
    try:
        result, status_code = get_movie_controller(movie_id)
        return jsonify(result), status_code
    except Exception as exc:
        return jsonify({"error": f"failed to get movie: {exc}"}), 500


# Update a movie
@movie_bp.route('/movies/<string:movie_id>', methods=['PUT'])
def update_a_movie(movie_id):
    data, error = _parse_json_body()
    if error:
        return jsonify(error[0]), error[1]
    try:
        result, status_code = update_movie_controller(movie_id, data)
        return jsonify(result), status_code
    except Exception as exc:
        return jsonify({"error": f"failed to update movie: {exc}"}), 500



# Delete a movie
@movie_bp.route('/movies/<string:movie_id>', methods=['DELETE'])
def delete_a_movie(movie_id):
    if not movie_id.strip():
        return jsonify({"error": "Movie ID required."}), 400
    try:
        result, status_code = delete_movie_controller(movie_id)
        return jsonify(result), status_code
    except Exception as exc:
        return jsonify({"error": f"failed to delete movie: {exc}"}), 500


# Get top rated movies
@movie_bp.route('/movies/top-rated', methods=['GET'])
def get_top_rated_movies():
    try:
        result, status_code = get_top_rated_movies_controller()
        return jsonify(result), status_code
    except Exception as exc:
        return jsonify({"error": f"failed to get top rated movies: {exc}"}), 500                         
