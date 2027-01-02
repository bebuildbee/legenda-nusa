// Connection to the Legenda Nusa server (your laptop). JSON messages over a WebSocket.
export const NET = {
  on: false,          // true once logged in to a server
  ws: null,
  id: null,
  name: null,
  handlers: {},
  send(msg) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(msg)); },
};

// the host's laptop, reached through ngrok
export const DEFAULT_SERVER = "hexagram-tarmac-attempt.ngrok-free.dev";
// where is the server? If the game was opened from the server itself, use the same address.
export function defaultServer() {
  const h = location.hostname;
  if (location.protocol.startsWith("http") && h && !h.endsWith("github.io")) return location.host;
  try { return localStorage.getItem("ln-server") || DEFAULT_SERVER; } catch { return DEFAULT_SERVER; }
}
export const servedByServer = () => location.protocol.startsWith("http") && location.hostname && !location.hostname.endsWith("github.io");

export function connect(host) {
  return new Promise((resolve, reject) => {
    host = host.trim().replace(/^https?:\/\//, "").replace(/^wss?:\/\//, "").replace(/\/.*$/, "");
    if (!host) return reject(new Error("Isi alamat server dulu. (Enter the server address.)"));
    // the page's own server (e.g. http://your-ip:8080) speaks the page's protocol; other hosts (ngrok) use TLS unless on the home network
    const secure = host === location.host ? location.protocol === "https:" : location.protocol === "https:" || !/^(localhost|127\.|192\.168\.|10\.)/.test(host);
    let ws;
    try { ws = new WebSocket(`${secure ? "wss" : "ws"}://${host}/ws`); } catch (e) { return reject(e); }
    const timer = setTimeout(() => { ws.close(); reject(new Error("Server tidak menjawab. (The server did not answer.)")); }, 8000);
    ws.onopen = () => { clearTimeout(timer); NET.ws = ws; try { localStorage.setItem("ln-server", host); } catch {} resolve(); };
    ws.onerror = () => { clearTimeout(timer); reject(new Error("Tidak bisa terhubung ke server. (Can't reach the server.)")); };
    ws.onmessage = ev => {
      let msg; try { msg = JSON.parse(ev.data); } catch { return; }
      const h = NET.handlers[msg.t];
      if (h) { try { h(msg); } catch (e) { console.error("net handler", msg.t, e); } }
    };
    ws.onclose = () => { if (NET.on) NET.handlers._closed?.(); NET.on = false; };
  });
}
