"use server";
import OpenAI from "openai";
import OSS from 'ali-oss';
import { v4 as uuidv4 } from 'uuid';

// Configuration
const base_url = process.env.BASE_URL;
const apiKey = process.env.API_KEY;

// Configured only when the Alibaba Model Studio key and endpoint are set.
const aiConfigured = () => !!(apiKey && base_url);

// Lazy client: the OpenAI SDK throws in its constructor when apiKey is missing,
// which used to crash every server action on a machine without keys.
const getOpenAI = () => new OpenAI({ apiKey, baseURL: base_url });

const ossConfigured = () =>
  !!(
    process.env.OSS_REGION &&
    process.env.OSS_ACCESS_KEY_ID &&
    process.env.OSS_ACCESS_SECRET_KEY &&
    process.env.BUCKET_NAME
  );

// Define a tool for extracting structured nutrition facts
const nutritionTool = {
  "type": "function",
  "function": {
    "name": "extract_nutrition_facts",
    "description": "Extracts structured nutritional information, ingredients, risk levels with explanations, and health recommendations for a given food item, tailored to multiple illnesses.",
    "parameters": {
      "type": "object",
      "properties": {
        "sicknesses": {
          "type": "array",
          "items": {
            "type": "string",
            "enum": ["high blood pressure", "gout", "diabetes", "heart disease", "obesity", "none"]
          },
          "description": "An array of specific illnesses or conditions of the user (e.g., gout, diabetes)."
        },
        "prompts": {"type":"string", "description":"Additional prompts if have and generate based on this prompt please if not blank"},
        "kcal": { "type": "number", "description": "The total calories (kcal) in the food item, look at the prompts as well to estimate addons calories." },
        "protein": { "type": "number", "description": "The amount of protein (in grams) in the food item." },
        "carbs": { "type": "number", "description": "The amount of carbohydrates (in grams) in the food item." },
        "fat": { "type": "number", "description": "The amount of fat (in grams) in the food item." },
        "sugar": { "type": "number", "description": "The amount of sugar (in grams) in the food item." },
        "fiber": { "type": "number", "description": "The amount of dietary fiber (in grams) in the food item." },
        "sodium": { "type": "number", "description": "The amount of sodium (in milligrams) in the food item." },
        "purines": { "type": "number", "description": "The estimated purine content (in milligrams) in the food item." },
        "ingredients": {
          "type": "array",
          "items": { "type": "string" },
          "description": "A list of key ingredients identified in the food item."
        },
        "highPurineIngredients": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "ingredient": { "type": "string", "description": "The name of the high-purine ingredient." },
              "purineLevel": { "type": "number", "description": "The estimated purine level of the ingredient (mg/100g)." }
            },
            "required": ["ingredient", "purineLevel"]
          },
          "description": "A list of ingredients with high purine levels and their estimated purine content."
        },
        "riskLevels": {
          "type": "object",
          "additionalProperties": {
            "type": "object",
            "properties": {
              "level": {
                "type": "string",
                "enum": ["Low", "Moderate", "High"],
                "description": "The risk level for this specific illness."
              },
              "reason": {
                "type": "string",
                "description": "Detailed explanation of why this risk level was assigned, referencing specific nutrients or ingredients and prompts."
              }
            },
            "required": ["level", "reason"]
          },
          "description": "An object mapping each illness to its risk assessment with detailed reasoning."
        },
        "recommendations": {
          "type": "object",
          "additionalProperties": {
            "type": "array",
            "items": { "type": "string" }
          },
          "description": "An object mapping each illness to its respective recommendations."
        }
      },
      "required": [
        "sicknesses",
        "prompts",
        "kcal",
        "protein",
        "carbs",
        "fat",
        "sugar",
        "fiber",
        "sodium",
        "purines",
        "ingredients",
        "highPurineIngredients",
        "riskLevels",
        "recommendations"
      ]
    }
  }
}

// Main function to connect and analyze food image
export const connectionToMuhammadAli = async (sicknesses, imageUrl, prompt) => {
  if (!aiConfigured()) return demoNutrition(sicknesses, prompt);
  try {
    // Define the messages for the chat completion
    const messages = [
      {
        role: "user",
        content: [
          { type: "text", text: `Can you tell me the food nutrition of the image and from this prompt - ${prompt}, tailored for ${sicknesses.join(", ")}?` },
          {
            type: "image_url",
            image_url: {
              url: imageUrl,
            },
          },
        ],
      },
    ];

    // Call the OpenAI API with tool calling enabled
    const response = await getOpenAI().chat.completions.create({
      model: process.env.VISION_MODEL || "qwen2.5-vl-72b-instruct", // Use the appropriate model
      max_tokens: 1000,
      tools: [nutritionTool], // Enable tool calling
      messages: messages,
    });

    // Extract the tool call response
    const toolCalls = response.choices[0]?.message?.tool_calls;
    if (toolCalls && toolCalls.length > 0) {
      const toolCall = toolCalls[0];
      if (toolCall.function.name === "extract_nutrition_facts") {
        const nutritionFacts = JSON.parse(toolCall.function.arguments);

        // Log and return the structured nutrition facts
        console.log(nutritionFacts);
        return nutritionFacts;
      }
    }

    // If no tool call was made, log the raw response
    console.log(JSON.stringify(response));
    
    return JSON.stringify(response);
  } catch (error) {
    console.error("Error during analysis, using demo estimate:", error.message);
    return demoNutrition(sicknesses, prompt);
  }
};

