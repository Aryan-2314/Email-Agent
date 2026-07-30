import sys
import os
import subprocess
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

app = Flask(__name__, static_folder='frontend/dist', static_url_path='/')
CORS(app)

# Start the agent as a background process
agent_process = None

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    # Only serve API routes below, otherwise serve React static files
    if path.startswith('api/'):
        return jsonify({'error': 'Not Found'}), 404
        
    if path != "" and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    else:
        return send_from_directory(app.static_folder, 'index.html')

@app.route('/api/offer', methods=['GET'])
def get_offer():
    try:
        with open('offer.txt', 'r') as f:
            return jsonify({'content': f.read()})
    except FileNotFoundError:
        return jsonify({'content': ''})

@app.route('/api/offer', methods=['POST'])
def save_offer():
    content = request.json.get('content', '')
    with open('offer.txt', 'w') as f:
        f.write(content)
    return jsonify({'success': True})

@app.route('/api/start', methods=['POST'])
def start_agent():
    global agent_process
    if agent_process is None or agent_process.poll() is not None:
        log_file = open('agent.log', 'w')
        log_file.write("[JARVIS] Dispatch sequence initiated...\n")
        # Use unbuffered output (-u) so we get live logs immediately
        # Use sys.executable to run on any OS (Linux/Windows)
        agent_process = subprocess.Popen(
            [sys.executable, '-u', 'workflow.py'], 
            stdout=log_file, 
            stderr=subprocess.STDOUT
        )
        return jsonify({'success': True, 'status': 'running'})
    return jsonify({'success': False, 'status': 'already_running'})

@app.route('/api/stop', methods=['POST'])
def stop_agent():
    global agent_process
    if agent_process is not None and agent_process.poll() is None:
        agent_process.kill()
        with open('agent.log', 'a') as f:
            f.write("\n[JARVIS] Protocol forcefully terminated by user.\n")
        return jsonify({'success': True, 'status': 'stopped'})
    return jsonify({'success': False, 'status': 'already_stopped'})

@app.route('/api/status', methods=['GET'])
def get_status():
    global agent_process
    is_running = agent_process is not None and agent_process.poll() is None
    return jsonify({'is_running': is_running})

@app.route('/api/logs', methods=['GET'])
def get_logs():
    try:
        with open('agent.log', 'r') as f:
            # Only send the last 100 lines so the UI doesn't lag over time
            lines = f.readlines()
            return jsonify({'logs': "".join(lines[-100:])})
    except FileNotFoundError:
        return jsonify({'logs': '[JARVIS] System standing by...'})

if __name__ == '__main__':
    # Initialize the log file
    with open('agent.log', 'w') as f:
        f.write("[JARVIS] System standing by. Awaiting dispatch command...\n")
        
    # Run the dashboard
    app.run(port=5000, debug=False)
