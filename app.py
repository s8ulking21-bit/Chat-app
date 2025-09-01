from flask import Flask, render_template, request
from flask_socketio import SocketIO, join_room, leave_room, emit
import secrets

app = Flask(__name__)
app.config["SECRET_KEY"] = secrets.token_hex(16)
socketio = SocketIO(app, cors_allowed_origins="*")

# In memory: only keeps track of rooms & users, no message logs
Users_in_room = {}

@app.route("/")
def index():
    return render_template("index.html")

@socketio.on("join")
def on_jion(data):
    username = data["username"]
    room = data["room"]

    join_room(room)
    if room not in Users_in_room:
        Users_in_room[room] = []
    Users_in_room[room].append(username)

    emit("user_joined", {"username": username}, to=room)

@socketio.on("message")
def handle_message(data):
    # relay encrypted message (not stored)
    emit("message", data, to=data["room"])

@socketio.on("dm")
def handle_dm(data):
    # private DM still encrypted, just relayed
    emit("dm", data, room=data["target_session_id"])

@socketio.on("reaction")
def handle_reaction(data):
    emit("reaction", data, room=data["room"])

@socketio.on("leave")
def on_leave(data):
    username = data["username"]
    room = data["room"]

    if room in Users_in_room and username in Users_in_room[room]:
        Users_in_room[room].remove(username)
    leave_room(room)
    emit("user_left", {"username": username}, to=room)

if __name__ == "__main__":
    socketio.run(app, debug=True)