// PhishGuard Background Service Worker
const suspiciousKeywords = [
    "secure-login", "bank-verify", "account-update", "reset-pwd",
    "giftcard-claim", "verify-identity", "bit-ly", "tinyurl-com"
];

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === "FETCH_JSON") {
        console.log("BACKGROUND: Fetching URL >> " + request.url);

        // Add standard headers to mimic a browser and avoid 403 blocks
        fetch(request.url, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        })
            .then(async response => {
                if (!response.ok) {
                    console.error(`BACKGROUND: Fetch Error ${response.status} for ${request.url}`);
                    return { success: false, status: response.status, error: `HTTP ${response.status}` };
                }
                const data = await response.json();
                return { success: true, data };
            })
            .then(result => {
                console.log("BACKGROUND: Fetch Success >> " + request.url);
                sendResponse(result);
            })
            .catch(error => {
                console.error("BACKGROUND: Fatal Proxy Fetch Error >>", error);
                sendResponse({ success: false, error: error.message });
            });
        return true;
    }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url) {
        const url = tab.url.toLowerCase();
        let isSuspicious = false;
        if (suspiciousKeywords.some(keyword => url.includes(keyword))) isSuspicious = true;
        const ipPattern = /^(http|https):\/\/(\d{1,3}\.){3}\d{1,3}/;
        if (ipPattern.test(url)) isSuspicious = true;

        if (isSuspicious) {
            chrome.action.setBadgeText({ text: "!", tabId: tabId });
            chrome.action.setBadgeBackgroundColor({ color: "#FF0000", tabId: tabId });
        }
    }
});
