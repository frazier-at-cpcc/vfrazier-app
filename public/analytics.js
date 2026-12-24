// Google Analytics for the standalone pages in public/. Astro pages load the same tag in BaseLayout.astro.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', 'G-C7R1E4FYGX');
document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://www.googletagmanager.com/gtag/js?id=G-C7R1E4FYGX' }));
