/**
 * AI Recipe Generator — frontend logic
 * Handles ingredient chips, form submission, and recipe rendering.
 */

// ── DOM refs ────────────────────────────────────────────────────────────────
const ingredientsTextarea = document.getElementById("ingredients");
const cuisineSelect       = document.getElementById("cuisine");
const dietarySelect       = document.getElementById("dietary");
const mealTypeSelect      = document.getElementById("meal_type");
const generateBtn         = document.getElementById("generateBtn");
const copyBtn             = document.getElementById("copyBtn");
const newRecipeBtn        = document.getElementById("newRecipeBtn");
const chipList            = document.getElementById("chipList");

const emptyState    = document.getElementById("emptyState");
const loadingState  = document.getElementById("loadingState");
const errorState    = document.getElementById("errorState");
const errorMsg      = document.getElementById("errorMsg");
const recipeContent = document.getElementById("recipeContent");
const recipeBody    = document.getElementById("recipeBody");

// ── Ingredient chip quick-add ───────────────────────────────────────────────
chipList.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;

  const ingredient = chip.dataset.ingredient;
  const current = ingredientsTextarea.value.trim();

  // Toggle chip active state
  chip.classList.toggle("active");

  if (chip.classList.contains("active")) {
    // Add ingredient
    ingredientsTextarea.value = current
      ? current + ", " + ingredient
      : ingredient;
  } else {
    // Remove ingredient (handles comma patterns gracefully)
    const parts = ingredientsTextarea.value
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.toLowerCase() !== ingredient.toLowerCase());
    ingredientsTextarea.value = parts.join(", ");
  }
});

// ── State helpers ───────────────────────────────────────────────────────────
function showState(name) {
  emptyState.classList.add("hidden");
  loadingState.classList.add("hidden");
  errorState.classList.add("hidden");
  recipeContent.classList.add("hidden");

  if (name === "empty")   emptyState.classList.remove("hidden");
  if (name === "loading") loadingState.classList.remove("hidden");
  if (name === "error")   errorState.classList.remove("hidden");
  if (name === "recipe")  recipeContent.classList.remove("hidden");
}

// ── Markdown-like renderer ──────────────────────────────────────────────────
/**
 * Converts the Granite recipe text (using **bold** markers and numbered lists)
 * into styled HTML without any external dependency.
 */