// Nutrition estimate used when no AI key is set. Not a medical tool: it is a
// fixed sample meal table so the flow (upload -> analysis -> cards) can be tried.
const DEMO_MEALS = [
  { keys: ["chicken rice", "hainanese"], name: "Chicken rice", kcal: 620, protein: 32, carbs: 78, fat: 20, sugar: 4, fiber: 2, sodium: 1100, purines: 130, ingredients: ["Steamed chicken", "Jasmine rice", "Cucumber", "Chilli sauce", "Sesame oil"], highPurineIngredients: [{ ingredient: "Steamed chicken", purineLevel: 130 }] },
  { keys: ["nasi lemak", "sambal", "ikan bilis"], name: "Nasi lemak", kcal: 710, protein: 22, carbs: 85, fat: 32, sugar: 9, fiber: 4, sodium: 1350, purines: 150, ingredients: ["Coconut rice", "Fried chicken", "Sambal", "Peanuts", "Ikan bilis", "Boiled egg"], highPurineIngredients: [{ ingredient: "Fried chicken", purineLevel: 150 }, { ingredient: "Ikan bilis", purineLevel: 280 }] },
  { keys: ["laksa", "noodle", "noodles", "prawn"], name: "Laksa", kcal: 590, protein: 24, carbs: 62, fat: 26, sugar: 6, fiber: 3, sodium: 1600, purines: 170, ingredients: ["Rice noodles", "Prawns", "Coconut broth", "Fish cake", "Tofu puffs"], highPurineIngredients: [{ ingredient: "Prawns", purineLevel: 180 }, { ingredient: "Fish cake", purineLevel: 140 }] },
  { keys: ["salad", "greens", "bowl", "healthy"], name: "Chicken salad bowl", kcal: 320, protein: 18, carbs: 28, fat: 14, sugar: 6, fiber: 9, sodium: 480, purines: 60, ingredients: ["Mixed greens", "Grilled chicken", "Cherry tomato", "Olive oil", "Chickpeas"], highPurineIngredients: [] },
  { keys: ["burger", "fries", "fast food"], name: "Cheeseburger and fries", kcal: 850, protein: 35, carbs: 72, fat: 45, sugar: 14, fiber: 3, sodium: 1450, purines: 140, ingredients: ["Beef patty", "Bun", "Cheese", "Fries", "Ketchup"], highPurineIngredients: [{ ingredient: "Beef patty", purineLevel: 140 }] },
  { keys: ["fish soup", "fish", "soup", "porridge"], name: "Fish soup", kcal: 380, protein: 34, carbs: 30, fat: 10, sugar: 3, fiber: 2, sodium: 900, purines: 120, ingredients: ["White fish", "Ginger broth", "Tofu", "Tomato", "Spring onion"], highPurineIngredients: [{ ingredient: "White fish", purineLevel: 120 }] },
];

