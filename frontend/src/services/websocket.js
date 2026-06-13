export class SignBridgeWebSocketClient {
  constructor(token) {
    this.token = token;
    this.ws = null;
    this.listeners = new Set();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectInterval = 2000;
    this.wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws/prediction';
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const url = this.token ? `${this.wsUrl}?token=${this.token}` : this.wsUrl;
    console.log(`[SignBridge WS] Connecting to ${this.wsUrl}...`);
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      console.log('[SignBridge WS] Connected.');
      this.reconnectAttempts = 0;
      this.emit({ event: 'status', status: 'connected' });
    };

    this.ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        this.emit(payload);
      } catch (err) {
        console.error('[SignBridge WS] Error parsing message:', err);
      }
    };

    this.ws.onerror = (err) => {
      console.error('[SignBridge WS] Error:', err);
      this.emit({ event: 'status', status: 'error', error: err });
    };

    this.ws.onclose = (event) => {
      console.log(`[SignBridge WS] Closed: code=${event.code}, reason=${event.reason}`);
      this.emit({ event: 'status', status: 'disconnected' });
      
      // Auto reconnect
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        const delay = this.reconnectInterval * Math.pow(1.5, this.reconnectAttempts);
        console.log(`[SignBridge WS] Reconnecting in ${(delay/1000).toFixed(1)}s...`);
        setTimeout(() => this.connect(), delay);
      } else {
        console.error('[SignBridge WS] Maximum reconnection attempts reached.');
      }
    };
  }

  send(payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  changeMode(mode) {
    this.send({ mode, landmarks: [] });
  }

  clearSentence() {
    this.send({ mode: 'clear', landmarks: [] });
  }

  stopRecord(label) {
    this.send({ mode: 'stop_record', label, landmarks: [] });
  }

  addListener(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  emit(data) {
    this.listeners.forEach((callback) => {
      try {
        callback(data);
      } catch (err) {
        console.error('[SignBridge WS] Listener error:', err);
      }
    });
  }

  disconnect() {
    if (this.ws) {
      // Clear event handlers to prevent reconnect loop on intentional disconnect
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
      console.log('[SignBridge WS] Client disconnected.');
    }
  }
}
