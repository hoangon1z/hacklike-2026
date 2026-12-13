// Only injected on public pages when the deployment supplies a measurement ID.
(() => {
  const id = document.currentScript?.dataset.id;
  if (!/^G-[A-Z0-9]+$/.test(id || '') || navigator.globalPrivacyControl) return;
  const key = 'hl43-analytics';
  const panel = document.createElement('aside');
  panel.setAttribute('aria-label','Tùy chọn phân tích truy cập');
  panel.style.cssText = 'position:fixed;bottom:12px;left:12px;max-width:min(360px,90vw);padding:14px;border-radius:12px;background:white;color:#182c45;box-shadow:0 3px 20px #1233;font:14px/1.5 system-ui;z-index:999';
  const option = (caption, action) => {
    const button = document.createElement('button');
    button.textContent = caption;
    button.style.cssText = 'border:0;color:#164b97;padding:10px;cursor:pointer;background:#edf3fc;border-radius:8px;margin:6px 6px 0 0';
    button.onclick = action;
    return button;
  };
  function choose(value) {
    try {localStorage.setItem(key,value)} catch {}
    panel.remove();
    if (value === 'yes') start();
  }
  function start() {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id='+id;
    window.dataLayer = window.dataLayer || [];
    function gtag(){window.dataLayer.push(arguments)}
    gtag('js',new Date());
    gtag('config',id,{page_location:location.origin+location.pathname,allow_google_signals:false,allow_ad_personalization_signals:false});
    document.head.append(script);
  }
  let choice;
  try {choice = localStorage.getItem(key)} catch {}
  if (choice === 'yes') start();
  if (!choice) {
    const text = document.createElement('div');
    text.textContent = 'Bạn có đồng ý cho Hacklike43 dùng Google Analytics để đo lượt xem trang công khai?';
    panel.append(text,option('Đồng ý',()=>choose('yes')),option('Từ chối',()=>choose('no')));
    document.body.append(panel);
  }
  const footer = document.querySelector('footer');
  footer?.append(option('Đổi tùy chọn phân tích',()=>{
    try {localStorage.removeItem(key)} catch {}
    location.reload();
  }));
})();
