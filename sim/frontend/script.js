function goHome(){
window.location.href="home.html"
}

async function checkMessage(){

let text = document.getElementById("msg").value

document.getElementById("result").innerHTML = "🔍 Scanning..."

try{

// send message to backend
let response = await fetch("http://127.0.0.1:5000/detect",{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({message:text})
})

let data = await response.json()

// detect user language
let detect = await fetch(
"https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q="+encodeURIComponent(text)
)

let detectData = await detect.json()

// language code (hi, ta, ml, etc.)
let lang = detectData[2] || "en"

// store language for other pages
localStorage.setItem("userLang", lang)


// translate threat result
let translated = await fetch(
"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl="+lang+"&dt=t&q="+encodeURIComponent(data.type)
)

let transData = await translated.json()

let threatText = transData[0][0][0]


document.getElementById("result").innerHTML =
"Threat Detected: " + threatText


// redirect if threat
if(data.risk === "HIGH"){

setTimeout(()=>{
startSimulation(data.type)
},2000)

}

}catch{

document.getElementById("result").innerHTML =
"⚠ Error analyzing message"

}

}


// redirect to simulation page
function startSimulation(type){

if(type === "Bank Phishing"){
window.location = "bank.html"
}

else if(type === "Credential Theft"){
window.location = "credential.html"
}

else if(type === "Malicious Link"){
window.location = "malicious.html"
}

else{
window.location = "scam.html"
}

}


// attack simulations

async function bankAttack(){

let lang = localStorage.getItem("userLang") || "en"

let message = "⚠ Hacker captured banking details"

try{

let res = await fetch(
"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl="+lang+"&dt=t&q="+encodeURIComponent(message)
)

let data = await res.json()

alert(data[0][0][0])

}catch{

alert(message)

}

window.location = "awareness.html"

}

async function credentialAttack(){

let lang = localStorage.getItem("userLang") || "en"

let message = "⚠ Credentials stolen"

try{

let res = await fetch(
"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl="+lang+"&dt=t&q="+encodeURIComponent(message)
)

let data = await res.json()

alert(data[0][0][0])

}catch{

alert(message)

}

window.location = "awareness.html"

}

async function malwareAttack(){

let lang = localStorage.getItem("userLang") || "en"

let message = "⚠ Malware installed on your system"

try{

let res = await fetch(
"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl="+lang+"&dt=t&q="+encodeURIComponent(message)
)

let data = await res.json()

alert(data[0][0][0])

}catch{

alert(message)

}

window.location = "awareness.html"

}

async function lotteryScam(){

let lang = localStorage.getItem("userLang") || "en"

let message = "⚠ This was a scam simulation"

try{

let res = await fetch(
"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl="+lang+"&dt=t&q="+encodeURIComponent(message)
)

let data = await res.json()

alert(data[0][0][0])

}catch{

alert(message)

}

window.location="awareness.html"

}