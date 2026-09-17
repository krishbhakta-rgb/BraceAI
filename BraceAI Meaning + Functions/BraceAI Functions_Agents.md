# **BraceAI — Functions / Agents**

*Every screen, every button, and what happens when it is pressed.*  
**Author:** Krish Bhakta  |  **Level:** L3  |  **Type:** Build Spec (companion to the BraceAI concept doc)

## ---

**0\. How to Read This Doc**

Every screen in the app gets its own section. Inside each section is a table with three columns:

> * **Control** — the exact thing the user taps, swipes, or types into.  
> * **Function** — the name a developer would give that function in code.  
> * **What It Does** — what actually happens, step by step, when the control is used.

**Naming rules used in this doc:**

> * onSomethingTap() — fires on a single tap.  
> * onSomethingLongPress() — fires on press-and-hold.  
> * onSomethingSwipe() — fires on a swipe gesture.  
> * onSomethingChange() — fires when a toggle, slider, or text field changes value.  
> * agentSomething() — a background AI or data job, not a button. These are collected in Section 14\.

**Four core outputs** that most functions read or write: **Safe** (Safe / Caution / Avoid), **Sticky** (0–100), **Corrosive** (0–100), **Hard** (0–100).

## ---

**1\. Global Functions (Live on Every Screen)**

These are not tied to one page. They are wired once and reused everywhere so behavior stays identical across the app.

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Back arrow (top-left) | onBackTap() | Pops the current screen off the navigation stack and returns to the previous one. If the screen has unsaved edits, it first calls confirmDiscardChanges(). |
| Close "X" (top-right of modals) | onCloseModalTap() | Dismisses the modal sheet with a slide-down animation. Discards anything not explicitly saved. |
| Any swipe-down on a sheet | onSheetDragDismiss() | Same as close. Cancels if the user drags less than 40% of the sheet height. |
| Pull down on any list | onPullToRefresh() | Re-fetches that screen's data from the server, shows a spinner, then plays a soft haptic when done. |
| Any toast / snackbar | showToast(message, type) | Displays a rounded message bar at the top for 2.5 seconds. Types: success, warning, error. |
| Any button press (system-wide) | playTapFeedback() | Plays the light haptic and the click SFX — but only if Sounds and Haptics are ON in Settings. |
| Loss of internet | onConnectionLost() | Drops a thin offline banner under the status bar and switches scanning into queued-offline mode. |

## ---

**2\. Auth Screens**

### **2.1 Splash / Launch Screen**

No buttons. It exists only to decide where the user goes next.

| Control | Function | What It Does |
| :---- | :---- | :---- |
| (auto, on open) | checkAuthState() | Looks for a saved login token. Logged in and onboarded → Home. Logged in but not onboarded → Onboarding Q1. No token → Welcome screen. |
| (auto, on open) | preloadAssets() | Loads the logo animation, fonts, and the cached scan model so the first scan is fast. |

### **2.2 Welcome Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "Get Started" (big black pill button) | onGetStartedTap() | Sends a brand-new user straight into Onboarding Question 1\. Account creation happens later, at the end of onboarding. |
| "I already have an account" | onExistingAccountTap() | Opens the Sign In screen. |
| Terms of Service link | onTermsTap() | Opens the Terms in an in-app browser sheet. |
| Privacy Policy link | onPrivacyTap() | Opens the Privacy Policy in an in-app browser sheet. |

### **2.3 Sign Up Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "Continue with Apple" | onAppleSignUpTap() | Launches Apple's sign-in sheet, receives the token, creates the account, and jumps to the profile-building loader. |
| "Continue with Google" | onGoogleSignUpTap() | Same flow as Apple, using Google's OAuth sheet. |
| "Continue with Email" | onEmailSignUpTap() | Expands the email and password fields below the buttons. |
| Email text field | onEmailChange(text) | Live-validates the format. Shows a red outline and "Enter a valid email" if it fails. |
| Password text field | onPasswordChange(text) | Live-checks strength (8+ characters, one number). Draws a small strength bar under the field. |
| Eye icon in password field | onTogglePasswordVisibility() | Flips the password between hidden dots and plain text. Icon swaps between eye and crossed-eye. |
| "Create Account" button | onCreateAccountSubmit() | Disabled and greyed out until both fields are valid. On tap: shows a spinner, creates the account, sends the verification code, then opens the Verify Email screen. |
| "Sign in instead" link | onSwitchToSignInTap() | Slides over to the Sign In screen, carrying the typed email across. |

