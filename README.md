# AI Recipe Generator

A **Python Flask** web application that generates personalised recipes from available ingredients using the **IBM watsonx.ai Granite LLM**.

---

## Features

- Paste or type ingredients — or use the quick-add chip buttons
- Filter by **cuisine style**, **dietary preference**, and **meal type**
- Full recipe output: name, description, timings, servings, ingredients list, step-by-step instructions, and chef's tips
- Copy-to-clipboard button
- Fully responsive layout (desktop & mobile)

---

## Prerequisites

| Requirement | Version |
|---|---|
| Python | 3.10+ |
| IBM Cloud account | — |
| IBM watsonx.ai project | — |

---

## Setup

### 1. Clone / copy project files

```
ai-recipe-generator/
├── app.py
├── watsonx_client.py
├── requirements.txt
├── .env.example
├── templates/
│   └── index.html
└── static/
    ├── css/style.css
    └── js/app.js
```

### 2. Create & activate a virtual environment

```bash
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure credentials

```bash
cp .env.example .env
```

Edit `.env` and fill in your values:

```env
WATSONX_API_KEY=<your IBM Cloud API key>
WATSONX_PROJECT_ID=<your watsonx.ai project ID>
WATSONX_URL=https://us-south.ml.cloud.ibm.com
FLASK_SECRET_KEY=<random secret>
```

> **How to get credentials:**
> 1. Log in to [IBM Cloud](https://cloud.ibm.com)
> 2. Go to **Manage → Access (IAM) → API keys** to create an API key
> 3. Open [watsonx.ai](https://dataplatform.cloud.ibm.com/wx/home) and create a project — the **Project ID** is in *Manage → General*
> 4. The `WATSONX_URL` depends on your region (default: `us-south.ml.cloud.ibm.com`)

### 5. Run the application

```bash
python app.py
```

Visit **http://localhost:5000** in your browser.

---

## Project Structure

| File | Purpose |
|---|---|
| `app.py` | Flask application, routes, input validation |
| `watsonx_client.py` | IBM watsonx.ai Granite API client & prompt engineering |
| `templates/index.html` | Jinja2 HTML template |
| `static/css/style.css` | Responsive CSS (no framework) |
| `static/js/app.js` | Frontend logic — chips, fetch, recipe renderer |
| `.env.example` | Environment variable template |

---

## Customisation

- **LLM model**: change `model_id` in [`watsonx_client.py`](watsonx_client.py) — e.g. `ibm/granite-3-8b-instruct`
- **Generation parameters**: adjust `MAX_NEW_TOKENS`, `TEMPERATURE` etc. in the same file
- **Cuisines / dietary filters**: extend the lists in [`app.py`](app.py)

---

## License

MIT
