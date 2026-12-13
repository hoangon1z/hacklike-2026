location = / { try_files /index.html =404; }
location = /index.html { return 301 /$is_args$args; }
location = /app.html { internal; }
location ^~ /guides-html/ { internal; }

# Only application routes receive the React shell.
location ~ ^/(?:login|register|dashboard|profile|notifications|orders?|schedule|deposit|pricing|support|admin(?:/(?:users|services|orders|payments|audits|system|settings|announcements|blog))?)/?$ {
  add_header X-Robots-Tag "noindex, nofollow" always;
  add_header Cache-Control "no-store" always;
  try_files /app.html =404;
}
location ~ ^/(?:blog(?:/[a-z0-9-]+)?|blog-sitemap\.xml)$ {
  rewrite ^/(.*)$ /api/public-content/$1 break;
  proxy_pass http://api:4000;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_intercept_errors on;
}
location ^~ /api/public-content/ { return 404; }
location ~ ^/([a-z0-9-]+)/$ { return 301 /$1$is_args$args; }
location / {
  try_files /guides-html$uri.html $uri =404;
}
location ~* \.(js|css|png|jpg|jpeg|gif|svg|webp|woff2|ico)$ {
  expires 7d;
  try_files $uri =404;
}
error_page 404 /404.html;
location = /404.html {
  internal;
  add_header X-Robots-Tag noindex always;
}
