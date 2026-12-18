# STUART

An offline cookbook with 24 illustrated recipes, ingredient matching, cooking timers, weekly meal planning and shopping lists.

Enter the ingredients you have, choose a dish, adjust the serving count and follow one step at a time. Your own recipes, photos and notes stay on your PC.

**[Download for Windows x64](https://github.com/mailashvanth-prog/STUART/releases/latest/download/STUART-Setup.exe)** · [Release notes and SHA-256](https://github.com/mailashvanth-prog/STUART/releases)

The installer is unsigned. Windows may show a publisher warning.

![STUART on Windows](docs/preview.jpg)

## Cooking
- Kitchen search matches recipe names, ingredients and cuisines. The cookbook starts with 24 dishes. Photos are illustrations. Ingredients and methods are the recipe to follow. Calorie estimates are approximate. The “No dairy listed” option is an ingredient filter on built-in dishes, not an allergen guarantee.
- Choose a dish, change servings, tick ingredients, save favourites, rate dishes and add personal notes. Ingredient amounts scale. Cooking times stay as written. Adjust for batch size and your equipment.
- Start cooking opens one instruction at a time. Use arrow keys to navigate and F11 for full screen. The clock in the header manages multiple timers. Keep the app running and PC awake for alerts. Windows notification settings affect notifications. Timer state is saved locally.
- Pantry matches names, not quantities. Type comma-separated ingredients or use the buttons. Keep prepared ingredients distinct from raw ones. Choose cooked rice when using cooked rice.
- Meal planner supports breakfast, lunch, snack and dinner. Choose a week to see its consolidated shopping list. Extra recipes added from a dish stay on the list across weeks until removed with the X. Pantry items are marked so you can check supply. Only the same units are summed.
- My recipes supports ingredients in the format "1.5 cups milk" or "2 - tomatoes". Begin a step with [5] for a suggested five-minute timer. Each recipe can have one local photo, saved as a JPEG copy up to 1152 pixels. Keep your originals.
- Flavour lab combines taste descriptions and lets you make 81 different ready-to-eat bowl combinations for two. These are local combinations, not AI recipes.
- User data stays on the current Windows profile. There is no cloud backup. Copy the STUART profile directory under Windows Roaming AppData with the app closed if you need a local backup.

## Development
Use Windows x64, Node.js 24 and npm. Run npm ci and npm run build, then npm start. If the Electron binary installer was skipped, run node node_modules/electron/install.js. Run node test.cjs to use an isolated local profile for smoke testing. Run npm run package for the NSIS installer. Development dependency installation and initial packaging can require internet access. The packaged application does not.

The original chef, character poses, kitchen scene and dish artwork were generated for this app. The scene is illustrated with animated steam, a book-opening transition, step-specific character art and animated flavour particles. Font and icon licenses are under app.
