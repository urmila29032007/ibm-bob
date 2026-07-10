"""
AI Recipe Generator — Flask application entry point.
"""

import os
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from watsonx_client import generate_recipe

load_dotenv()

app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY", "dev-secret-key")


# ── Constants exposed to the template ────────────────────────────────────────

CUISINES = [
    "Any", "Italian", "Mexican", "Indian", "Chinese", "Japanese",
    "French", "Mediterranean", "American", "Thai", "Middle Eastern",
]

DIETARY = [
    "None", "Vegetarian", "Vegan", "Gluten-Free",
    "Dairy-Free", "Keto", "Paleo", "Low-Carb",
]

MEAL_TYPES = [
    "Any", "Breakfast", "Lunch", "Dinner",
    "Snack", "Dessert", "Appetizer", "Soup",
]


# ── Routes ────────────────────────────────────────────────────────────────────

@app.route("/")
def index():
    return render_template(
        "index.html",
        cuisines=CUISINES,
        dietary_options=DIETARY,
        meal_types=MEAL_TYPES,
    )


@app.route("/generate", methods=["POST"])
def generate():
    data = request.get_json(silent=True) or {}

    raw_ingredients = data.get("ingredients", "")
    cuisine = data.get("cuisine", "Any")
    dietary = data.get("dietary", "None")
    meal_type = data.get("meal_type", "Any")

    # Parse comma-separated ingredient string into a clean list
    ingredients = [
        i.strip() for i in raw_ingredients.replace("\n", ",").split(",")
        if i.strip()
    ]

    if not ingredients:
        return jsonify({"error": "Please enter at least one ingredient."}), 400

    if len(ingredients) > 20:
        return jsonify({"error": "Please enter no more than 20 ingredients."}), 400

    try:
        recipe = generate_recipe(
            ingredients=ingredients,
            cuisine=cuisine,
            dietary=dietary,
            meal_type=meal_type,
        )
        return jsonify({"recipe": recipe})
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except RuntimeError as exc:
        return jsonify({"error": str(exc)}), 502


if __name__ == "__main__":
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(host="0.0.0.0", port=8080, debug=debug)