### **2.4 Sign In Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Apple / Google buttons | onAppleSignInTap() / onGoogleSignInTap() | Signs the user in through the provider and restores their saved braces profile and scan history. |
| Email \+ password fields | onSignInFieldChange(field, text) | Stores the typed value and enables the Sign In button once both fields have content. |
| "Sign In" button | onSignInSubmit() | Sends credentials to the server. Success → Home. Failure → shakes the card and shows "Email or password is incorrect." |
| "Forgot password?" | onForgotPasswordTap() | Opens the Forgot Password screen with the email pre-filled if one was typed. |
| "Create an account" | onSwitchToSignUpTap() | Opens the Sign Up screen. |

### **2.5 Forgot Password Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Email field | onResetEmailChange(text) | Validates the email format. |
| "Send Reset Link" | onSendResetLinkTap() | Emails a reset link, then shows a confirmation screen. Always shows the same confirmation even if the email is not registered, so nobody can fish for valid accounts. |
| "Resend" link | onResendResetTap() | Sends the email again. Locks itself for 60 seconds and counts down on the button label. |

### **2.6 Verify Email / Code Entry Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| 6 code boxes | onCodeDigitChange(index, digit) | Auto-advances to the next box on each digit, and auto-submits once the sixth digit is typed. |
| Backspace on an empty box | onCodeBackspace(index) | Jumps focus back to the previous box and clears it. |
| "Verify" button | onVerifyCodeSubmit() | Checks the code. Correct → next step. Wrong → boxes turn red and shake, code clears. |
| "Resend code" | onResendCodeTap() | Issues a fresh code and starts a 60-second cooldown. |
| "Change email" | onChangeEmailTap() | Returns to Sign Up so the address can be corrected. |

### **2.7 Reset Password Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| New password field | onNewPasswordChange(text) | Checks strength rules and shows the strength bar. |
| Confirm password field | onConfirmPasswordChange(text) | Checks that both fields match; shows "Passwords do not match" if not. |
| "Update Password" | onUpdatePasswordSubmit() | Saves the new password, signs the user out of all other devices, then sends them to Sign In with a success toast. |

### **2.8 Sign Out & Delete Account**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "Sign Out" | onSignOutTap() | Shows a confirm dialog. On confirm, clears the token and local cache and returns to the Welcome screen. |
| "Delete Account" | onDeleteAccountTap() | Opens a red warning sheet explaining that scans, custom foods, and streaks are permanently erased. |
| "Yes, delete everything" | onConfirmDeleteAccount() | Requires the user to type DELETE, then wipes the server record and returns to Welcome. |

## ---

**3\. Onboarding Flow (Quiz Style)**

### **3.1 Shared Onboarding Chrome (on every question screen)**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Progress bar at top | updateOnboardingProgress(step) | Fills the bar a little further with each answered question so the user can see how close the end is. |
| Back arrow | onOnboardingBackTap() | Returns to the previous question with the old answer still selected. |
| Answer option chip | onOptionSelect(optionId) | Highlights the chosen chip, plays a soft haptic, deselects the others, and enables the Continue button. |
| "Continue" button | onOnboardingContinueTap() | Saves the answer to the local profile draft and slides in the next question. |

### **3.2 Question 1 — Braces Type**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "Metal braces" chip | onBracesTypeSelect("metal") | Sets the profile to metal brackets. The rating engine will weight Hard and Sticky most heavily. |
| "Ceramic braces" chip | onBracesTypeSelect("ceramic") | Sets ceramic. Bumps the weight on Corrosive because ceramic stains more easily. |
| "Clear aligners" chip | onBracesTypeSelect("aligners") | Sets aligners. Softens Hard warnings since trays come out to eat, but keeps staining warnings. |
| "Retainer" chip | onBracesTypeSelect("retainer") | Sets retainer mode — the most relaxed weighting of the four. |
| "I'm not sure" chip | onBracesTypeSelect("unknown") | Falls back to the strictest default (metal) so the app never under-warns someone. |

