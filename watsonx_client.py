"""
IBM watsonx.ai Granite LLM client for recipe generation.
"""

import os
from ibm_watsonx_ai import APIClient, Credentials
from ibm_watsonx_ai.foundation_models import ModelInference
from ibm_watsonx_ai.metanames import GenTextParamsMetaNames as GenParams


def _build_client() -> ModelInference:
    """Initialise and return a ModelInference instance."""
    credentials = Credentials(
        url=os.environ["WATSONX_URL"],
        api_key=os.environ["WATSONX_API_KEY"],
    )
    client = APIClient(credentials)
    return ModelInference(
        model_id="ibm/granite-13b-instruct-v2",
        api_client=client,
        project_id=os.environ["WATSONX_PROJECT_ID"],
        params={
            GenParams.MAX_NEW_TOKENS: 800,
            GenParams.MIN_NEW_TOKENS: 100,
            GenParams.TEMPERATURE: 0.7,
            GenParams.TOP_P: 0.9,
            GenParams.TOP_K: 50,
            GenParams.REPETITION_PENALTY: 1.1,
        },
    )


def _build_prompt(
    ingredients: list[str],
    cuisine: str,
    dietary: str,
    meal_type: str,
) -> str:
    """Construct the structured prompt for Granite."""
    ingredient_list = ", ".join(ingredients)

    constraints = []
    if cuisine and cuisine != "Any":
        constraints.append(f"Cuisine style: {cuisine}")
    if dietary and dietary != "None":
        constraints.append(f"Dietary requirement: {dietary}")
    if meal_type and meal_type != "Any":
        constraints.append(f"Meal type: {meal_type}")

    constraint_text = "\n".join(f"- {c}" for c in constraints) if constraints else "- No special constraints"

    prompt = f"""You are a professional chef and recipe expert. Generate a complete, detailed recipe using primarily the following ingredients.

Available ingredients: {ingredient_list}

Constraints:
{constraint_text}

Provide a well-structured recipe in the following format:

**Recipe Name:** <name>

**Description:** <one or two sentence description>

**Prep Time:** <time>
**Cook Time:** <time>
**Servings:** <number>

**Ingredients:**
- <ingredient with quantity>

**Instructions:**
1. <step>

**Chef's Tips:**
- <tip>

Generate the recipe now:"""
    return prompt


def generate_recipe(
    ingredients: list[str],
    cuisine: str = "Any",
    dietary: str = "None",
    meal_type: str = "Any",
) -> str:
    """
    Call IBM watsonx.ai Granite and return a formatted recipe string.

    Raises RuntimeError on API or configuration errors.
    """
    if not ingredients:
        raise ValueError("At least one ingredient is required.")

    try:
        model = _build_client()
        prompt = _build_prompt(ingredients, cuisine, dietary, meal_type)
        response = model.generate_text(prompt=prompt)
        return response.strip()
    except KeyError as exc:
        raise RuntimeError(f"Missing environment variable: {exc}") from exc
    except Exception as exc:
        raise RuntimeError(f"watsonx.ai API error: {exc}") from exc
