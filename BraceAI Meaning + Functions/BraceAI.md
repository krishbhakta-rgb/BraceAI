# **BraceAI**

*An AI food scanner that tells you whether a food is safe to eat with braces.*  
**Author:** Krish Bhakta  |  **Level:** L3  |  **Type:** App Concept / Capstone Doc

## ---

**1\. What BraceAI Is**

BraceAI is a mobile app that lets a user scan their food with their phone camera and instantly find out whether it is safe to eat with braces. Instead of guessing whether a snack will bend a wire or pop a bracket, the user just points the camera at the food and BraceAI does the thinking.  
For each food, BraceAI gives a clear safety read-out across four qualities:

> * **Safe** — an overall “can I eat this?” verdict (Safe / Caution / Avoid).  
> * **Sticky** — how likely the food is to stick to brackets and wires (like caramel or gum).  
> * **Corrosive** — how acidic or staining the food is, which can wear on the braces and teeth over time.  
> * **Hard** — how much bite force it takes, since hard foods can snap wires or knock off brackets.

The goal is simple: take the confusion out of eating with braces so the user protects their braces without having to memorize a long list of “do not eat” foods.

## **2\. How BraceAI Works**

BraceAI follows the same friction-free idea that made Cal AI popular — no typing, no searching, just a photo.

> 1. **Scan.** The user opens the camera and points it at the food, scans a barcode on packaged food, or scans a nutrition/ingredient label.  
> 2. **Analyze.** An AI model identifies the food and estimates its texture and properties (softness, stickiness, acidity, hardness).  
> 3. **Rate.** BraceAI returns the four ratings — Safe, Sticky, Corrosive, and Hard — on a clean results card.  
> 4. **Correct & learn.** If the AI gets a food wrong, the user can edit or give feedback, which helps the model improve over time.

Like Cal AI, the app should be **fast** (a result in a few seconds) and **accurate**, improving from user feedback.

## **3\. How BraceAI Correlates to Cal AI — Core Functions**

BraceAI keeps Cal AI’s exact scanning engine and interaction style, but swaps the *output* from calories/macros to braces safety. Every Cal AI function has a matching BraceAI function:

| Cal AI Function | BraceAI Equivalent |
| :---- | :---- |
| Photo scan of a meal to estimate calories | Photo scan of a food to rate braces safety |
| Barcode scanning for packaged goods | Barcode scanning to look up a food’s texture/acidity |
| Nutrition-label scanning | Ingredient/label scanning (spot sticky sugars, hard nuts, acids) |
| Outputs: Calories, Protein, Carbs, Fat | Outputs: Safe, Sticky, Corrosive, Hard |
| AI correction loop (edit ingredients / give feedback) | AI correction loop (fix a wrong food, improve ratings) |
| Daily targets & goals from onboarding | Braces profile from onboarding (braces type, how strict to be) |
| Milestones & badges for streaks | Badges for “brace-safe streaks” (days without risky foods) |
| \~90% accuracy, improves with feedback | Same goal: fast, accurate, self-improving |

## **4\. How BraceAI Correlates to Cal AI — GUI / UI**

The design plan is to copy Cal AI’s look and feel almost exactly, and only change what the app is measuring. That means matching the layout, the settings page, and the background color, while keeping the same clean, minimalist style.

### **Layout & Dashboard**

Copy Cal AI’s clean central dashboard: one or two big numbers front and center with soft progress rings, plenty of white space, and rounded cards. Where Cal AI shows a calorie ring, BraceAI shows a **Braces Safety** ring, and where Cal AI swipes to fiber/sodium, BraceAI swipes between the Sticky, Corrosive, and Hard scores.

### **Settings Page**

Match Cal AI’s settings page layout exactly — same list style, same section grouping, same toggles — but replace the nutrition/goal options with braces options (braces type, sensitivity level, reminders, feedback/correction history).

### **Background Color & Minimalist Style**

Use the same background color as Cal AI and the same minimalist look: limited color palette, large legible numbers, rounded cards, and lots of empty space so the important result “pops.” The complexity stays hidden — the AI does the heavy lifting and the screen only shows the result plus a tap or two to correct it.

### **Onboarding**

Reuse Cal AI’s long, quiz-style onboarding flow to build personalization and investment — but ask braces questions (type of braces, how long you’ve had them, how careful you want to be) instead of diet questions.

## **5\. Design Requirements**

> * **Clean SFX & VFX:** subtle sounds and smooth animations on scan, result reveal, and badge unlocks — polished but never distracting.  
> * **Minimalist background:** matches Cal AI’s clean, low-clutter background.  
> * **Fast:** a result should appear within a few seconds of scanning.  
> * **Accurate:** reliable ratings that get better as users give feedback.

## **6\. One-Line Summary**

**BraceAI \= Cal AI’s exact scan-and-show experience, re-pointed from “how many calories is this?” to “can I safely eat this with braces?”**