### **3.3 Question 2 — How Long You've Had Them**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Date wheel / picker | onBracesStartDateChange(date) | Stores the month and year the braces went on and calculates "time in braces" for the Home screen. |
| "Just got them" shortcut | onQuickDateSelect("new") | Sets the date to today and flags the user as new, which turns on extra tips for the first two weeks. |
| "Skip" | onSkipQuestionTap() | Leaves the field blank and moves on. Nothing breaks; the app just hides the countdown card. |

### **3.4 Question 3 — Sensitivity / How Strict**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Strictness slider (1–3) | onSensitivityChange(level) | 1 \= Relaxed, 2 \= Balanced, 3 \= Very Careful. This directly shifts the cutoff line between Safe, Caution, and Avoid. |
| Live preview card | previewSensitivityExample(level) | Updates a sample food under the slider in real time, so the user sees that popcorn reads Caution at level 1 and Avoid at level 3\. |

### **3.5 Question 4 — What You Want Out of It**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Multi-select goal chips | onGoalToggle(goalId) | Allows more than one selection (avoid emergencies, keep teeth white, stop guessing, eat out safely). Chosen goals decide which badges and reminders turn on. |

### **3.6 Question 5 — Where You Heard About BraceAI**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Source chips | onReferralSourceSelect(source) | Logs the answer for analytics only. Never affects app behavior. |
| "Enter referral code" | onReferralCodeSubmit(code) | Validates the code and, if valid, grants a free trial extension and shows a confetti animation. |

### **3.7 Notification Permission Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "Turn on reminders" | onRequestNotificationPermission() | Triggers the system permission popup. If granted, schedules the default daily check-in reminder. |
| "Maybe later" | onSkipNotificationTap() | Moves on without asking the system. The toggle stays available in Settings. |

### **3.8 Camera Permission Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "Allow camera" | onRequestCameraPermission() | Triggers the system camera popup. This is required — without it, scanning cannot work. |
| "Why do you need this?" | onCameraExplainerTap() | Expands a short paragraph explaining that photos are used only to identify the food. |
| (permission denied) | onCameraDenied() | Shows a screen with an "Open Settings" button that deep-links to the phone's app settings. |

### **3.9 Building Your Profile Loader**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| (auto) | buildBracesProfile() | Takes every onboarding answer and produces the user's personal rating weights. Runs a staged progress animation with lines like "Setting your stickiness limit…" |
| (auto, on finish) | onProfileReady() | Plays the success chime and reveals a summary card of the profile before continuing. |

### **3.10 Paywall / Subscription Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Monthly plan card | onPlanSelect("monthly") | Highlights the monthly plan and updates the price shown on the main button. |
| Yearly plan card | onPlanSelect("yearly") | Highlights yearly, shows the "Save 60%" badge, and is selected by default. |
| "Start Free Trial" | onStartTrialTap() | Opens the app store payment sheet. On success, unlocks full access and goes to Home. |
| "Restore Purchases" | onRestorePurchasesTap() | Checks the store for an existing subscription and re-unlocks it without charging again. |
| "X" close | onPaywallCloseTap() | Drops the user into the limited free version (a set number of scans per day). |

## ---

**4\. Tab Bar and the White "+" Button**

### **4.1 Bottom Tab Bar**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Home tab icon | onTabSelect("home") | Switches to the Home dashboard. If already on Home, scrolls the page back to the top instead. |
| History tab icon | onTabSelect("history") | Opens the full log of past scans grouped by day. |
| Custom tab icon | onTabSelect("custom") | Opens the Custom page where the user builds and stores their own food entries. |
| Settings tab icon | onTabSelect("settings") | Opens the Settings page. |
| Any tab, double tap | onTabDoubleTap(tab) | Scrolls that tab's content to the very top. |

### **4.2 The White "+" Button (Bottom Right, Floating)**

This is the single most important button in BraceAI. It floats above the tab bar in the bottom-right corner, as a white circle with a black "+" and a soft drop shadow.

