export class ApiService {
  /**
   * Pings the PC at the specified IP.
   * Returns the PC Name, ID, Busy Status, and measured latency in ms.
   * Throws an error on timeout or connection issue.
   */
  static async ping(
    ip: string,
    timeoutMs: number = 3000
  ): Promise<{ name: string; id: string; isBusy: boolean; isCodeRequired: boolean; pingMs: number }> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const startTime = Date.now();

    try {
      const response = await fetch(`http://${ip}:5000/ping`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Cache-Control': 'no-cache',
          'Connection': 'close',
        },
      });

      clearTimeout(timeout);
      if (!response.ok) throw new Error('Not OK');
      const text = await response.text();
      const pingMs = Math.max(1, Date.now() - startTime);
      if (!text.startsWith('PONG:')) throw new Error('Invalid response');
      const parts = text.split(':');
      const name = parts[1] || 'Unknown PC';
      const id = parts[2] || 'unknown-id';
      const isBusy = parts[3] === 'BUSY';
      const isCodeRequired = parts[4] !== 'false'; // defaults to true if missing
      return { name, id, isBusy, isCodeRequired, pingMs };
    } catch (e) {
      clearTimeout(timeout);
      throw e;
    }
  }

  /**
   * Measures local link throughput (Mbps) against the PC /speedtest endpoint.
   * Returns null if the endpoint is unavailable or request fails.
   */
  static async measureSpeed(ip: string, timeoutMs: number = 4000): Promise<number | null> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const startTime = Date.now();
      const response = await fetch(`http://${ip}:5000/speedtest`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Cache-Control': 'no-store',
        },
      });
      if (!response.ok) {
        clearTimeout(timeout);
        return null;
      }
      const text = await response.text();
      clearTimeout(timeout);
      const elapsedSec = Math.max(0.001, (Date.now() - startTime) / 1000);
      const bytes = text.length || Number(response.headers.get('content-length')) || 0;
      if (bytes <= 0) return null;
      return (bytes * 8) / (elapsedSec * 1_000_000);
    } catch {
      clearTimeout(timeout);
      return null;
    }
  }

  static async connect(ip: string, phoneId: string, code?: string, phoneName?: string): Promise<{ status: string; pcId: string }> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    try {
      const body = JSON.stringify({ phoneId, code, phoneName });
      const response = await fetch(`http://${ip}:5000/connect`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        },
        body,
      });

      clearTimeout(timeout);
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Connection refused or unauthorized');
      }
      const text = await response.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error('Invalid JSON response');
      }
    } catch (e) {
      clearTimeout(timeout);
      throw e;
    }
  }

  /**
   * Sends a command to the PC at the specified IP.
   * Returns the plain text response from the server.
   * Throws an error on timeout or connection issue.
   */
  static async sendCommand(ip: string, command: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    try {
      const response = await fetch(`http://${ip}:5000/command`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/plain',
        },
        body: JSON.stringify({ command }),
      });

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`HTTP Error Status: ${response.status}`);
      }

      const text = await response.text();
      return text;
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  /**
   * Disconnects the phone from the PC server at the specified IP.
   * Sends: GET http://{ip}:5000/disconnect
   * Returns plain text response ("Disconnected.").
   */
  static async disconnect(ip: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    try {
      const response = await fetch(`http://${ip}:5000/disconnect`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Accept': 'text/plain',
        },
      });

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`HTTP Error Status: ${response.status}`);
      }

      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  /**
   * Kills the PC server completely at the specified IP.
   * Sends: POST http://{ip}:5000/killserver
   * Returns plain text response ("Server is shutting down").
   */
  static async killServer(ip: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    try {
      const response = await fetch(`http://${ip}:5000/killserver`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Accept': 'text/plain',
        },
      });

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`HTTP Error Status: ${response.status}`);
      }

      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static getScreenshotUrl(ip: string): string {
    return `http://${ip}:5000/screenshot`;
  }

  static async moveMouse(ip: string, x: number, y: number): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(`http://${ip}:5000/movemouse`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'Accept': 'text/plain' },
        body: JSON.stringify({ x, y }),
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async clickMouse(ip: string, button: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(`http://${ip}:5000/clickmouse`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'Accept': 'text/plain' },
        body: JSON.stringify({ button }),
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async doubleClick(ip: string, button: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(`http://${ip}:5000/doubleclick`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'Accept': 'text/plain' },
        body: JSON.stringify({ button }),
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async scroll(ip: string, amount: number): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(`http://${ip}:5000/scroll`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'Accept': 'text/plain' },
        body: JSON.stringify({ amount }),
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async typeText(ip: string, text: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(`http://${ip}:5000/typetext`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'Accept': 'text/plain' },
        body: JSON.stringify({ text }),
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async pressKey(ip: string, key: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(`http://${ip}:5000/presskey`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'Accept': 'text/plain' },
        body: JSON.stringify({ key }),
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async getScreenSize(ip: string): Promise<{ width: number; height: number }> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(`http://${ip}:5000/screensize`, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'Accept': 'application/json' },
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      return await response.json();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async getMacAddress(ip: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(`http://${ip}:5000/macaddress`, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'Accept': 'text/plain' },
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async wakeup(onlineIp: string, macToWake: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(`http://${onlineIp}:5000/wakeup`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'Accept': 'text/plain' },
        body: JSON.stringify({ mac: macToWake }),
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async listApps(ip: string): Promise<{ id: string; name: string; iconUrl: string | null }[]> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(`http://${ip}:5000/listapps`, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'Accept': 'application/json' },
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      return await response.json();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async pressShortcut(ip: string, keys: string[]): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(`http://${ip}:5000/shortcut`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'Accept': 'text/plain' },
        body: JSON.stringify({ keys }),
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async getPlaybackState(ip: string): Promise<boolean> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(`http://${ip}:5000/playbackstate`, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'Accept': 'text/plain' },
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      const state = await response.text();
      return state === 'playing';
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }
  static async setClipboard(ip: string, text: string): Promise<void> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    try {
      const response = await fetch(`http://${ip}:5000/clipboard/set`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'text/plain', 'Accept': 'text/plain' },
        body: text,
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async setClipboardImage(ip: string, base64Image: string): Promise<void> {
    const controller = new AbortController();
    // Longer timeout for higher resolution images over local Wi-Fi
    const timeout = setTimeout(() => controller.abort(), 25000);
    const cleaned = base64Image
      .replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '')
      .replace(/[\r\n\s]+/g, '');
    try {
      const response = await fetch(`http://${ip}:5000/clipboard/set-image`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'text/plain', 'Accept': 'text/plain' },
        body: cleaned, // Sending raw base64 string to avoid JSON parser limits on PC
      });
      clearTimeout(timeout);
      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(errText || `HTTP Error: ${response.status}`);
      }
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async getClipboardImage(ip: string): Promise<string | null> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`http://${ip}:5000/clipboard/get-image`, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'Accept': 'application/json' },
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      const data = await response.json();
      return data?.image ?? null; // null إذا ما فيه صورة حالياً بحافظة PC
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  static async getClipboard(ip: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    try {
      const response = await fetch(`http://${ip}:5000/clipboard/get`, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'Accept': 'text/plain' },
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }
}
