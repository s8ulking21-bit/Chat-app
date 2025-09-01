const socket = io();
let username, room;

// Simple E2EE (demo only: AES-GCM)
async function encryptMessage(msg,key) {
    const enc = new TextEncoder();
    const data = enc.encode(msg,key);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv  }, key, data);
    return { cipher: btoa(String.fromCharCode(...new Uint8Array(cipher))), iv: Array.from(iv)  }; 
}

async function decryptMessage(enc, key, iv) {
    const bytes = Uint8Array.from(atob(enc), c=> c.charCodeAt(0));
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(iv) }, key, bytes);
    return new TextDecoder().decode(plain);
}

// temporary session key
let secretKey;
(async () => {
    secretKey = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256}, true, ["encrypt","decrypt"]);
})();

function joinChat()  {
    username = document.getElementById("username").value;
    room = document.getElementById("room").value;
    if (!username || !room) return alert("Enter nickname & room!");

    document.getElementById("login-screen").classList.add("hidden");
    document.getElementById("Chat-scren").classList.remove("hidden");
    document.getElementById("room-name").innerText = 'Room: ${room}';

    socket.emit("join", { username, room});
}

async function sendMessage() {
    let msg = document.getElementById("msg").value;
    if (!msg) return;
    document.getElementById("msg").value="";

    const encrypted = await encryptMessage(msg, secretKey);
    socket.emit("message", { username, room, encrypted });
}

socket.on("message", async (data) => {
    const text = await decryptMessage(data.encrypted.cipher, secretKey, data.encrypted.iv);
    displayMessage('${data.username}: ${text}');
});

function displayMessage(text) {
    const div = document.createElement("div");
    div.classList.add("message");
    div.innerText = text;

    div.onclick = () => {
        let emoji = prompt("React with emoji:");
        if (emoji) {
            div.innerHTML += ' <span class="reaction">${emoji}</span>';
            socket.emit("reaction", { room, emoji });
        }
    };

    document.getElementById("message").appendChild(div);
    div.scrollIntoView();
}

function toggleTheme() {
    document.body.classList.toggle("dark");
}