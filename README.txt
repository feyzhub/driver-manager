Driver Manager – Finance Edition theme update

Changed files:
- src/App.jsx
- src/App.css

Copy the contents of this ZIP into the root of your existing driver-manager repository, preserving the folder structure and replacing the two files.

Then run:
  npm run build

If the build succeeds:
  git add src/App.jsx src/App.css
  git commit -m "Add Finance Edition light and dark themes"
  git push origin main

Theme preferences are stored locally in the browser under driverManagerTheme. Available preferences: light, dark, system.
The top-right sun/moon control toggles light/dark. More includes Light, Dark, and System options.

This update does not include backend, Apps Script, Cloudflare Worker, Google Sheets, or data changes.
Build verification: not completed in this environment because npm dependency installation timed out. Run npm run build locally before pushing.
