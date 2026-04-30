manifest.json  → tells Chrome what your extension is
popup.html     → the little window when you click the extension icon
popup.js       → code for the popup button
content.js     → code that runs inside webpages

Think of it like this:

User clicks extension icon
        ↓
popup.html opens
        ↓
popup.js handles button click
        ↓
popup.js sends message to content.js
        ↓
content.js edits the webpage