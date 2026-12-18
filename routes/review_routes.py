from flask import Blueprint, jsonify, request
from controllers.review_controller import add_review_controller, get_reviews_controller

review_bp = Blueprint('reviews', __name__)
def _parse_json_body():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None, ({"error": "Request body must be a valid JSON."}, 400)
    return data, None

@review_bp.route('/movies/<string:movie_id>/reviews', methods=['POST'])
def add_review(movie_id):
    if not movie_id.strip():
        return jsonify({"error": "Movie ID required."}), 400
    data, error = _parse_json_body()
    if error:
        return jsonify(error[0]), error[1]

    try:
        result, status_code = add_review_controller(movie_id, data)
        return jsonify(result), status_code
    except Exception as exc:
        return jsonify({"error":f"failed to add review: {exc}"}), 500
    


@review_bp.route('/movies/<string:movie_id>/reviews', methods=['GET'])
def get_reviews(movie_id):
    if not movie_id.strip():
        return jsonify({"error": "Movie ID required."}), 400
    
    try:
        result, status_code = get_reviews_controller(movie_id)
        return jsonify(result), status_code
    except Exception as exc:
        return jsonify({"error":f"failed to get reviews: {exc}"}), 500

@review_bp.route('/test-review', methods=['GET'])
def test_review():
    return jsonify({'message': 'Review route is working!'}), 200