function renderRecipe(text) {
  // Normalise line endings
  const lines = text.replace(/\r\n/g, "\n").split("\n");

  let html = "";
  let inUl = false;
  let inOl = false;
  let inTips = false;

  const closeList = () => {
    if (inUl) { html += "</ul>"; inUl = false; }
    if (inOl) { html += "</ol>"; inOl = false; }
  };

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim();
    if (!line) { closeList(); html += "<br>"; continue; }

    // Bold field extraction helpers
    const boldField = (label) => {
      const re = new RegExp(`\\*\\*${label}:\\*\\*\\s*(.+)`, "i");
      const m = line.match(re);
      return m ? m[1].trim() : null;
    };

    // Recipe Name
    const name = boldField("Recipe Name");
    if (name) {
      closeList();
      html += `<div class="recipe-name">${escHtml(name)}</div>`;
      continue;
    }

    // Description
    const desc = boldField("Description");
    if (desc) {
      closeList();
      html += `<p class="recipe-description">${escHtml(desc)}</p>`;
      continue;
    }

    // Meta fields (Prep Time, Cook Time, Servings)
    const prepTime  = boldField("Prep Time");
    const cookTime  = boldField("Cook Time");
    const servings  = boldField("Servings");
    if (prepTime || cookTime || servings) {
      closeList();
      if (i === 0 || !lines[i - 1].match(/\*\*(Prep|Cook|Servings)/i)) {
        html += `<div class="recipe-meta">`;
      }
      if (prepTime)  html += `<span class="recipe-meta-item">⏱ <strong>Prep:</strong>&nbsp;${escHtml(prepTime)}</span>`;
      if (cookTime)  html += `<span class="recipe-meta-item">🔥 <strong>Cook:</strong>&nbsp;${escHtml(cookTime)}</span>`;
      if (servings)  html += `<span class="recipe-meta-item">🍽 <strong>Serves:</strong>&nbsp;${escHtml(servings)}</span>`;
      const next = lines[i + 1] ? lines[i + 1].trim() : "";
      if (!next.match(/\*\*(Prep|Cook|Servings)/i)) html += `</div>`;
      continue;
    }

    // Section headings: **Ingredients:**, **Instructions:**, **Chef's Tips:**
    const sectionMatch = line.match(/^\*\*([^*]+):\*\*\s*$/);
    if (sectionMatch) {
      closeList();
      const sectionName = sectionMatch[1].trim();
      inTips = /tip/i.test(sectionName);
      if (inTips) {
        html += `<div class="tip-box"><p class="recipe-section-title">${escHtml(sectionName)}</p>`;
      } else {
        html += `<p class="recipe-section-title">${escHtml(sectionName)}</p>`;
      }
      continue;
    }

    // Numbered list item (instructions)
    const olMatch = line.match(/^(\d+)\.\s+(.+)/);
    if (olMatch) {
      if (!inOl) { closeList(); html += "<ol>"; inOl = true; }
      html += `<li>${inlineBold(escHtml(olMatch[2]))}</li>`;
      continue;
    }

    // Bullet list item (ingredients / tips)
    const ulMatch = line.match(/^[-•*]\s+(.+)/);
    if (ulMatch) {
      if (!inUl) { closeList(); html += "<ul>"; inUl = true; }
      html += `<li>${inlineBold(escHtml(ulMatch[1]))}</li>`;
      continue;
    }

    // Plain paragraph line
    closeList();
    html += `<p>${inlineBold(escHtml(line))}</p>`;
  }

  closeList();
  if (inTips) html += "</div>";

  return html;
}

function escHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineBold(str) {
  // Convert **text** → <strong>text</strong>
  return str.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

// ── Generate recipe ─────────────────────────────────────────────────────────
generateBtn.addEventListener("click", async () => {
  const ingredients = ingredientsTextarea.value.trim();
  if (!ingredients) {
    showState("error");
    errorMsg.textContent = "Please enter at least one ingredient.";
    return;
  }

  showState("loading");
  generateBtn.disabled = true;

  try {
    const response = await fetch("/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ingredients,
        cuisine:   cuisineSelect.value,
        dietary:   dietarySelect.value,
        meal_type: mealTypeSelect.value,
      }),
    });

    const data = await response.json();

    if (!response.ok || data.error) {
      showState("error");
      errorMsg.textContent = data.error || "An unexpected error occurred.";
      return;
    }

    recipeBody.innerHTML = renderRecipe(data.recipe);
    showState("recipe");
  } catch (err) {
    showState("error");
    errorMsg.textContent = "Network error — please check your connection and try again.";
  } finally {
    generateBtn.disabled = false;
  }
});

// ── Copy recipe ─────────────────────────────────────────────────────────────
copyBtn.addEventListener("click", async () => {
  const text = recipeBody.innerText || recipeBody.textContent;
  try {
    await navigator.clipboard.writeText(text);
    copyBtn.classList.add("copied");
    copyBtn.textContent = "✓ Copied!";
    setTimeout(() => {
      copyBtn.classList.remove("copied");
      copyBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M5 2a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V2zm-3 3a1 1 0 0 1 1-1h.5v8.5a1.5 1.5 0 0 0 1.5 1.5H11v.5a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>
      </svg> Copy`;
    }, 2000);
  } catch {
    copyBtn.textContent = "Copy failed";
  }
});

// ── New recipe ───────────────────────────────────────────────────────────────
newRecipeBtn.addEventListener("click", () => {
  generateBtn.click();
});

// ── Allow Enter key in textarea to not submit (Shift+Enter = newline) ────────
ingredientsTextarea.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    generateBtn.click();
  }
});
