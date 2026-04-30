
// document = current html page where this script is being called
// async = wait for something using await
document.getElementById("toggle").addEventListener("click", async () => {

    /*
        What is the active tab? so active = selected tab and currentWindow = current browser window

        Then it queries based on the active and current conditions. active grabs all, 
        current grabs the current window from the active tabs and stores it in [tab] 
        as a normal tabs query returns tabs as an array
    */
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // sends message to tab's content.js to toggle on or off
    chrome.tabs.sendMessage(tab.id, { action: "TOGGLE" });
});
