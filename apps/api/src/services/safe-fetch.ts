import https from 'https';
import http from 'http';

/**
 * 安全的 HTTP GET 请求 — 不使用 global fetch (避免 Node 22 + native addons segfault)
 */
export function safeFetch(url: string, options?: { timeout?: number; headers?: Record<string, string> }): Promise<{ ok: boolean; status: number; text: () => Promise<string>; json: () => Promise<any> }> {
  const timeout = options?.timeout || 10000;

  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? https : http;
    const timer = setTimeout(() => {
      req.destroy();
      reject(new Error('The operation was aborted due to timeout'));
    }, timeout);

    const req = mod.get(url, { headers: options?.headers || {} }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        clearTimeout(timer);
        resolve({
          ok: res.statusCode! >= 200 && res.statusCode! < 300,
          status: res.statusCode || 0,
          text: () => Promise.resolve(data),
          json: () => Promise.resolve(JSON.parse(data)),
        });
      });
    });

    req.on('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
  });
}
