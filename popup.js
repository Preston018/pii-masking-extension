

let enabled = false; // as we start toggle/privacy mode to be off

// document = current html page where this script is being called
// async = wait for something using await
const toggleButton = document.getElementById("toggle");
const statusButton = document.getElementById("statusBadge");
const hideEmails = document.getElementById("hideEmails");
const hidePhones = document.getElementById("hidePhones");
const hideNames = document.getElementById("hideNames");

toggleButton.addEventListener("click", async () => {

    enabled = !enabled; // a toggle for 'enabled', switches current state

    updateUI();

    /*
        What is the active tab? so active = selected tab and currentWindow = current browser window

        Then it queries based on the active and current conditions. active grabs all, 
        current grabs the current window from the active tabs and stores it in [tab] 
        as a normal tabs query returns tabs as an array
    */
    const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
    });

    console.log("Sending message to content.js");

    // sends message to tab's content.js to toggle on or off
    chrome.tabs.sendMessage(tab.id, {
        action: "TOGGLE",
        enabled: enabled,
        hiddenSelections: {
            emails: hideEmails.checked,
            phones: hidePhones.checked,
            names: hideNames.checked
        }
    }, (response) => {
        if (chrome.runtime.lastError) {
            console.error("Message failed:", chrome.runtime.lastError.message);
        } else {
            console.log("Message sent successfully");
        }
    });
})

function updateUI() {
    if (enabled) {
        toggleButton.textContent = "Turn Privacy Mode Off";
        toggleButton.className = "toggle-button on";

        statusButton.textContent = "ON";
        statusButton.className = "badge on";
    } else {
        toggleButton.textContent = "Turn Privacy Mode On";
        toggleButton.className = "toggle-button off";

        statusButton.textContent = "OFF";
        statusButton.className = "badge off";
    }
}