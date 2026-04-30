

let enabled = false; // as we start toggle/privacy mode to be off

// popup.js sends "TOGGLE" here, this listens for it, and saves it in 'message'
chrome.runtime.onMessage.addListener((message) => {
    // make sure we get the right message relating to needed action
    if (message.action === "TOGGLE") {
        enabled = !enabled; // a toggle for 'enabled', switches current state

        if (enabled) {
            scrubTextNodes(document.body); // if we toggle on, scrub the page of PII
        }
        else {
            // if we toggle off, just reload the page to get original info back
            // simple way to reset the page without having to save the original info (bare bones)
            location.reload();
        }
    }
});
/*
    body
    ├── h1
    │   └── text
    ├── p
    │   └── text
    └── button
        └── text
*/
function scrubTextNodes(root) {
    // replace PII text with "REDACTED" using regex to find patterns of PII (email, phone, ssn) in the body of the webpage
    
    const trav = document.createTreeWalker(
        root, 
        NodeFilter.SHOW_TEXT, // only look at text nodes, ignore html tags and other elements like buttons
        null, 
        false);

    let node = null;

    while ((node = trav.nextNode())) {
        node.nodeValue = replaceText(node.nodeValue);
    }
}

/*
    Problem is that replacing the entire body of the webpage with innerHTML can break some websites that rely on JavaScript to function properly.
*/
function replaceText(text) {
    // regex patterns for email, phone, and ssn

    /*
        \b = word boundary, start and end of word
        [...] = matches chars in text to any in the brackets
        + = add one or more chars to the string so the @ in an email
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


    const ssnPattern = /\b\d{3}-\d{2}-\d{4}\b/g;

    // hard to catch names, also if name is all lower case then won't be caught.
    const namePattern = /\b[A-Z][a-z]+\s[A-Z][a-z]+\b/g

    // replace matches with "REDACTED"
    return text.replace(emailPattern, "[EMAIL]")
               .replace(phonePattern, "[PHONE NUMBER]")
               .replace(ssnPattern, "[SSN]")
               .replace(namePattern, "[NAME]");
}