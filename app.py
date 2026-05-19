# app.py
from flask import Flask, request, jsonify, send_from_directory
from datetime import datetime
import time

app = Flask(__name__, static_folder='.')

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

# Serve static files (css / js)
@app.route('/<path:filename>')
def static_files(filename):
    # allows serving styles.css and script.js
    return send_from_directory('.', filename)

@app.route('/api/contact', methods=['POST'])
def api_contact():
    data = request.get_json() or {}
    name = data.get('name')
    email = data.get('email')
    message = data.get('message')
    # ---- Demo: log and respond. Replace with DB or SMTP sending ----
    print(f"[{datetime.now().isoformat()}] Nuevo contacto: {name} <{email}> - {message}")
    # simulate processing time
    time.sleep(0.6)
    return jsonify({'ok': True, 'message': 'Recibido'})

@app.route('/api/chat', methods=['POST'])
def api_chat():
    data = request.get_json() or {}
    txt = data.get('text', '').strip()
    print(f"[{datetime.now().isoformat()}] Chat msg: {txt}")
    # Demo: simple simulated reply logic
    if not txt:
        reply = "¿Puedes escribir tu pregunta?"
    elif 'precio' in txt.lower() or 'costo' in txt.lower():
        reply = "Nuestros precios y promociones varían según el paquete. ¿Quieres que te envíe las opciones?"
    elif 'horario' in txt.lower() or 'horarios' in txt.lower():
        reply = "Atendemos Lunes a Viernes 09:00-21:00 y Sábados 09:00-13:00."
    else:
        reply = "Gracias por tu mensaje. Un asesor te responderá pronto. Mientras tanto escribe tu correo para contactarte."
    # simulate small delay
    time.sleep(0.8)
    return jsonify({'ok': True, 'reply': reply})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