| Control | Function | What It Does |
| :---- | :---- | :---- |
| White "+" button, single tap | onPlusButtonTap() | Rotates the "+" 45° into an "×", dims the screen behind it, and fans out the Add Options menu upward from the button. Plays a light haptic. |
| White "+" button, tap while open | onPlusButtonClose() | Rotates the "×" back to "+", clears the dim layer, and collapses the menu back into the button. |
| White "+" button, long press | onPlusButtonLongPress() | Shortcut: skips the menu and opens the camera straight into Photo Scan mode. |
| Tap the dimmed background | onScrimTap() | Closes the menu without choosing anything. |
| (auto, while scrolling down) | onScrollHidePlus() | Shrinks the button to a smaller circle so it does not cover content. Restores full size when scrolling stops. |

### **4.3 The "+" Action Menu — Five Options**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "Scan Food" (camera icon) | onScanFoodTap() | Opens the camera in Photo Scan mode — the main path through the app. |
| "Scan Barcode" | onScanBarcodeTap() | Opens the camera in Barcode mode with a narrow red scan line overlay. |
| "Scan Label" | onScanLabelTap() | Opens the camera in Label mode to read ingredient lists for sticky sugars, nuts, and acids. |
| "From Photos" | onPickFromGalleryTap() | Opens the phone's photo library so the user can rate a picture they already took. |
| "Add Custom Food" | onAddCustomFoodTap() | Skips the camera entirely and opens the Custom Food Builder form. |

## ---

**5\. Home Tab**

### **5.1 Top Bar**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Profile avatar (top-left) | onProfileTap() | Opens the user's profile sheet with braces type, time in braces, and lifetime scan count. |
| Streak flame \+ number | onStreakTap() | Opens the Streak detail sheet showing a calendar of brace-safe days. |
| Gear icon (top-right) | onSettingsShortcutTap() | Jumps straight to the Settings page. |

### **5.2 Date Strip**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| A day bubble | onDateSelect(date) | Loads that day's scans and recalculates the safety ring for that date only. |
| Swipe the strip sideways | onDateStripSwipe(direction) | Scrolls through past weeks. Future dates are greyed out and not tappable. |
| "Today" pill (appears when away from today) | onJumpToTodayTap() | Snaps the strip and the dashboard back to today. |

### **5.3 Braces Safety Ring (Main Card)**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Tap the ring | onSafetyRingTap() | Expands a breakdown showing exactly which scanned foods pushed the day's score up or down. |
| Swipe left on the ring card | onRingSwipeNext() | Slides to the next metric in the carousel: Safety → Sticky → Corrosive → Hard. |
| Swipe right on the ring card | onRingSwipePrev() | Slides back one metric. |
| Page dots under the card | onRingDotTap(index) | Jumps directly to that metric. |
| Small "i" icon on the card | onMetricInfoTap(metric) | Opens a short plain-English explanation of what that metric means for braces. |

### **5.4 Recently Scanned List**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| A scan card | onScanCardTap(scanId) | Opens the full Food Detail screen for that scan. |
| Swipe a card left | onScanCardSwipeDelete(scanId) | Reveals a red Delete action. Deleting shows an Undo toast for 5 seconds. |
| Swipe a card right | onScanCardSwipeSave(scanId) | Reveals a Save action that adds the food to the Safe List or Avoid List based on its verdict. |
| Long press a card | onScanCardLongPress(scanId) | Opens a quick menu: Rescan, Fix Result, Share, Delete. |
| "See all" | onSeeAllScansTap() | Switches to the History tab. |
| Empty state "Scan your first food" | onEmptyStateScanTap() | Same as the "+" → Scan Food path. Only shows when the day has zero scans. |

### **5.5 Tip / Badge Cards**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Daily tip card | onTipCardTap() | Expands the full braces-care tip of the day. |
| "X" on the tip card | onDismissTipTap() | Hides the tip until tomorrow. |
| Badge unlocked card | onBadgeCardTap() | Opens the badge detail with the unlock animation and a share option. |

## ---

**6\. Scan Flow**