const demoNutrition = (sicknesses = [], prompt = "") => {
  const text = String(prompt || "").toLowerCase();
  const meal = DEMO_MEALS.find((m) => m.keys.some((k) => text.includes(k))) || DEMO_MEALS[0];
  const large = /(large|extra|upsize|more rice|big)/.test(text);
  const f = large
    ? { ...meal, kcal: Math.round(meal.kcal * 1.3), carbs: Math.round(meal.carbs * 1.3), sodium: Math.round(meal.sodium * 1.15) }
    : meal;
  const list = (sicknesses || []).filter((x) => x && x !== "none");
  const conditions = list.length ? list : ["none"];
  const riskLevels = {};
  const recommendations = {};
  for (const c of conditions) {
    const k = String(c).toLowerCase();
    let level = "Low";
    let reason = `${f.name} is a mixed dish with moderate portions.`;
    let recs = ["Keep the portion to one serving.", "Drink water instead of sweet drinks.", "Add vegetables to the meal."];
    if (k.includes("diabetes")) {
      level = f.sugar >= 10 ? "High" : f.carbs >= 60 ? "Moderate" : "Low";
      reason = `About ${f.carbs} g carbs and ${f.sugar} g sugar in this portion.`;
      recs = ["Eat the protein and vegetables first.", "Halve the rice or noodles.", "Skip sugary drinks and dessert.", "Take a 10 minute walk after eating."];
    } else if (k.includes("blood pressure") || k.includes("hypertension")) {
      level = f.sodium >= 1200 ? "High" : f.sodium >= 700 ? "Moderate" : "Low";
      reason = `About ${f.sodium} mg sodium in this portion.`;
      recs = ["Ask for less sauce, salt and gravy.", "Leave out the soup or gravy.", "Add fresh vegetables or fruit.", "Compare sodium on labels."];
    } else if (k.includes("gout")) {
      level = f.purines >= 150 ? "High" : f.purines >= 100 ? "Moderate" : "Low";
      reason = `About ${f.purines} mg purines in this portion.`;
      recs = ["Limit the high-purine parts to a small piece.", "Drink plenty of water.", "Avoid alcohol with the meal.", "Have low-fat dairy or vegetables on the side."];
    } else if (k.includes("heart")) {
      level = f.fat >= 35 || f.sodium >= 1200 ? "High" : f.fat >= 20 ? "Moderate" : "Low";
      reason = `About ${f.fat} g fat and ${f.sodium} mg sodium in this portion.`;
      recs = ["Choose grilled or steamed food over fried.", "Use less oil and salty sauce.", "Add fruit and vegetables.", "Keep fried sides to a small portion."];
    } else if (k.includes("obesity") || k.includes("weight")) {
      level = f.kcal >= 750 ? "High" : f.kcal >= 500 ? "Moderate" : "Low";
      reason = `About ${f.kcal} kcal in this portion.`;
      recs = ["Fill half the plate with vegetables.", "Choose a smaller portion of rice or noodles.", "Pick water or unsweetened tea.", "Eat slowly and stop when full."];
    } else if (k === "none") {
      reason = `${f.name} gives ${f.kcal} kcal, ${f.protein} g protein and ${f.carbs} g carbs.`;
      recs = ["Balance the plate with vegetables.", "Drink water.", "Vary meals across the week."];
    }
    riskLevels[c] = { level, reason };
    recommendations[c] = recs;
  }
  return {
    sicknesses: conditions,
    prompts: prompt || "",
    kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat,
    sugar: f.sugar, fiber: f.fiber, sodium: f.sodium, purines: f.purines,
    ingredients: ["Sample: " + f.name, ...f.ingredients],
    highPurineIngredients: f.highPurineIngredients || [],
    riskLevels,
    recommendations,
    demo: true,
  };
};

const getOSSClient = () =>
  new OSS({
    region: process.env.OSS_REGION,
    accessKeyId: process.env.OSS_ACCESS_KEY_ID,
    accessKeySecret: process.env.OSS_ACCESS_SECRET_KEY,
    bucket: process.env.BUCKET_NAME,
  });

// Upload file to Alibaba OSS
export async function uploadToOSS(formData) {
  try {
    const file = formData.get('file'); // Get the uploaded file

    if (!file) {
      throw new Error('No file uploaded.');
    }

    // Generate a unique file name
    const safeName = (file.name || "food.jpg").replace(/[^a-zA-Z0-9._-]/g, "_");
    const fileName = `${uuidv4()}-${safeName}`;

    // Convert the file to a Buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Without OSS settings, keep the image in .data/uploads and serve it through /api/uploads.
    if (!ossConfigured()) {
      const { mkdir, writeFile } = await import("node:fs/promises");
      const path = await import("node:path");
      const dir = path.join(process.cwd(), ".data", "uploads");
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, fileName), buffer);
      return { success: true, url: `/api/uploads/${fileName}` };
    }

    // Upload the file to OSS
    const result = await getOSSClient().put(fileName, buffer);

    // Return the OSS URL
    return { success: true, url: result.url };
  } catch (error) {
    console.error(error);
    return { success: false, error: error.message };
  }
}

// ✅ Reusable modular version of the nutrition extractor
export async function getNutritionFacts({ imageUrl, prompt, sicknesses }) {
  if (!aiConfigured()) {
    return { success: true, data: demoNutrition(sicknesses, prompt), demo: true };
  }
  try {
    const messages = [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `
Can you analyze this food image and provide detailed nutritional information based on this prompt: "${prompt}"?
The user has the following health concerns: ${sicknesses.join(", ")}.
Please extract total values (not per serving) and tailor risk levels accordingly.
            `.trim(),
          },
          {
            type: "image_url",
            image_url: { url: imageUrl },
          },
        ],
      },
    ];

    const response = await getOpenAI().chat.completions.create({
      model: process.env.VISION_MODEL || "qwen2.5-vl-72b-instruct",
      max_tokens: 1500,
      tools: [nutritionTool],
      tool_choice: "auto",
      messages,
    });

    const toolCall = response.choices[0]?.message?.tool_calls?.[0];

    if (!toolCall || toolCall.function.name !== "extract_nutrition_facts") {
      throw new Error("Tool function not called or improperly returned.");
    }

    const data = JSON.parse(toolCall.function.arguments);

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error("Error getting nutrition facts:", error);
    return {
      success: false,
      error: error.message || "An unexpected error occurred.",
    };
  }
}
