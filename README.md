# StudyBuddy — Login / Sign Up / Dashboard

A basic 3-screen React Native (Expo) UI for **StudyBuddy**, a study assistant app:
Login, Sign Up, and Dashboard. No backend or real authentication — this is
UI/layout only, as required.

## What's inside
- `App.js` — navigation between the 3 screens
- `theme.js` — shared colors/spacing so all screens look consistent
  (ink blue for actions, highlighter yellow as the accent)
- `components.js` — reusable `Field`, `Button` and `Logo`
- `screens/LoginScreen.js` — logo/title, email field, password field, Log in button,
  "Forgot password?" link, "Don't have an account? Sign up" link
- `screens/SignUpScreen.js` — name, email, password, confirm password fields,
  Sign up button, "Already have an account? Log in" link
- `screens/DashboardScreen.js` — welcome header, profile avatar, 4 study cards
  (Ask AI, Notes, Quiz Me, Schedule) and a Log out button

Each screen also has a short italic description line, and tapping the primary
button/Log out navigates you between screens so you can screenshot each one.

## How to run it

1. Install **Node.js** if you haven't already.
2. Install the **Expo Go** app on your phone and log in/sign up.
3. On your computer, create your project folder, e.g.:
   ```
   cd Projects\React
   npx create-expo-app@latest studybuddy
   ```
   Choose the latest/blank template when prompted.
4. Once it finishes, copy the files from this folder (`App.js`, `theme.js`,
   `components.js`, `screens/`) into your new project, replacing the default `App.js`.
   Keep the `screens/` folder next to `App.js`.
5. Open the project in **VS Code**, open a terminal, and log in to Expo:
   ```
   npx expo login
   ```
6. Start the app:
   ```
   npx expo start
   ```
7. Scan the QR code with your phone camera (or open it in Expo Go), wait for
   it to build, and the UI will display.
8. Take clear, labeled screenshots of all 3 screens (Login, Sign Up, Dashboard)
   for your submission, per the rubric.

## Rubric checklist
- [ ] All 3 screens present with every required element
- [ ] Clean spacing, consistent colors/fonts (uses `theme.js` throughout)
- [ ] Clear, labeled screenshots with a brief description per screen
- [ ] Code is organized into separate, clearly labeled files
- [ ] Submitted on time with complete documentation (file naming + info page
      as shown in your activity instructions)