### **6.1 Camera Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Big white shutter button | onShutterTap() | Captures the frame, freezes it with a flash animation, and hands it to the analyze step. |
| Flash icon | onFlashToggle() | Cycles Off → On → Auto. The icon updates each time. |
| Flip camera icon | onFlipCameraTap() | Switches between rear and front cameras. |
| Gallery thumbnail (bottom-left) | onGalleryThumbTap() | Opens the photo library picker. |
| Mode selector (Food / Barcode / Label) | onScanModeChange(mode) | Swaps the on-screen overlay and tells the analyze agent which pipeline to use. |
| Tap anywhere on the preview | onFocusTap(x, y) | Sets focus and exposure at that point and draws the focus square. |
| Pinch on the preview | onPinchZoom(scale) | Zooms the lens between 1× and 5×. |
| "?" help icon | onScanHelpTap() | Shows three quick framing tips: good light, fill the frame, one food at a time. |
| "X" close | onCameraCloseTap() | Returns to whatever screen the user came from. |

### **6.2 Barcode Mode**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| (auto, barcode in frame) | onBarcodeDetected(code) | Vibrates, freezes the frame, and looks the product up in the food database. |
| "Enter code manually" | onManualBarcodeTap() | Opens a number pad for damaged or unreadable barcodes. |
| (barcode not found) | onBarcodeNotFound() | Offers two buttons: "Take a photo instead" and "Add it as a custom food." |

### **6.3 Label Mode**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Shutter in label mode | onLabelCaptureTap() | Captures the ingredient list and runs text recognition on it. |
| Highlighted risk word | onRiskIngredientTap(word) | Taps on a flagged ingredient (caramel, toffee, almonds, citric acid) to explain why it is risky with braces. |

### **6.4 Analyzing Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| (auto) | runAnalysis(image, mode) | Sends the capture to the rating agent and animates a scanning line over the frozen photo. Target: under 4 seconds. |
| "Cancel" | onCancelAnalysisTap() | Aborts the request and returns to the camera. |
| (timeout / failure) | onAnalysisFailed() | Shows "We couldn't read that" with Retake, Try Barcode, and Add Manually buttons. |

### **6.5 Results Card**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| (auto, on reveal) | revealResults(result) | Animates the four scores counting up, and plays a different chime for Safe, Caution, and Avoid. |
| Food name text | onEditFoodNameTap() | Makes the name editable if the AI guessed the wrong food. |
| Safe / Caution / Avoid badge | onVerdictTap() | Explains in one or two sentences why the app landed on that verdict. |
| Sticky score row | onStickyDetailTap() | Opens the detail: what the score means and which ingredient drove it. |
| Corrosive score row | onCorrosiveDetailTap() | Same, focused on acidity and staining. |
| Hard score row | onHardDetailTap() | Same, focused on bite force and bracket risk. |
| Portion stepper (− / \+) | onPortionChange(amount) | Adjusts the serving size and recalculates the day's totals, not the ratings themselves. |
| "Fix Results" | onFixResultsTap() | Opens the correction screen — this is the feedback loop that trains the model. |
| "Log It" (primary black button) | onLogFoodTap() | Saves the scan to today's history, updates the safety ring, and closes back to Home with a success animation. |
| Retake icon | onRetakeTap() | Throws away this result and reopens the camera. |
| Bookmark icon | onSaveToListTap() | Adds the food to the Safe List or Avoid List. |
| Share icon | onShareResultTap() | Exports the result card as an image to the system share sheet. |
| "Find a safe swap" | onSuggestAlternativeTap() | Only appears on Caution or Avoid. Suggests three similar foods that rate Safe. |

### **6.6 Fix Results / Correction Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "This is a different food" | onWrongFoodTap() | Opens a search field so the user can pick the correct food from the database. |
| Search field | onFoodSearchChange(text) | Live-searches the food database and lists matches as the user types. |
| A search result row | onFoodSearchSelect(foodId) | Replaces the identified food and re-runs the ratings instantly. |
| Rating sliders (Sticky / Corrosive / Hard) | onRatingOverride(metric, value) | Lets the user drag a score to what they believe is right. The change is flagged as user-corrected. |
| "Describe what's wrong" text box | onCorrectionNoteChange(text) | Free-text feedback that goes to the review queue. |
| "Submit Correction" | onSubmitCorrectionTap() | Saves the fix locally so the user sees it right away, and sends it to the training pipeline. Shows "Thanks — that helps BraceAI learn." |
| "Cancel" | onCancelCorrectionTap() | Returns to the result card with nothing changed. |

## ---

