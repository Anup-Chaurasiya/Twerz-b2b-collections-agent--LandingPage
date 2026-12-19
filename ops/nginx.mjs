import { publicSettings } from '../scripts/discovery.mjs'

// Render to a private candidate file. Validate with nginx -t before reloading.
const mode = process.argv[2]
if (!['staging', 'gated', 'public'].includes(mode)) throw new Error('Choose staging, gated or public.')
const { origin } = publicSettings({ NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL }, true, true)
const { hostname, port } = new URL(origin)
const api = process.env.PILOT_PORT || '8787'
if (port || !/^[a-z0-9.-]+$/.test(hostname) || !/^\d{4,5}$/.test(api) || +api < 1024 || +api > 65535) {
  throw new Error('Use a DNS name, standard HTTPS port and valid unprivileged API port.')
}
const bind = mode === 'public' ? '' : '127.0.0.1:'
const privacy = mode === 'public' ? '' : 'add_header X-Robots-Tag "noindex, nofollow, noarchive" always;'
const routes = ['early-access', 'events'].map((path, i) => `
    location = /api/${path} {
        if ($http_origin != "${origin}") { set $reject 1; }
        if ($request_method != POST) { set $reject 0; }
        if ($reject = 1) { return 403; }
        limit_req zone=pilot${i} burst=5 nodelay;
        limit_req_status 429;
        client_max_body_size 4k;
        client_body_buffer_size 8k;
        client_body_timeout 15s;
        proxy_cache off;
        proxy_set_header Host $host;
        proxy_set_header Origin $http_origin;
        proxy_set_header Cookie "";
        proxy_set_header Authorization "";
        proxy_set_header Referer "";
        proxy_pass http://127.0.0.1:${api};
    }`).join('\n')
console.log(`limit_req_zone $binary_remote_addr zone=pilot0:1m rate=10r/m;
limit_req_zone $binary_remote_addr zone=pilot1:1m rate=20r/m;
server {
    listen ${bind}80;
    server_name ${hostname};
    access_log off;
    return 308 ${origin}$request_uri;
}
server {
    listen ${bind}443 ssl;
    server_name ${hostname};
    ssl_certificate /etc/twerz/fullchain.pem;
    ssl_certificate_key /etc/twerz/privkey.pem;
    access_log off;
    error_log /dev/null;
    ${privacy}
    if ($host != "${hostname}") { return 404; }
    root /srv/twerz/current/dist;
    index index.html;
    location / { try_files $uri $uri/ =404; }
    location /api/ { return 404; }
    ${routes}
}`)
