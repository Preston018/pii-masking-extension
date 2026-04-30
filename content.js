console.log("content.js loaded");

let enabled = false;
let observer = null;

// using Sets for fast lookup (O(1)) when checking names
let firstNames = new Set();
let lastNames = new Set();
let allNames = new Set();

// start loading immediately and keep the promise so we can await it later
const nameDataPromise = loadNameData();

// popup.js sends "TOGGLE" here, this listens for it, and saves it in 'message'
chrome.runtime.onMessage.addListener((message) => {

    console.log("content.js received:", message);

    // make sure we get the right message relating to needed action
    if (message.action === "TOGGLE") {
        enabled = message.enabled; // grab the enabled value from the message sent by popup.js

        if (enabled) {
            console.log("received:", message);
            handleScrub(message.hiddenSelections); // async-safe version
        }
        else {
            // if we toggle off, just reload the page to get original info back
            // simple way to reset the page without having to save the original info (bare bones)
            location.reload();
        }
    }
});

// waits for name data if needed before scrubbing
async function handleScrub(hiddenSelections) {
    if (hiddenSelections.names) {
        await nameDataPromise;
    }

    scrubTextNodes(document.body, hiddenSelections);
    observeChanges(hiddenSelections);
}

async function loadNameData() {
    const firstNamesArray = await loadJson("data/firstNames.json");
    const lastNamesArray = await loadJson("data/lastNames.json");

    // normalize names when loading so matching is consistent
    firstNames = new Set(firstNamesArray.map(normalize));
    lastNames = new Set(lastNamesArray.map(normalize));
    allNames = new Set([...firstNames, ...lastNames]);

    console.log("Name data loaded");
}

async function loadJson(path) {
    const url = chrome.runtime.getURL(path);
    const response = await fetch(url);
    return await response.json();
}

/*
    body
    ├── h1
    │   └── text
    ├── p
    │   └── text
    └── button
        └── text
*/
function scrubTextNodes(root, hiddenSelections) {
    // replace PII text with "REDACTED" using regex to find patterns of PII (email, phone, ssn) in the body of the webpage

    const trav = document.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT, // only look at text nodes, ignore html tags and other elements like buttons
        null,
        false);

    let node = null;

    while ((node = trav.nextNode())) {
        node.nodeValue = replaceText(node.nodeValue, hiddenSelections);
    }
}

/*
    Problem is that replacing the entire body of the webpage with innerHTML can break some websites that rely on JavaScript to function properly.
*/

function replaceText(text, hiddenSelections) {
    /*
        \b = word boundary, start and end of word
        [...] = matches chars in text to any in the brackets
        + = there will be 1 or more of the previous element (in this case chars in brackets)
        \. = de-specializes the . in .ca because we want '.' not any char
        A-Z|a-z]{2,} = matches ending and it will be at least two chars
        /gi = replace all (global) + case insensitive
    */
    const emailPattern = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;

    /*
        \d{3} = 3-digits, equal to 0-9
        \s = white space
        ? = optional (zero or one)

        upgrade to catch other version of phone numbers globally!!!
    */
    const phonePattern = /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g;

    // hard to catch names, also if name is all lower case then won't be caught.
    // ?: don't capture the group for back-referencing into match array, we just want to match it
    const namePart = "[A-Za-z]+(?:[-'][A-Za-z]+)?";
    const namePattern = new RegExp(
        `\\b${namePart}(?:[\\s,]+${namePart}){1,5}\\b`,
        "g"
    );

    if (hiddenSelections.emails) {
        text = text.replace(emailPattern, "[EMAIL]");
    }

    if (hiddenSelections.phones) {
        text = text.replace(phonePattern, "[PHONE NUMBER]");
    }

    if (hiddenSelections.names) {
        text = text.replace(namePattern, (match) => {
            return scoreName(match) >= 4 ? "[NAME]" : match;
        });
    }

    return text;
}

function scoreName(candidate) {
    const parts = candidate
        .replace(/,/g, " ")
        .split(/\s+/)
        .map(normalize)
        .filter(Boolean);

    if (parts.length === 0) return 0;

    // Single name: Rihanna
    if (parts.length === 1) {
        return firstNames.has(parts[0]) ? 3 : 0;
    }

    // Two-part name: John Smith OR Smith John
    if (parts.length === 2) {
        const [part1, part2] = parts;

        const firstLast =
            firstNames.has(part1) && lastNames.has(part2);

        const lastFirst =
            lastNames.has(part1) && firstNames.has(part2);

        return firstLast || lastFirst ? 4 : 0;
    }

    // Three-part name: John Michael Smith OR Smith John Michael
    if (parts.length === 3) {
        const [part1, part2, part3] = parts;

        const firstMiddleLast =
            firstNames.has(part1) &&
            firstNames.has(part2) &&
            lastNames.has(part3);

        const lastFirstMiddle =
            lastNames.has(part1) &&
            firstNames.has(part2) &&
            firstNames.has(part3);

        return firstMiddleLast || lastFirstMiddle ? 5 : 0;
    }

    // Four or more parts:
    // If every part is known as either first or last name, redact it.
    if (parts.length > 3) {
        const allPartsKnown = parts.every((part) => allNames.has(part));

        return allPartsKnown ? 6 : 0;
    }

    return 0;
}

function normalize(name) {
    if (!name) return "";

    // remove punctuation except hyphen/apostrophe
    const cleaned = name.replace(/[^a-zA-Z'-]/g, "");

    // standardize casing (john → John, SMITH → Smith)
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

// for new content loaded after initial scrub, observe changes to the DOM and scrub new text nodes as they are added
function observeChanges(hiddenSelections) {

    if (observer) return; // prevent duplicates

    // observer watches for changes in the DOM, and when it detects them, it runs the callback function with a list of mutations that describe what changed
    observer = new MutationObserver((mutations) => {
        // loop through mutations and check for added nodes, if text node then replace text, if element node then scrub its text nodes (in case of new sections of the page loading with PII)
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
                if (node.nodeType === Node.TEXT_NODE) {
                    node.nodeValue = replaceText(node.nodeValue, hiddenSelections);
                } else if (node.nodeType === Node.ELEMENT_NODE) {
                    scrubTextNodes(node, hiddenSelections);
                }
            }
        }
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
}