**7\. Food Detail Screen**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Photo at top | onDetailPhotoTap() | Opens the original scan photo full screen, pinch-to-zoom enabled. |
| Four score rings | onDetailMetricTap(metric) | Expands that metric's full explanation. |
| "Why this rating?" panel | onWhyThisRatingTap() | Lists the specific reasons — for example: "Hard: 82 — whole almonds need heavy bite force." |
| "Rescan" | onRescanTap() | Opens the camera to try the same food again in better conditions. |
| "Edit" | onEditEntryTap() | Opens the correction screen for this saved entry. |
| "Delete" | onDeleteEntryTap() | Confirms, then removes the entry and recalculates that day's ring. |
| Heart icon | onFavoriteTap() | Pins the food to the top of the Safe List for one-tap logging later. |

## ---

**8\. Custom Page**

### **8.1 Custom Page — Main List**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Segmented control (My Foods / Safe List / Avoid List) | onCustomSegmentChange(segment) | Switches which collection is shown below. |
| Search bar | onCustomSearchChange(text) | Filters the visible list as the user types. |
| Sort icon | onSortTap() | Opens sort options: Recently added, A–Z, Safest first, Riskiest first. |
| A custom food row | onCustomFoodTap(foodId) | Opens that custom food's detail and edit screen. |
| Swipe a row left | onCustomFoodSwipeDelete(foodId) | Deletes it, with Undo available for 5 seconds. |
| Long press a row | onCustomFoodLongPress(foodId) | Quick menu: Log Now, Duplicate, Edit, Delete. |
| "Log Now" quick button on a row | onQuickLogTap(foodId) | Adds the food to today in one tap without opening anything. |
| "New Custom Food" button | onNewCustomFoodTap() | Opens the Custom Food Builder. |

### **8.2 Custom Food Builder**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Food name field | onCustomNameChange(text) | Stores the name. Required — Save stays disabled until it has content. |
| Add photo button | onAddCustomPhotoTap() | Lets the user take or pick a photo for the entry. |
| Sticky slider | onCustomStickyChange(value) | Sets Sticky from 0 to 100, with a live word label (Not sticky → Very sticky). |
| Corrosive slider | onCustomCorrosiveChange(value) | Sets Corrosive 0–100 with the same live labeling. |
| Hard slider | onCustomHardChange(value) | Sets Hard 0–100 with the same live labeling. |
| (auto, on any slider move) | recalcCustomVerdict() | Recomputes the overall Safe / Caution / Avoid badge live at the top of the form. |
| "Let AI estimate it" | onAIEstimateTap() | Sends just the typed name to the rating agent and auto-fills all three sliders as a starting point. |
| Category picker | onCategorySelect(category) | Tags it (Snack, Meal, Drink, Dessert) for filtering later. |
| Notes field | onCustomNotesChange(text) | Free notes, such as "only safe if I cut it into small pieces." |
| "Save Food" | onSaveCustomFoodTap() | Writes it to My Foods and returns to the Custom list with a success toast. |
| "Save & Log" | onSaveAndLogTap() | Saves it and immediately adds it to today's history. |
| "Delete" (edit mode only) | onDeleteCustomFoodTap() | Confirms, then removes the custom food permanently. |

## ---

**9\. History Tab**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Calendar icon | onHistoryCalendarTap() | Opens a month view with each day color-coded by its safety score. |
| A calendar day | onCalendarDayTap(date) | Filters the list below to that single day. |
| Filter icon | onHistoryFilterTap() | Filters by verdict (Safe / Caution / Avoid) or by scan type. |
| A history row | onHistoryRowTap(scanId) | Opens the Food Detail screen. |
| "Export" | onExportHistoryTap() | Builds a PDF or CSV of scan history — useful to show an orthodontist at an appointment. |
| Weekly summary card | onWeeklySummaryTap() | Expands trends: total scans, most-avoided food, best streak day. |

## ---

**10\. Progress & Badges**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| A locked badge | onLockedBadgeTap() | Shows the unlock requirement, for example "Scan 7 days in a row." |
| An unlocked badge | onUnlockedBadgeTap() | Plays the unlock animation again and offers a share button. |
| "Share my streak" | onShareStreakTap() | Generates a clean image card of the current streak for the system share sheet. |
| Streak freeze button | onUseStreakFreezeTap() | Spends one streak freeze to protect the streak on a missed day. |

## ---

**11\. Settings Page**

### **11.1 Account Section**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Profile row | onEditProfileTap() | Opens name, photo, and email editing. |
| "Change Email" | onChangeEmailTap() | Asks for the password, then sends a verification code to the new address. |
| "Change Password" | onChangePasswordTap() | Opens the old-password / new-password form. |
| "Sign Out" | onSignOutTap() | Confirms, then clears the session — see Section 2.8. |
| "Delete Account" | onDeleteAccountTap() | Opens the destructive-action flow — see Section 2.8. |

### **11.2 Braces Profile Section**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "Braces Type" row | onEditBracesTypeTap() | Reopens the braces type picker and re-weights every future rating. |
| "Date I Got Braces" row | onEditBracesDateTap() | Opens the date picker and updates the time-in-braces counter. |
| "Expected Removal Date" row | onEditRemovalDateTap() | Sets the target date and turns on the countdown card on Home. |
| "Sensitivity Level" slider | onEditSensitivityTap() | Moves the Safe/Caution/Avoid cutoffs. Warns that past scans keep their original ratings. |
| "Recalculate past scans" toggle | onRecalcPastScansToggle(on) | If on, re-rates the entire history against the new sensitivity setting. |

### **11.3 Notifications Section**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "All Notifications" master toggle | onNotificationsMasterToggle(on) | Turns every notification on or off and greys out the rows below when off. |
| "Daily Reminder" toggle | onDailyReminderToggle(on) | Schedules or cancels the daily check-in push. |
| "Reminder Time" row | onReminderTimeChange(time) | Opens a time picker and reschedules the notification. |
| "Streak Alerts" toggle | onStreakAlertToggle(on) | Sends a nudge when a streak is about to break. |
| "Orthodontist Appointment" toggle | onApptReminderToggle(on) | Turns on reminders for a saved appointment date. |

### **11.4 Appearance & Feel Section**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Theme picker (Light / Dark / System) | onThemeChange(theme) | Switches the theme instantly with a cross-fade. |
| "Sound Effects" toggle | onSoundToggle(on) | Enables or mutes the scan, reveal, and badge SFX. |
| "Haptics" toggle | onHapticsToggle(on) | Enables or disables all vibration feedback. |
| "Animations" toggle | onAnimationsToggle(on) | Reduced-motion mode for users who want a calmer screen. |
| "Language" row | onLanguageChange(lang) | Changes the app language and reloads all text. |

### **11.5 Data Section**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "My Corrections" row | onViewCorrectionsTap() | Lists every correction the user has submitted and its review status. |
| "Export My Data" | onExportDataTap() | Emails the user a file with all their scans and custom foods. |
| "Clear Scan History" | onClearHistoryTap() | Confirms twice, then wipes history while keeping the account and custom foods. |
| "Clear Cache" | onClearCacheTap() | Frees storage by deleting cached photos. Ratings stay. |

### **11.6 Subscription Section**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "Manage Plan" row | onManagePlanTap() | Deep-links to the app store subscription page. |
| "Restore Purchases" | onRestorePurchasesTap() | Re-checks the store and restores access. |
| "Redeem Code" | onRedeemCodeTap() | Opens a field for promo and gift codes. |

### **11.7 About Section**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "Rate BraceAI" | onRateAppTap() | Opens the store review popup. |
| "Share BraceAI" | onShareAppTap() | Opens the share sheet with a download link. |
| "Terms of Service" | onTermsTap() | Opens the Terms in an in-app browser. |
| "Privacy Policy" | onPrivacyTap() | Opens the Privacy Policy in an in-app browser. |
| Version number, long press | onVersionLongPress() | Copies the build number and device info to the clipboard for bug reports. |

## ---

**12\. Support Page**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| Search bar | onSupportSearchChange(text) | Searches every help article and FAQ as the user types. |
| An FAQ row | onFaqExpandTap(faqId) | Expands the answer inline with a smooth accordion animation. |
| "Was this helpful?" thumbs up/down | onFaqFeedback(faqId, helpful) | Records whether the article answered the question. |
| "Contact Support" | onContactSupportTap() | Opens the ticket form with subject, message, and attachment fields. |
| Attach screenshot button | onAttachScreenshotTap() | Opens the photo picker and attaches up to three images to the ticket. |
| "Send Ticket" | onSubmitTicketTap() | Sends the ticket with the app version and device info attached automatically, then shows a ticket number. |
| "My Tickets" | onViewTicketsTap() | Lists past tickets and their replies. |
| "Report a Bug" | onReportBugTap() | Opens a bug form that auto-attaches a recent log file. |
| "Request a Feature" | onFeatureRequestTap() | Opens a short suggestion form. |
| "Report a Wrong Rating" | onReportRatingTap() | Shortcut into the correction flow from the support page. |
| "Braces Care Guide" | onCareGuideTap() | Opens the built-in article library on caring for braces. |
| "Something Broke on My Braces" | onBracesEmergencyTap() | Opens a red emergency card with first-step guidance and a clear reminder to contact the orthodontist. |
| "Call My Orthodontist" | onCallOrthoTap() | Dials the phone number the user saved in their profile. If none is saved, prompts them to add one. |
| "Save Orthodontist Info" | onSaveOrthoInfoTap() | Stores the office name, phone number, and next appointment date. |

## ---

**13\. Error & Empty States**

| Control | Function | What It Does |
| :---- | :---- | :---- |
| "Try Again" on an error screen | onRetryTap() | Re-runs whatever request failed. |
| "Open Settings" on a permission screen | onOpenSystemSettingsTap() | Deep-links to the phone's settings for this app. |
| Offline banner | onOfflineBannerTap() | Explains that scans are being queued and will upload when the connection returns. |
| (auto, connection returns) | syncQueuedScans() | Uploads every queued scan in order and refreshes the rings. |
| "Add It Manually" on a failed scan | onFallbackManualTap() | Opens the Custom Food Builder pre-filled with anything the AI did manage to read. |

## ---

**14\. Agents (Background Jobs — No Buttons)**

These are the AI and data workers behind the buttons. Nothing here is visible to the user directly, but every function above depends on them.

| Agent | Job | Inputs → Outputs |
| :---- | :---- | :---- |
| agentIdentifyFood() | Looks at the photo and decides what the food is. | Image → food name \+ confidence score |
| agentEstimateTexture() | Estimates stickiness, acidity, and hardness from the identified food and visual cues. | Food name \+ image → raw Sticky / Corrosive / Hard values |
| agentApplyProfile() | Bends the raw scores using the user's braces type and sensitivity level. | Raw scores \+ profile → personalized scores |
| agentVerdict() | Turns three numbers into one plain answer. | Personalized scores → Safe / Caution / Avoid |
| agentExplain() | Writes the short, readable reason shown under each score. | Scores \+ food → one or two sentences |
| agentBarcodeLookup() | Matches a barcode to a known product record. | Barcode → product \+ ingredients |
| agentLabelReader() | Reads ingredient text and flags risky words. | Label image → ingredient list \+ risk flags |
| agentSuggestSwap() | Finds similar foods that rate Safe for this user. | Unsafe food → three safe alternatives |
| agentLearnFromCorrection() | Takes user corrections into the training queue so accuracy climbs over time. | Correction → updated model weighting |
| agentStreakTracker() | Watches the day's logged foods and decides whether the brace-safe streak continues. | Day's scans → streak count \+ badge triggers |
| agentDailyTip() | Picks the tip shown on Home based on what the user has been scanning. | Recent history → one tip |

## ---

**15\. Build Order (Suggested)**

> 1. Auth screens — Sections 2.1 through 2.8.  
> 2. Tab bar plus the white "+" button — Section 4\. Nothing else works without navigation.  
> 3. Camera and Results — Section 6\. This is the core loop and the reason the app exists.  
> 4. Home dashboard — Section 5\.  
> 5. Custom page and History — Sections 8 and 9\.  
> 6. Settings — Section 11\.  
> 7. Support — Section 12\.  
> 8. Onboarding — Section 3\. Build this last; it is polish, and it is easier to design once the real app exists.  
> 9. Badges, streaks, and error states — Sections 10 and 13\.

---

*Companion document to "BraceAI" (concept and design doc). Update both together whenever a screen changes.*