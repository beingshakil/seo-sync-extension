/* SEO Sync — technology detection (loaded by the background service worker).
   The fingerprints below are written for SEO Sync. Each rule lists the signals that identify one technology:
     url      RegExp (or array) tested against script, stylesheet, iframe and loaded-resource URLs. Group 1 = version.
     js       Global paths read in the page's own JavaScript world. A string / number value is used as the version.
     jsVersion  Extra global path read only for the version once the rule has matched.
     jsPrefix Global variable names that start with this text.
     domKey   Property-name prefixes a framework sets on DOM elements (e.g. React's "__reactFiber").
     dom      CSS selectors (string or array).
     attr     [selector, attribute]: the attribute value is the version.
     meta     { metaName: RegExp } tested against <meta name / property> content. Group 1 = version.
     headers  { headerName: RegExp } tested against the page's HTTP response headers. Group 1 = version.
     cookies  RegExp tested against cookie names readable by the page.
     inline   RegExp tested against inline <script> text.
     cssVar   Custom properties defined on <html> / <body>.
     implies  Names of other technologies this one implies. */
(function (g) {
  const CATS = [
    ['CMS', '#2563eb'], ['Ecommerce', '#16a34a'], ['Page builders', '#0ea5e9'], ['Web frameworks', '#0f172a'],
    ['JavaScript frameworks', '#7c3aed'], ['Static site generators', '#334155'], ['JavaScript libraries', '#d97706'],
    ['UI frameworks', '#0891b2'], ['Font scripts', '#9333ea'], ['Analytics', '#2563eb'], ['Tag managers', '#0d9488'],
    ['Advertising', '#ea580c'], ['Marketing automation', '#db2777'], ['Forms', '#a16207'], ['Live chat', '#16a34a'],
    ['Appointment scheduling', '#4f46e5'], ['Payment processors', '#059669'], ['Video players', '#dc2626'], ['Maps', '#15803d'],
    ['Search', '#4338ca'], ['A/B testing', '#c026d3'], ['Monitoring', '#b91c1c'], ['Reviews', '#ca8a04'], ['Comments', '#0369a1'],
    ['Widgets', '#7e22ce'], ['Cookie consent', '#475569'], ['Accessibility', '#1d4ed8'], ['Security', '#ea580c'], ['SEO', '#16a34a'],
    ['Development', '#1e293b'], ['Performance', '#e11d48'], ['CDN', '#f97316'], ['PaaS', '#111827'], ['Web servers', '#0f766e'],
    ['Caching', '#0e7490'], ['Programming languages', '#6d28d9'], ['Miscellaneous', '#64748b']
  ];

  const R = [
    /* ---------- CMS ---------- */
    { name: 'WordPress', cat: 'CMS', web: 'https://wordpress.org', meta: { generator: /^WordPress ?([\d.]+)?/i },
      url: /\/wp-(?:content|includes)\//, headers: { link: /rel="?https:\/\/api\.w\.org\/"?/i, 'x-pingback': /xmlrpc\.php/i }, implies: ['PHP'] },
    { name: 'Drupal', cat: 'CMS', web: 'https://www.drupal.org', meta: { generator: /^Drupal ?(\d+)?/i }, js: ['Drupal'],
      headers: { 'x-generator': /Drupal ?(\d+)?/i, 'x-drupal-cache': /./, 'x-drupal-dynamic-cache': /./ },
      url: /\/sites\/(?:default|all)\/(?:files|themes|modules)\//, implies: ['PHP'] },
    { name: 'Joomla', cat: 'CMS', web: 'https://www.joomla.org', meta: { generator: /Joomla!?\s*([\d.]+)?/i }, js: ['Joomla'], implies: ['PHP'] },
    { name: 'Ghost', cat: 'CMS', web: 'https://ghost.org', meta: { generator: /^Ghost ?([\d.]+)?/i }, headers: { 'x-ghost-cache-status': /./ } },
    { name: 'HubSpot CMS', cat: 'CMS', web: 'https://www.hubspot.com/products/cms', meta: { generator: /HubSpot/i }, url: /\/_hcms\// },
    { name: 'Webflow', cat: 'CMS', web: 'https://webflow.com', dom: 'html[data-wf-site]', meta: { generator: /Webflow/i }, js: ['Webflow'],
      url: /(?:assets|cdn\.prod)\.website-files\.com/ },
    { name: 'Wix', cat: 'CMS', web: 'https://www.wix.com', meta: { generator: /Wix\.com Website Builder/i }, headers: { 'x-wix-request-id': /./ },
      url: /static\.parastorage\.com|static\.wixstatic\.com/ },
    { name: 'Squarespace', cat: 'CMS', web: 'https://www.squarespace.com', js: ['Static.SQUARESPACE_CONTEXT'],
      url: /static1?\.squarespace\.com|assets\.squarespace\.com/, headers: { server: /Squarespace/i } },
    { name: 'Framer', cat: 'CMS', web: 'https://www.framer.com', meta: { generator: /^Framer ?([\w.]+)?/i },
      dom: '[data-framer-hydrate-v2], [data-framer-name]', url: /framerusercontent\.com/, headers: { server: /Framer/i } },
    { name: 'Blogger', cat: 'CMS', web: 'https://www.blogger.com', meta: { generator: /^Blogger$/i }, url: /\.blogger\.com\/static|blogblog\.com/ },
    { name: 'Duda', cat: 'CMS', web: 'https://www.duda.co', url: /\.cdn-website\.com/, js: ['dmAPI'] },
    { name: 'Weebly', cat: 'CMS', web: 'https://www.weebly.com', url: /cdn\d*\.editmysite\.com/ },
    { name: 'Sanity', cat: 'CMS', web: 'https://www.sanity.io', url: /cdn\.sanity\.io/ },
    { name: 'Storyblok', cat: 'CMS', web: 'https://www.storyblok.com', url: /a\.storyblok\.com/ },
    { name: 'Contentful', cat: 'CMS', web: 'https://www.contentful.com', url: /(?:images|videos|assets)\.ctfassets\.net/ },

    /* ---------- Ecommerce ---------- */
    { name: 'Shopify', cat: 'Ecommerce', web: 'https://www.shopify.com', js: ['Shopify.shop'], url: /cdn\.shopify\.com|\/cdn\/shop\//,
      headers: { 'x-shopid': /./, 'x-shopify-stage': /./, 'powered-by': /Shopify/i } },
    { name: 'WooCommerce', cat: 'Ecommerce', web: 'https://woocommerce.com', meta: { generator: /WooCommerce ([\d.]+)/i },
      url: /\/wp-content\/plugins\/woocommerce\//, dom: 'body.woocommerce, body.woocommerce-page', implies: ['WordPress'] },
    { name: 'Magento', cat: 'Ecommerce', web: 'https://business.adobe.com/products/magento/magento-commerce.html', js: ['Mage.Cookies'],
      url: /\/static\/(?:version\d+\/)?frontend\//, cookies: /^X-Magento-Vary$/, implies: ['PHP'] },
    { name: 'PrestaShop', cat: 'Ecommerce', web: 'https://www.prestashop.com', meta: { generator: /PrestaShop/i }, js: ['prestashop'],
      cookies: /^PrestaShop-/, implies: ['PHP'] },
    { name: 'BigCommerce', cat: 'Ecommerce', web: 'https://www.bigcommerce.com', url: /cdn\d*\.bigcommerce\.com/, js: ['BCData'] },
    { name: 'Ecwid', cat: 'Ecommerce', web: 'https://www.ecwid.com', url: /app\.ecwid\.com\/script\.js/, js: ['Ecwid'] },
    { name: 'Snipcart', cat: 'Ecommerce', web: 'https://snipcart.com', url: /cdn\.snipcart\.com/, dom: '#snipcart' },

    /* ---------- Page builders ---------- */
    { name: 'Elementor', cat: 'Page builders', web: 'https://elementor.com', meta: { generator: /Elementor ([\d.]+)/i },
      url: /\/wp-content\/plugins\/elementor\//, js: ['elementorFrontend'], implies: ['WordPress'] },
    { name: 'Divi', cat: 'Page builders', web: 'https://www.elegantthemes.com/gallery/divi/', url: /\/wp-content\/themes\/Divi\//, js: ['DIVI'], implies: ['WordPress'] },
    { name: 'WPBakery', cat: 'Page builders', web: 'https://wpbakery.com', meta: { generator: /WPBakery/i }, url: /\/plugins\/js_composer\//, implies: ['WordPress'] },
    { name: 'Beaver Builder', cat: 'Page builders', web: 'https://www.wpbeaverbuilder.com', url: /\/plugins\/bb-plugin\//, dom: '.fl-builder-content', implies: ['WordPress'] },
    { name: 'Oxygen', cat: 'Page builders', web: 'https://oxygenbuilder.com', url: /\/plugins\/oxygen\//, implies: ['WordPress'] },
    { name: 'Bricks', cat: 'Page builders', web: 'https://bricksbuilder.io', url: /\/themes\/bricks\//, dom: '.brxe-section, .brxe-container', implies: ['WordPress'] },

    /* ---------- Web frameworks ---------- */
    { name: 'Next.js', cat: 'Web frameworks', web: 'https://nextjs.org', js: ['next.version', '__NEXT_DATA__', '__next_f'],
      url: /\/_next\/static\//, headers: { 'x-powered-by': /Next\.js ?([\d.]+)?/i, 'x-nextjs-cache': /./, 'x-nextjs-prerender': /./ },
      implies: ['React'] },
    { name: 'Nuxt', cat: 'Web frameworks', web: 'https://nuxt.com', js: ['__NUXT__', '$nuxt'], dom: '#__nuxt, #__NUXT_DATA__',
      url: /\/_nuxt\//, implies: ['Vue.js'] },
    { name: 'Remix', cat: 'Web frameworks', web: 'https://remix.run', js: ['__remixContext'], implies: ['React'] },
    { name: 'React Router', cat: 'Web frameworks', web: 'https://reactrouter.com', js: ['__reactRouterContext', '__reactRouterVersion'], implies: ['React'] },
    { name: 'SvelteKit', cat: 'Web frameworks', web: 'https://svelte.dev/docs/kit', jsPrefix: ['__sveltekit_'], dom: '[data-sveltekit-preload-data]',
      url: /\/_app\/immutable\//, implies: ['Svelte'] },
    { name: 'Ruby on Rails', cat: 'Web frameworks', web: 'https://rubyonrails.org', meta: { 'csrf-param': /^authenticity_token$/ }, implies: ['Ruby'] },
    { name: 'Laravel', cat: 'Web frameworks', web: 'https://laravel.com', cookies: /^laravel_session$/, implies: ['PHP'] },
    { name: 'Django', cat: 'Web frameworks', web: 'https://www.djangoproject.com', cookies: /^(?:csrftoken|django_language)$/,
      dom: 'input[name="csrfmiddlewaretoken"]', implies: ['Python'] },
    { name: 'ASP.NET', cat: 'Web frameworks', web: 'https://dotnet.microsoft.com/apps/aspnet',
      headers: { 'x-aspnet-version': /([\d.]+)/, 'x-powered-by': /ASP\.NET/i, 'x-aspnetmvc-version': /./ },
      dom: 'input[name="__VIEWSTATE"]', cookies: /^ASP\.NET_SessionId$/ },
    { name: 'Express', cat: 'Web frameworks', web: 'https://expressjs.com', headers: { 'x-powered-by': /^Express$/i }, implies: ['Node.js'] },

    /* ---------- JavaScript frameworks ---------- */
    { name: 'React', cat: 'JavaScript frameworks', web: 'https://react.dev', js: ['React.version'],
      domKey: ['__reactFiber', '__reactContainer', '_reactRootContainer', '__reactInternalInstance'], dom: '[data-reactroot]' },
    { name: 'Vue.js', cat: 'JavaScript frameworks', web: 'https://vuejs.org', js: ['Vue.version', '__VUE__'], domKey: ['__vue__', '__vue_app__'], dom: '[data-v-app]' },
    { name: 'Angular', cat: 'JavaScript frameworks', web: 'https://angular.dev', attr: ['[ng-version]', 'ng-version'] },
    { name: 'AngularJS', cat: 'JavaScript frameworks', web: 'https://angularjs.org', js: ['angular.version.full'], dom: '[ng-app], [data-ng-app]' },
    { name: 'Svelte', cat: 'JavaScript frameworks', web: 'https://svelte.dev', js: ['__svelte'], dom: '[class*=" svelte-"], [class^="svelte-"]' },
    { name: 'SolidJS', cat: 'JavaScript frameworks', web: 'https://www.solidjs.com', js: ['_$HY'] },
    { name: 'Qwik', cat: 'JavaScript frameworks', web: 'https://qwik.dev', dom: '[q\\:container]' },
    { name: 'Alpine.js', cat: 'JavaScript frameworks', web: 'https://alpinejs.dev', js: ['Alpine.version'], dom: '[x-data]' },
    { name: 'Ember.js', cat: 'JavaScript frameworks', web: 'https://emberjs.com', js: ['Ember.VERSION'] },
    { name: 'Backbone.js', cat: 'JavaScript frameworks', web: 'https://backbonejs.org', js: ['Backbone.VERSION'] },
    { name: 'Lit', cat: 'JavaScript frameworks', web: 'https://lit.dev', js: ['litElementVersions.0', 'litHtmlVersions.0'] },
    { name: 'htmx', cat: 'JavaScript frameworks', web: 'https://htmx.org', js: ['htmx.version'], dom: '[hx-get], [hx-post], [data-hx-get]' },
    { name: 'Hotwire Turbo', cat: 'JavaScript frameworks', web: 'https://turbo.hotwired.dev', js: ['Turbo.session'], dom: 'turbo-frame' },
    { name: 'Knockout.js', cat: 'JavaScript frameworks', web: 'https://knockoutjs.com', js: ['ko.version'] },
    { name: 'Meteor', cat: 'JavaScript frameworks', web: 'https://www.meteor.com', js: ['Meteor.release', '__meteor_runtime_config__'] },

    /* ---------- Static site generators ---------- */
    { name: 'Gatsby', cat: 'Static site generators', web: 'https://www.gatsbyjs.com', meta: { generator: /^Gatsby ([\d.]+)/i }, dom: '#___gatsby',
      url: /\/page-data\/.*page-data\.json/, implies: ['React'] },
    { name: 'Astro', cat: 'Static site generators', web: 'https://astro.build', meta: { generator: /^Astro v?([\d.]+)/i },
      dom: 'astro-island, [data-astro-cid]' },
    { name: 'Hugo', cat: 'Static site generators', web: 'https://gohugo.io', meta: { generator: /^Hugo ([\d.]+)/i } },
    { name: 'Jekyll', cat: 'Static site generators', web: 'https://jekyllrb.com', meta: { generator: /^Jekyll v?([\d.]+)/i } },
    { name: 'Eleventy', cat: 'Static site generators', web: 'https://www.11ty.dev', meta: { generator: /^Eleventy v?([\d.]+)/i } },
    { name: 'Docusaurus', cat: 'Static site generators', web: 'https://docusaurus.io', meta: { generator: /^Docusaurus v?([\d.]+)/i }, implies: ['React'] },
    { name: 'VitePress', cat: 'Static site generators', web: 'https://vitepress.dev', meta: { generator: /^VitePress v?([\d.]+)/i }, implies: ['Vue.js'] },
    { name: 'Hexo', cat: 'Static site generators', web: 'https://hexo.io', meta: { generator: /^Hexo ([\d.]+)/i } },
    { name: 'MkDocs', cat: 'Static site generators', web: 'https://www.mkdocs.org', meta: { generator: /^mkdocs-([\d.]+)/i } },

    /* ---------- JavaScript libraries ---------- */
    { name: 'jQuery', cat: 'JavaScript libraries', web: 'https://jquery.com', js: ['jQuery.fn.jquery'], url: /jquery[.-]([\d.]+)(?:\.slim)?(?:\.min)?\.js/i },
    { name: 'jQuery UI', cat: 'JavaScript libraries', web: 'https://jqueryui.com', js: ['jQuery.ui.version'], implies: ['jQuery'] },
    { name: 'jQuery Migrate', cat: 'JavaScript libraries', web: 'https://github.com/jquery/jquery-migrate', js: ['jQuery.migrateVersion'], implies: ['jQuery'] },
    { name: 'Lodash', cat: 'JavaScript libraries', web: 'https://lodash.com', js: ['_.flatMapDeep'], jsVersion: '_.VERSION' },
    { name: 'Underscore.js', cat: 'JavaScript libraries', web: 'https://underscorejs.org', js: ['_.findWhere'], jsVersion: '_.VERSION' },
    { name: 'Moment.js', cat: 'JavaScript libraries', web: 'https://momentjs.com', js: ['moment.version'] },
    { name: 'Day.js', cat: 'JavaScript libraries', web: 'https://day.js.org', js: ['dayjs'] },
    { name: 'Axios', cat: 'JavaScript libraries', web: 'https://axios-http.com', js: ['axios.VERSION'] },
    { name: 'core-js', cat: 'JavaScript libraries', web: 'https://github.com/zloirock/core-js', js: ['__core-js_shared__.versions.0.version'] },
    { name: 'GSAP', cat: 'JavaScript libraries', web: 'https://gsap.com', js: ['gsap.version', 'TweenMax.version', 'TweenLite.version'] },
    { name: 'Lenis', cat: 'JavaScript libraries', web: 'https://lenis.darkroom.engineering', js: ['lenisVersion'], dom: 'html.lenis' },
    { name: 'Locomotive Scroll', cat: 'JavaScript libraries', web: 'https://locomotivemtl.github.io/locomotive-scroll/', dom: 'html.has-scroll-smooth, [data-scroll-container]' },
    { name: 'Barba.js', cat: 'JavaScript libraries', web: 'https://barba.js.org', js: ['barba.version'], dom: '[data-barba="wrapper"]' },
    { name: 'Swiper', cat: 'JavaScript libraries', web: 'https://swiperjs.com', js: ['Swiper'], dom: '.swiper-wrapper', url: /swiper(?:-bundle)?(?:\.min)?\.(?:js|css)/ },
    { name: 'Slick', cat: 'JavaScript libraries', web: 'https://kenwheeler.github.io/slick/', dom: '.slick-slider', url: /slick(?:\.min)?\.js/ },
    { name: 'Owl Carousel', cat: 'JavaScript libraries', web: 'https://owlcarousel2.github.io/OwlCarousel2/', dom: '.owl-carousel' },
    { name: 'Splide', cat: 'JavaScript libraries', web: 'https://splidejs.com', js: ['Splide'], dom: '.splide' },
    { name: 'Flickity', cat: 'JavaScript libraries', web: 'https://flickity.metafizzy.co', js: ['Flickity'], dom: '.flickity-enabled' },
    { name: 'Three.js', cat: 'JavaScript libraries', web: 'https://threejs.org', js: ['__THREE__', 'THREE.REVISION'] },
    { name: 'Chart.js', cat: 'JavaScript libraries', web: 'https://www.chartjs.org', js: ['Chart.version'] },
    { name: 'D3', cat: 'JavaScript libraries', web: 'https://d3js.org', js: ['d3.version'] },
    { name: 'Lottie', cat: 'JavaScript libraries', web: 'https://airbnb.io/lottie/', js: ['lottie', 'bodymovin'], dom: 'lottie-player, dotlottie-player, dotlottie-wc' },
    { name: 'AOS', cat: 'JavaScript libraries', web: 'https://michalsnik.github.io/aos/', js: ['AOS'], dom: '[data-aos]' },
    { name: 'Hammer.js', cat: 'JavaScript libraries', web: 'https://hammerjs.github.io', js: ['Hammer.VERSION'] },
    { name: 'Fancybox', cat: 'JavaScript libraries', web: 'https://fancyapps.com', js: ['Fancybox', 'jQuery.fancybox.version'] },
    { name: 'Modernizr', cat: 'JavaScript libraries', web: 'https://modernizr.com', js: ['Modernizr._version'] },
    { name: 'highlight.js', cat: 'JavaScript libraries', web: 'https://highlightjs.org', js: ['hljs.versionString'] },
    { name: 'Prism', cat: 'JavaScript libraries', web: 'https://prismjs.com', js: ['Prism.highlightAll'] },
    { name: 'Clipboard.js', cat: 'JavaScript libraries', web: 'https://clipboardjs.com', js: ['ClipboardJS'] },
    { name: 'tsParticles', cat: 'JavaScript libraries', web: 'https://particles.js.org', js: ['tsParticles', 'particlesJS'] },
    { name: 'RequireJS', cat: 'JavaScript libraries', web: 'https://requirejs.org', js: ['requirejs.version'] },
    { name: 'MooTools', cat: 'JavaScript libraries', web: 'https://mootools.net', js: ['MooTools.version'] },
    { name: 'Prototype', cat: 'JavaScript libraries', web: 'http://prototypejs.org', js: ['Prototype.Version'] },
    { name: 'Emotion', cat: 'JavaScript libraries', web: 'https://emotion.sh', dom: 'style[data-emotion]' },
    { name: 'styled-components', cat: 'JavaScript libraries', web: 'https://styled-components.com', dom: 'style[data-styled]' },

    /* ---------- UI frameworks ---------- */
    { name: 'Bootstrap', cat: 'UI frameworks', web: 'https://getbootstrap.com', js: ['bootstrap.Tooltip.VERSION', 'jQuery.fn.tooltip.Constructor.VERSION'],
      cssVar: ['--bs-blue', '--bs-body-font-family'], url: [/bootstrap@([\d.]+)/, /\bbootstrap(?:\.bundle)?(?:\.min)?\.(?:js|css)(?:$|\?)/] },
    { name: 'Tailwind CSS', cat: 'UI frameworks', web: 'https://tailwindcss.com', js: ['tailwind.config'],
      cssVar: ['--tw-ring-offset-width', '--tw-ring-color', '--tw-shadow', '--tw-translate-x', '--tw-border-spacing-x', '--tw-scale-x',
        '--tw-rotate', '--tw-space-y-reverse', '--tw-border-style', '--tw-font-weight', '--tw-leading', '--tw-gradient-from', '--tw-outline-style'],
      url: /cdn\.tailwindcss\.com|@tailwindcss\/browser/ },
    { name: 'Bulma', cat: 'UI frameworks', web: 'https://bulma.io', cssVar: ['--bulma-primary-h'], url: /bulma(?:\.min)?\.css/ },
    { name: 'Foundation', cat: 'UI frameworks', web: 'https://get.foundation', js: ['Foundation.version'] },
    { name: 'Materialize CSS', cat: 'UI frameworks', web: 'https://materializecss.github.io/materialize/', url: /materialize(?:\.min)?\.(?:js|css)/ },
    { name: 'MUI', cat: 'UI frameworks', web: 'https://mui.com', dom: '[class*="MuiBox-root"], [class*="MuiButtonBase-root"], [class*="MuiTypography-root"]', implies: ['React'] },
    { name: 'Chakra UI', cat: 'UI frameworks', web: 'https://chakra-ui.com', cssVar: ['--chakra-colors-blue-500'], dom: '[class*="chakra-"]', implies: ['React'] },
    { name: 'Ant Design', cat: 'UI frameworks', web: 'https://ant.design', dom: '[class*="ant-btn"], [class*="ant-layout"], [class*="ant-row"]' },
    { name: 'Radix UI', cat: 'UI frameworks', web: 'https://www.radix-ui.com', dom: '[data-radix-popper-content-wrapper], [data-radix-collection-item], [data-radix-scroll-area-viewport]', implies: ['React'] },
    { name: 'Headless UI', cat: 'UI frameworks', web: 'https://headlessui.com', dom: '[id^="headlessui-"]' },
    { name: 'Animate.css', cat: 'UI frameworks', web: 'https://animate.style', dom: '.animate__animated' },

    /* ---------- Font scripts ---------- */
    { name: 'Google Fonts', cat: 'Font scripts', web: 'https://fonts.google.com', url: /fonts\.googleapis\.com|fonts\.gstatic\.com/ },
    { name: 'Adobe Fonts', cat: 'Font scripts', web: 'https://fonts.adobe.com', url: /use\.typekit\.net|p\.typekit\.net/, js: ['Typekit'] },
    { name: 'Font Awesome', cat: 'Font scripts', web: 'https://fontawesome.com', url: /font-?awesome|kit\.fontawesome\.com|use\.fontawesome\.com/i, js: ['FontAwesome'] },
    { name: 'Bunny Fonts', cat: 'Font scripts', web: 'https://fonts.bunny.net', url: /fonts\.bunny\.net/ },
    { name: 'Web Font Loader', cat: 'Font scripts', web: 'https://github.com/typekit/webfontloader', js: ['WebFont.load'] },

    /* ---------- Analytics ---------- */
    { name: 'Google Analytics', cat: 'Analytics', web: 'https://marketingplatform.google.com/about/analytics/',
      url: [/google-analytics\.com\/(?:analytics|ga|urchin)\.js/, /googletagmanager\.com\/gtag\/js\?id=(?:G|UA)-/, /(?:google-analytics|analytics\.google)\.com\/g\/collect/],
      inline: /gtag\(\s*['"]config['"]\s*,\s*['"](?:G|UA)-/ },
    { name: 'Microsoft Clarity', cat: 'Analytics', web: 'https://clarity.microsoft.com', url: /clarity\.ms\/(?:tag|s)\//, js: ['clarity'] },
    { name: 'Hotjar', cat: 'Analytics', web: 'https://www.hotjar.com', js: ['_hjSettings'], url: /static\.hotjar\.com|script\.hotjar\.com/ },
    { name: 'Vercel Analytics', cat: 'Analytics', web: 'https://vercel.com/analytics', url: /\/_vercel\/insights\/|va\.vercel-scripts\.com\/v1\/script|vitals\.vercel-insights\.com/ },
    { name: 'Vercel Speed Insights', cat: 'Analytics', web: 'https://vercel.com/docs/speed-insights', url: /\/_vercel\/speed-insights\/|va\.vercel-scripts\.com\/v1\/speed-insights/ },
    { name: 'Plausible', cat: 'Analytics', web: 'https://plausible.io', url: /plausible\.io\/js\//, js: ['plausible'] },
    { name: 'Fathom', cat: 'Analytics', web: 'https://usefathom.com', url: /cdn\.usefathom\.com/ },
    { name: 'Matomo', cat: 'Analytics', web: 'https://matomo.org', js: ['Matomo', 'Piwik'], url: /\/(?:matomo|piwik)\.js/ },
    { name: 'Mixpanel', cat: 'Analytics', web: 'https://mixpanel.com', js: ['mixpanel.__loaded'], url: /cdn\.mxpnl\.com/ },
    { name: 'Segment', cat: 'Analytics', web: 'https://segment.com', js: ['analytics.SNIPPET_VERSION'], url: /cdn\.segment\.com/ },
    { name: 'Amplitude', cat: 'Analytics', web: 'https://amplitude.com', url: /cdn\.amplitude\.com/ },
    { name: 'Heap', cat: 'Analytics', web: 'https://www.heap.io', js: ['heap.appid'], url: /cdn\.heapanalytics\.com/ },
    { name: 'PostHog', cat: 'Analytics', web: 'https://posthog.com', js: ['posthog.__loaded'], url: /[\w-]+\.i\.posthog\.com|posthog\.com\/static\// },
    { name: 'Meta Pixel', cat: 'Analytics', web: 'https://www.facebook.com/business/tools/meta-pixel', js: ['fbq'], url: /connect\.facebook\.net\/[\w_]+\/fbevents\.js/ },
    { name: 'LinkedIn Insight Tag', cat: 'Analytics', web: 'https://business.linkedin.com/marketing-solutions/insight-tag', js: ['_linkedin_partner_id'], url: /snap\.licdn\.com\/li\.lms-analytics/ },
    { name: 'TikTok Pixel', cat: 'Analytics', web: 'https://ads.tiktok.com/help/article/tiktok-pixel', js: ['ttq'], url: /analytics\.tiktok\.com/ },
    { name: 'X Pixel', cat: 'Analytics', web: 'https://business.x.com/en/help/campaign-measurement-and-analytics/conversion-tracking-for-websites', js: ['twq'], url: /static\.ads-twitter\.com/ },
    { name: 'Pinterest Tag', cat: 'Analytics', web: 'https://help.pinterest.com/en/business/article/track-conversions-with-pinterest-tag', js: ['pintrk'], url: /s\.pinimg\.com\/ct\/core\.js/ },
    { name: 'Yandex Metrica', cat: 'Analytics', web: 'https://metrica.yandex.com', js: ['ym'], url: /mc\.yandex\.(?:ru|com)\/metrika/ },
    { name: 'Cloudflare Web Analytics', cat: 'Analytics', web: 'https://www.cloudflare.com/web-analytics/', url: /static\.cloudflareinsights\.com\/beacon/, dom: 'script[data-cf-beacon]' },
    { name: 'Simple Analytics', cat: 'Analytics', web: 'https://www.simpleanalytics.com', url: /scripts\.simpleanalyticscdn\.com/ },
    { name: 'Umami', cat: 'Analytics', web: 'https://umami.is', url: /cloud\.umami\.is\/script\.js/, js: ['umami.track'] },
    { name: 'FullStory', cat: 'Analytics', web: 'https://www.fullstory.com', js: ['_fs_namespace'], url: /edge\.fullstory\.com|fullstory\.com\/s\/fs\.js/ },
    { name: 'Mouseflow', cat: 'Analytics', web: 'https://mouseflow.com', url: /cdn\.mouseflow\.com/ },
    { name: 'Crazy Egg', cat: 'Analytics', web: 'https://www.crazyegg.com', url: /script\.crazyegg\.com/ },
    { name: 'Lucky Orange', cat: 'Analytics', web: 'https://www.luckyorange.com', url: /tools\.luckyorange\.com|\.luckyorange\.(?:com|net)/ },

    /* ---------- Tag managers ---------- */
    { name: 'Google Tag Manager', cat: 'Tag managers', web: 'https://tagmanager.google.com', url: /googletagmanager\.com\/gtm\.js/, js: ['google_tag_manager'],
      dom: 'iframe[src*="googletagmanager.com/ns.html"]' },
    { name: 'Tealium', cat: 'Tag managers', web: 'https://tealium.com', js: ['utag'], url: /tags\.tiqcdn\.com/ },
    { name: 'Adobe Experience Platform Launch', cat: 'Tag managers', web: 'https://experienceleague.adobe.com/docs/experience-platform/tags/home.html', js: ['_satellite'], url: /assets\.adobedtm\.com/ },
    { name: 'Cloudflare Zaraz', cat: 'Tag managers', web: 'https://www.cloudflare.com/application-services/products/zaraz/', url: /\/cdn-cgi\/zaraz\//, js: ['zaraz'] },

    /* ---------- Advertising ---------- */
    { name: 'Google AdSense', cat: 'Advertising', web: 'https://adsense.google.com', url: /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/, dom: 'ins.adsbygoogle' },
    { name: 'Google Ads', cat: 'Advertising', web: 'https://ads.google.com', url: [/googleadservices\.com\/pagead\/conversion/, /googletagmanager\.com\/gtag\/js\?id=AW-/], inline: /['"]AW-\d+['"]/ },
    { name: 'Google Publisher Tag', cat: 'Advertising', web: 'https://developers.google.com/publisher-tag', js: ['googletag.apiReady'], url: /securepubads\.g\.doubleclick\.net\/tag\/js\/gpt\.js/ },
    { name: 'Microsoft Advertising', cat: 'Advertising', web: 'https://ads.microsoft.com', js: ['UET'], url: /bat\.bing\.com\/bat\.js/ },
    { name: 'Taboola', cat: 'Advertising', web: 'https://www.taboola.com', url: /cdn\.taboola\.com/ },
    { name: 'Outbrain', cat: 'Advertising', web: 'https://www.outbrain.com', url: /widgets\.outbrain\.com/ },
    { name: 'Criteo', cat: 'Advertising', web: 'https://www.criteo.com', url: /static\.criteo\.net/ },
    { name: 'Amazon Publisher Services', cat: 'Advertising', web: 'https://aps.amazon.com', js: ['apstag'] },
    { name: 'Mediavine', cat: 'Advertising', web: 'https://www.mediavine.com', url: /scripts\.mediavine\.com/ },
    { name: 'Ezoic', cat: 'Advertising', web: 'https://www.ezoic.com', url: /ezojs\.com|go\.ezoic\.net/, js: ['ezstandalone'] },

    /* ---------- Marketing automation ---------- */
    { name: 'HubSpot', cat: 'Marketing automation', web: 'https://www.hubspot.com', js: ['_hsq'],
      url: /js\.hs-scripts\.com|js\.hs-analytics\.net|js\.hsforms\.net|js\.hs-banner\.com|js\.usemessages\.com/ },
    { name: 'Mailchimp', cat: 'Marketing automation', web: 'https://mailchimp.com', url: /chimpstatic\.com|list-manage\.com/, dom: 'form[action*="list-manage.com"]' },
    { name: 'Klaviyo', cat: 'Marketing automation', web: 'https://www.klaviyo.com', js: ['_learnq'], url: /static\.klaviyo\.com/ },
    { name: 'Marketo', cat: 'Marketing automation', web: 'https://business.adobe.com/products/marketo/adobe-marketo.html', js: ['Munchkin'], url: /munchkin\.marketo\.net/ },
    { name: 'Salesforce Pardot', cat: 'Marketing automation', web: 'https://www.salesforce.com/marketing/b2b-automation/', js: ['piAId'], url: /pi\.pardot\.com/ },
    { name: 'ActiveCampaign', cat: 'Marketing automation', web: 'https://www.activecampaign.com', url: /trackcmp\.net|\.activehosted\.com/ },
    { name: 'Kit (ConvertKit)', cat: 'Marketing automation', web: 'https://kit.com', url: /convertkit\.com|kit\.com\/ck\.5\.js/ },
    { name: 'Brevo', cat: 'Marketing automation', web: 'https://www.brevo.com', url: /sibautomation\.com|sibforms\.com/ },
    { name: 'OptinMonster', cat: 'Marketing automation', web: 'https://optinmonster.com', url: /a\.omappapi\.com/ },

    /* ---------- Forms ---------- */
    { name: 'Typeform', cat: 'Forms', web: 'https://www.typeform.com', url: /embed\.typeform\.com/, dom: '[data-tf-widget], [data-tf-popup]' },
    { name: 'Jotform', cat: 'Forms', web: 'https://www.jotform.com', url: /jotfor\.ms|jotform\.com/ },
    { name: 'Google Forms', cat: 'Forms', web: 'https://www.google.com/forms/about/', dom: 'iframe[src*="docs.google.com/forms"]' },
    { name: 'Tally', cat: 'Forms', web: 'https://tally.so', url: /tally\.so\/widgets/, dom: 'iframe[src*="tally.so"], iframe[data-tally-src]' },
    { name: 'Contact Form 7', cat: 'Forms', web: 'https://contactform7.com', url: /\/wp-content\/plugins\/contact-form-7\//, implies: ['WordPress'] },
    { name: 'Gravity Forms', cat: 'Forms', web: 'https://www.gravityforms.com', url: /\/wp-content\/plugins\/gravityforms\//, implies: ['WordPress'] },
    { name: 'WPForms', cat: 'Forms', web: 'https://wpforms.com', url: /\/wp-content\/plugins\/wpforms/, implies: ['WordPress'] },

    /* ---------- Live chat ---------- */
    { name: 'Intercom', cat: 'Live chat', web: 'https://www.intercom.com', js: ['Intercom'], url: /widget\.intercom\.io|js\.intercomcdn\.com/ },
    { name: 'Drift', cat: 'Live chat', web: 'https://www.salesloft.com/platform/drift', js: ['drift.SNIPPET_VERSION'], url: /js\.driftt\.com/ },
    { name: 'Crisp', cat: 'Live chat', web: 'https://crisp.chat', js: ['$crisp'], url: /client\.crisp\.chat/ },
    { name: 'Tawk.to', cat: 'Live chat', web: 'https://www.tawk.to', js: ['Tawk_API'], url: /embed\.tawk\.to/ },
    { name: 'Zendesk', cat: 'Live chat', web: 'https://www.zendesk.com', js: ['zE'], url: /static\.zdassets\.com|v2\.zopim\.com/ },
    { name: 'LiveChat', cat: 'Live chat', web: 'https://www.livechat.com', js: ['LiveChatWidget', '__lc'], url: /cdn\.livechatinc\.com/ },
    { name: 'Tidio', cat: 'Live chat', web: 'https://www.tidio.com', js: ['tidioChatApi'], url: /code\.tidio\.co/ },
    { name: 'Olark', cat: 'Live chat', web: 'https://www.olark.com', url: /static\.olark\.com/ },
    { name: 'Freshchat', cat: 'Live chat', web: 'https://www.freshworks.com/live-chat-software/', js: ['fcWidget'], url: /wchat\.freshchat\.com/ },
    { name: 'WhatsApp Business Chat', cat: 'Live chat', web: 'https://business.whatsapp.com',
      dom: 'a[href*="wa.me/"], a[href*="api.whatsapp.com/send"], a[href*="web.whatsapp.com/send"], a[href^="whatsapp:"]' },
    { name: 'Chatbase', cat: 'Live chat', web: 'https://www.chatbase.co', url: /chatbase\.co\/embed/ },

    /* ---------- Appointment scheduling ---------- */
    { name: 'Calendly', cat: 'Appointment scheduling', web: 'https://calendly.com', url: /assets\.calendly\.com/, js: ['Calendly'],
      dom: '.calendly-inline-widget, [data-url*="calendly.com"], iframe[src*="calendly.com"], a[href*="calendly.com/"]' },
    { name: 'Cal.com', cat: 'Appointment scheduling', web: 'https://cal.com', url: /app\.cal\.com\/embed/, dom: 'a[href^="https://cal.com/"], [data-cal-link]' },
    { name: 'Acuity Scheduling', cat: 'Appointment scheduling', web: 'https://acuityscheduling.com', url: /embed\.acuityscheduling\.com/,
      dom: 'iframe[src*="acuityscheduling.com"]' },
    { name: 'HubSpot Meetings', cat: 'Appointment scheduling', web: 'https://www.hubspot.com/products/sales/schedule-meeting', dom: '.meetings-iframe-container' },

    /* ---------- Payment processors ---------- */
    { name: 'Stripe', cat: 'Payment processors', web: 'https://stripe.com', url: /js\.stripe\.com/, js: ['Stripe'] },
    { name: 'PayPal', cat: 'Payment processors', web: 'https://www.paypal.com', url: /paypal\.com\/sdk\/js|paypalobjects\.com/, js: ['paypal.version'] },
    { name: 'Klarna', cat: 'Payment processors', web: 'https://www.klarna.com', url: /klarnacdn\.net|js\.klarna\.com/ },
    { name: 'Square', cat: 'Payment processors', web: 'https://squareup.com', url: /js\.squareup\.com|web\.squarecdn\.com/ },
    { name: 'Paddle', cat: 'Payment processors', web: 'https://www.paddle.com', url: /cdn\.paddle\.com/, js: ['Paddle'] },
    { name: 'Lemon Squeezy', cat: 'Payment processors', web: 'https://www.lemonsqueezy.com', url: /lemonsqueezy\.com\/js\/lemon\.js|assets\.lemonsqueezy\.com/ },
    { name: 'Razorpay', cat: 'Payment processors', web: 'https://razorpay.com', url: /checkout\.razorpay\.com/ },
    { name: 'Gumroad', cat: 'Payment processors', web: 'https://gumroad.com', url: /gumroad\.com\/js\/gumroad/ },

    /* ---------- Video players ---------- */
    { name: 'YouTube', cat: 'Video players', web: 'https://www.youtube.com', js: ['YT.Player'],
      dom: 'iframe[src*="youtube.com/embed"], iframe[src*="youtube-nocookie.com/embed"], lite-youtube' },
    { name: 'Vimeo', cat: 'Video players', web: 'https://vimeo.com', url: /player\.vimeo\.com/, dom: 'iframe[src*="player.vimeo.com"]' },
    { name: 'Wistia', cat: 'Video players', web: 'https://wistia.com', url: /fast\.wistia\.(?:com|net)/, js: ['Wistia'] },
    { name: 'Vidyard', cat: 'Video players', web: 'https://www.vidyard.com', url: /play\.vidyard\.com/ },
    { name: 'Video.js', cat: 'Video players', web: 'https://videojs.com', js: ['videojs.VERSION'] },
    { name: 'JW Player', cat: 'Video players', web: 'https://www.jwplayer.com', js: ['jwplayer.version'] },
    { name: 'Plyr', cat: 'Video players', web: 'https://plyr.io', js: ['Plyr'], dom: '.plyr' },
    { name: 'Mux', cat: 'Video players', web: 'https://www.mux.com', url: /stream\.mux\.com/, dom: 'mux-player, mux-video' },

    /* ---------- Maps ---------- */
    { name: 'Google Maps', cat: 'Maps', web: 'https://developers.google.com/maps', js: ['google.maps.version'],
      url: /maps\.googleapis\.com\/maps\/api\/js/, dom: 'iframe[src*="google.com/maps/embed"], iframe[src*="maps.google.com"]' },
    { name: 'Mapbox', cat: 'Maps', web: 'https://www.mapbox.com', js: ['mapboxgl.version'], url: /api\.mapbox\.com/ },
    { name: 'Leaflet', cat: 'Maps', web: 'https://leafletjs.com', js: ['L.version'], dom: '.leaflet-container' },
    { name: 'OpenStreetMap', cat: 'Maps', web: 'https://www.openstreetmap.org', dom: 'iframe[src*="openstreetmap.org"]' },

    /* ---------- Search ---------- */
    { name: 'Algolia', cat: 'Search', web: 'https://www.algolia.com', url: /algolia(?:net)?\.(?:com|net)|algoliasearch/, js: ['algoliasearch'] },
    { name: 'DocSearch', cat: 'Search', web: 'https://docsearch.algolia.com', dom: '.DocSearch, .DocSearch-Button', implies: ['Algolia'] },
    { name: 'Google Programmable Search', cat: 'Search', web: 'https://programmablesearchengine.google.com', url: /cse\.google\.com\/cse\.js/ },

    /* ---------- A/B testing ---------- */
    { name: 'Optimizely', cat: 'A/B testing', web: 'https://www.optimizely.com', js: ['optimizely'], url: /cdn\.optimizely\.com/ },
    { name: 'VWO', cat: 'A/B testing', web: 'https://vwo.com', js: ['_vwo_code'], url: /dev\.visualwebsiteoptimizer\.com/ },
    { name: 'AB Tasty', cat: 'A/B testing', web: 'https://www.abtasty.com', url: /try\.abtasty\.com/ },

    /* ---------- Monitoring ---------- */
    { name: 'Sentry', cat: 'Monitoring', web: 'https://sentry.io', js: ['__SENTRY__'], jsVersion: '__SENTRY__.version',
      url: /browser\.sentry-cdn\.com|js\.sentry-cdn\.com|\.ingest\.(?:[a-z]{2}\.)?sentry\.io/ },
    { name: 'Datadog RUM', cat: 'Monitoring', web: 'https://www.datadoghq.com/product/real-user-monitoring/', js: ['DD_RUM.version'], url: /datadoghq-browser-agent\.com/ },
    { name: 'New Relic', cat: 'Monitoring', web: 'https://newrelic.com', js: ['NREUM'], url: /js-agent\.newrelic\.com|bam\.nr-data\.net/ },
    { name: 'LogRocket', cat: 'Monitoring', web: 'https://logrocket.com', js: ['LogRocket'], url: /cdn\.(?:lr-ingest|logrocket)\.(?:io|com)/ },
    { name: 'Bugsnag', cat: 'Monitoring', web: 'https://www.bugsnag.com', js: ['Bugsnag'] },
    { name: 'Rollbar', cat: 'Monitoring', web: 'https://rollbar.com', js: ['Rollbar'] },

    /* ---------- Reviews / comments / widgets ---------- */
    { name: 'Trustpilot', cat: 'Reviews', web: 'https://www.trustpilot.com', url: /widget\.trustpilot\.com/, dom: '.trustpilot-widget' },
    { name: 'Judge.me', cat: 'Reviews', web: 'https://judge.me', url: /judge\.me/ },
    { name: 'Yotpo', cat: 'Reviews', web: 'https://www.yotpo.com', url: /staticw2\.yotpo\.com|cdn-widgetsrepository\.yotpo\.com/ },
    { name: 'Okendo', cat: 'Reviews', web: 'https://www.okendo.io', url: /okendo\.io/ },
    { name: 'Disqus', cat: 'Comments', web: 'https://disqus.com', js: ['DISQUS'], url: /\.disqus\.com\/embed\.js/, dom: '#disqus_thread' },
    { name: 'Giscus', cat: 'Comments', web: 'https://giscus.app', url: /giscus\.app/ },
    { name: 'Elfsight', cat: 'Widgets', web: 'https://elfsight.com', url: /apps\.elfsight\.com|static\.elfsight\.com/ },
    { name: 'AddToAny', cat: 'Widgets', web: 'https://www.addtoany.com', url: /static\.addtoany\.com/ },
    { name: 'ShareThis', cat: 'Widgets', web: 'https://sharethis.com', url: /platform-api\.sharethis\.com/ },

    /* ---------- Cookie consent ---------- */
    { name: 'OneTrust', cat: 'Cookie consent', web: 'https://www.onetrust.com', js: ['OneTrust', 'OptanonWrapper'], url: /cdn\.cookielaw\.org|optanon\.blob\.core\.windows\.net/ },
    { name: 'Cookiebot', cat: 'Cookie consent', web: 'https://www.cookiebot.com', js: ['Cookiebot'], url: /consent\.cookiebot\.com/ },
    { name: 'CookieYes', cat: 'Cookie consent', web: 'https://www.cookieyes.com', url: /cdn-cookieyes\.com/ },
    { name: 'Osano', cat: 'Cookie consent', web: 'https://www.osano.com', url: /cmp\.osano\.com/, js: ['Osano'] },
    { name: 'Termly', cat: 'Cookie consent', web: 'https://termly.io', url: /app\.termly\.io/ },
    { name: 'Usercentrics', cat: 'Cookie consent', web: 'https://usercentrics.com', js: ['UC_UI'], url: /usercentrics\.eu/ },
    { name: 'Complianz', cat: 'Cookie consent', web: 'https://complianz.io', url: /\/wp-content\/plugins\/complianz-gdpr/, implies: ['WordPress'] },
    { name: 'iubenda', cat: 'Cookie consent', web: 'https://www.iubenda.com', js: ['_iub'], url: /cdn\.iubenda\.com/ },
    { name: 'Didomi', cat: 'Cookie consent', web: 'https://www.didomi.io', js: ['Didomi'], url: /sdk\.privacy-center\.org/ },

    /* ---------- Accessibility ---------- */
    { name: 'UserWay', cat: 'Accessibility', web: 'https://userway.org', url: /cdn\.userway\.org/ },
    { name: 'accessiBe', cat: 'Accessibility', web: 'https://accessibe.com', url: /acsbapp\.com|acsbap\.com/, js: ['acsbJS'] },
    { name: 'AudioEye', cat: 'Accessibility', web: 'https://www.audioeye.com', url: /ws\.audioeye\.com/ },
    { name: 'EqualWeb', cat: 'Accessibility', web: 'https://www.equalweb.com', url: /cdn\.equalweb\.com/ },

    /* ---------- Security ---------- */
    { name: 'Cloudflare Turnstile', cat: 'Security', web: 'https://www.cloudflare.com/products/turnstile/', url: /challenges\.cloudflare\.com\/turnstile/,
      js: ['turnstile.render'], dom: '.cf-turnstile' },
    { name: 'reCAPTCHA', cat: 'Security', web: 'https://www.google.com/recaptcha/about/', url: /(?:www\.google|www\.gstatic)\.com\/recaptcha|recaptcha\.net/,
      js: ['grecaptcha'], dom: '.g-recaptcha' },
    { name: 'hCaptcha', cat: 'Security', web: 'https://www.hcaptcha.com', url: /hcaptcha\.com\/1\/api\.js|js\.hcaptcha\.com/, dom: '.h-captcha' },
    { name: 'HSTS', cat: 'Security', web: 'https://developer.mozilla.org/docs/Web/HTTP/Headers/Strict-Transport-Security', headers: { 'strict-transport-security': /./ } },
    { name: 'Sucuri', cat: 'Security', web: 'https://sucuri.net', headers: { 'x-sucuri-id': /./, server: /Sucuri/i } },
    { name: 'Wordfence', cat: 'Security', web: 'https://www.wordfence.com', url: /\/wp-content\/plugins\/wordfence\//, implies: ['WordPress'] },

    /* ---------- SEO ---------- */
    { name: 'Yoast SEO', cat: 'SEO', web: 'https://yoast.com', dom: 'script.yoast-schema-graph', implies: ['WordPress'] },
    { name: 'Rank Math', cat: 'SEO', web: 'https://rankmath.com', dom: 'script.rank-math-schema, script.rank-math-schema-pro', implies: ['WordPress'] },
    { name: 'All in One SEO', cat: 'SEO', web: 'https://aioseo.com', dom: 'script.aioseo-schema', implies: ['WordPress'] },
    { name: 'Google Search Console', cat: 'SEO', web: 'https://search.google.com/search-console', meta: { 'google-site-verification': /./ } },
    { name: 'Bing Webmaster Tools', cat: 'SEO', web: 'https://www.bing.com/webmasters', meta: { 'msvalidate.01': /./ } },
    { name: 'Yandex Webmaster', cat: 'SEO', web: 'https://webmaster.yandex.com', meta: { 'yandex-verification': /./ } },

    /* ---------- Development ---------- */
    { name: 'Webpack', cat: 'Development', web: 'https://webpack.js.org', jsPrefix: ['webpackChunk', 'webpackJsonp'] },
    { name: 'Turbopack', cat: 'Development', web: 'https://nextjs.org/docs/app/api-reference/turbopack', js: ['TURBOPACK'], url: /\/_next\/static\/chunks\/turbopack-/ },
    { name: 'Vite', cat: 'Development', web: 'https://vite.dev', url: /\/@vite\/client/ },
    { name: 'Parcel', cat: 'Development', web: 'https://parceljs.org', jsPrefix: ['parcelRequire'] },

    /* ---------- Performance ---------- */
    { name: 'Priority Hints', cat: 'Performance', web: 'https://web.dev/articles/fetch-priority', dom: '[fetchpriority]' },
    { name: 'Speculation Rules', cat: 'Performance', web: 'https://developer.chrome.com/docs/web-platform/prerender-pages', dom: 'script[type="speculationrules"]' },
    { name: 'Cloudflare Rocket Loader', cat: 'Performance', web: 'https://developers.cloudflare.com/speed/optimization/content/rocket-loader/', url: /\/cdn-cgi\/scripts\/[^/]+\/cloudflare-static\/rocket-loader/ },
    { name: 'Partytown', cat: 'Performance', web: 'https://partytown.qwik.dev', dom: 'script[type="text/partytown"]' },
    { name: 'instant.page', cat: 'Performance', web: 'https://instant.page', url: /instant\.page/ },
    { name: 'Quicklink', cat: 'Performance', web: 'https://getquick.link', js: ['quicklink'] },
    { name: 'WP Rocket', cat: 'Performance', web: 'https://wp-rocket.me', dom: 'script[data-rocket-src], link[data-rocket-async]', implies: ['WordPress'] },
    { name: 'LiteSpeed Cache', cat: 'Caching', web: 'https://www.litespeedtech.com/products/cache-plugins', headers: { 'x-litespeed-cache': /./ } },
    { name: 'Varnish', cat: 'Caching', web: 'https://varnish-cache.org', headers: { 'x-varnish': /./, via: /varnish/i } },

    /* ---------- CDN ---------- */
    { name: 'Cloudflare', cat: 'CDN', web: 'https://www.cloudflare.com', headers: { 'cf-ray': /./, server: /^cloudflare$/i } },
    { name: 'Fastly', cat: 'CDN', web: 'https://www.fastly.com', headers: { 'x-fastly-request-id': /./, 'fastly-restarts': /./, 'x-served-by': /cache-[a-z0-9]+-[A-Z]{3}/ } },
    { name: 'Akamai', cat: 'CDN', web: 'https://www.akamai.com', headers: { 'x-akamai-transformed': /./, server: /AkamaiGHost|AkamaiNetStorage/i } },
    { name: 'Amazon CloudFront', cat: 'CDN', web: 'https://aws.amazon.com/cloudfront/', headers: { 'x-amz-cf-id': /./, via: /cloudfront/i } },
    { name: 'Bunny CDN', cat: 'CDN', web: 'https://bunny.net', headers: { server: /^BunnyCDN/i, 'cdn-pullzone': /./ } },
    { name: 'Azure Front Door', cat: 'CDN', web: 'https://azure.microsoft.com/products/frontdoor/', headers: { 'x-azure-ref': /./ } },
    { name: 'KeyCDN', cat: 'CDN', web: 'https://www.keycdn.com', headers: { server: /keycdn/i } },
    { name: 'jsDelivr', cat: 'CDN', web: 'https://www.jsdelivr.com', url: /cdn\.jsdelivr\.net/ },
    { name: 'unpkg', cat: 'CDN', web: 'https://unpkg.com', url: /\/\/unpkg\.com\// },
    { name: 'cdnjs', cat: 'CDN', web: 'https://cdnjs.com', url: /cdnjs\.cloudflare\.com/ },
    { name: 'Google Hosted Libraries', cat: 'CDN', web: 'https://developers.google.com/speed/libraries', url: /ajax\.googleapis\.com\/ajax\/libs/ },

    /* ---------- PaaS / hosting ---------- */
    { name: 'Vercel', cat: 'PaaS', web: 'https://vercel.com', headers: { server: /^Vercel$/i, 'x-vercel-id': /./, 'x-vercel-cache': /./ } },
    { name: 'Netlify', cat: 'PaaS', web: 'https://www.netlify.com', headers: { server: /Netlify/i, 'x-nf-request-id': /./ } },
    { name: 'GitHub Pages', cat: 'PaaS', web: 'https://pages.github.com', headers: { server: /^GitHub\.com$/i, 'x-github-request-id': /./ } },
    { name: 'Heroku', cat: 'PaaS', web: 'https://www.heroku.com', headers: { via: /vegur|heroku/i } },
    { name: 'Render', cat: 'PaaS', web: 'https://render.com', headers: { 'x-render-origin-server': /./, 'rndr-id': /./ } },
    { name: 'Fly.io', cat: 'PaaS', web: 'https://fly.io', headers: { 'fly-request-id': /./, server: /^Fly\//i } },
    { name: 'WP Engine', cat: 'PaaS', web: 'https://wpengine.com', headers: { 'x-powered-by': /WP Engine/i, 'wpe-backend': /./ }, implies: ['WordPress'] },
    { name: 'Kinsta', cat: 'PaaS', web: 'https://kinsta.com', headers: { 'x-kinsta-cache': /./ } },
    { name: 'Pantheon', cat: 'PaaS', web: 'https://pantheon.io', headers: { 'x-pantheon-styx-hostname': /./ } },
    { name: 'Google Cloud', cat: 'PaaS', web: 'https://cloud.google.com', headers: { server: /Google Frontend/i } },
    { name: 'Amazon Web Services', cat: 'PaaS', web: 'https://aws.amazon.com', headers: { server: /AmazonS3|awselb/i, 'x-amz-request-id': /./ } },

    /* ---------- Web servers ---------- */
    { name: 'Nginx', cat: 'Web servers', web: 'https://nginx.org', headers: { server: /^nginx(?:\/([\d.]+))?/i } },
    { name: 'Apache HTTP Server', cat: 'Web servers', web: 'https://httpd.apache.org', headers: { server: /^Apache(?:\/([\d.]+))?(?:\s|$)/i } },
    { name: 'LiteSpeed', cat: 'Web servers', web: 'https://www.litespeedtech.com', headers: { server: /LiteSpeed/i } },
    { name: 'Microsoft IIS', cat: 'Web servers', web: 'https://www.iis.net', headers: { server: /Microsoft-IIS(?:\/([\d.]+))?/i } },
    { name: 'Caddy', cat: 'Web servers', web: 'https://caddyserver.com', headers: { server: /^Caddy/i } },
    { name: 'OpenResty', cat: 'Web servers', web: 'https://openresty.org', headers: { server: /^openresty(?:\/([\d.]+))?/i } },
    { name: 'Envoy', cat: 'Web servers', web: 'https://www.envoyproxy.io', headers: { server: /^envoy/i } },
    { name: 'Gunicorn', cat: 'Web servers', web: 'https://gunicorn.org', headers: { server: /gunicorn(?:\/([\d.]+))?/i }, implies: ['Python'] },
    { name: 'Kestrel', cat: 'Web servers', web: 'https://learn.microsoft.com/aspnet/core/fundamentals/servers/kestrel', headers: { server: /Kestrel/i } },
    { name: 'Apache Tomcat', cat: 'Web servers', web: 'https://tomcat.apache.org', headers: { server: /Apache-Coyote|Tomcat/i }, implies: ['Java'] },

    /* ---------- Programming languages ---------- */
    { name: 'PHP', cat: 'Programming languages', web: 'https://www.php.net', headers: { 'x-powered-by': /PHP(?:\/([\d.]+))?/i }, cookies: /^PHPSESSID$/ },
    { name: 'Node.js', cat: 'Programming languages', web: 'https://nodejs.org' },
    { name: 'Python', cat: 'Programming languages', web: 'https://www.python.org' },
    { name: 'Ruby', cat: 'Programming languages', web: 'https://www.ruby-lang.org' },
    { name: 'Java', cat: 'Programming languages', web: 'https://www.java.com', cookies: /^JSESSIONID$/, headers: { 'x-powered-by': /JSP|Servlet/i } },

    /* ---------- Miscellaneous ---------- */
    { name: 'Open Graph', cat: 'Miscellaneous', web: 'https://ogp.me', dom: 'meta[property^="og:"]' },
    { name: 'Twitter Cards', cat: 'Miscellaneous', web: 'https://developer.x.com/en/docs/x-for-websites/cards/overview/abouts-cards', dom: 'meta[name^="twitter:"]' },
    { name: 'PWA', cat: 'Miscellaneous', web: 'https://web.dev/explore/progressive-web-apps', dom: 'link[rel="manifest"]', js: ['navigator.serviceWorker.controller'] },
    { name: 'HTTP/3', cat: 'Miscellaneous', web: 'https://developer.mozilla.org/docs/Glossary/HTTP_3', headers: { 'alt-svc': /\bh3\b|h3=/ } },
    { name: 'RSS', cat: 'Miscellaneous', web: 'https://www.rssboard.org/rss-specification', dom: 'link[type="application/rss+xml"], link[type="application/atom+xml"]' },
    { name: 'AMP', cat: 'Miscellaneous', web: 'https://amp.dev', dom: 'html[amp], html[⚡]' }
  ];

  const toArr = (v) => v == null ? [] : Array.isArray(v) ? v : [v];
  const cleanVer = (v) => {
    const s = String(v == null ? '' : v).trim();
    return /^v?\d[\w.+-]{0,24}$/.test(s) ? s.replace(/^v/, '') : '';
  };

  // Everything the page probe has to read, gathered from the rules.
  function buildSpec() {
    const globals = new Set(), prefixes = new Set(), domKeys = new Set(), dom = new Set(), attrs = [], cssVars = new Set();
    for (const r of R) {
      toArr(r.js).forEach((p) => globals.add(p));
      if (r.jsVersion) globals.add(r.jsVersion);
      toArr(r.jsPrefix).forEach((p) => prefixes.add(p));
      toArr(r.domKey).forEach((p) => domKeys.add(p));
      toArr(r.dom).forEach((s) => dom.add(s));
      if (r.attr) attrs.push(r.attr);
      toArr(r.cssVar).forEach((v) => cssVars.add(v));
    }
    return { globals: [...globals], prefixes: [...prefixes], domKeys: [...domKeys], dom: [...dom], attrs, cssVars: [...cssVars] };
  }

  /* Runs in the page's MAIN world via chrome.scripting.executeScript, so it must be self-contained.
     It only reads values and returns plain data. */
  function probe(spec) {
    const out = { globals: {}, prefixes: {}, domKeys: {}, dom: {}, attrs: {}, cssVars: {}, urls: [], metas: {}, cookies: [], inline: '' };
    const read = (path) => {
      let o = window;
      for (const p of path.split('.')) {
        if (o == null) return undefined;
        try { o = o[p]; } catch (e) { return undefined; }
      }
      return o;
    };
    for (const p of spec.globals) {
      const v = read(p);
      if (v == null || v === false || v === '') continue;
      // window.<id> returns elements with that id: that is not a library.
      if (typeof Node !== 'undefined' && (v instanceof Node || v instanceof HTMLCollection)) continue;
      out.globals[p] = (typeof v === 'string' || typeof v === 'number') ? String(v).slice(0, 40) : true;
    }
    try {
      const names = Object.getOwnPropertyNames(window);
      for (const pre of spec.prefixes) if (names.some((k) => k.startsWith(pre))) out.prefixes[pre] = true;
    } catch (e) { /* ignore */ }
    const els = document.querySelectorAll('body, body *');
    const max = Math.min(els.length, 400);
    for (let i = 0; i < max; i++) {
      let keys;
      try { keys = Object.keys(els[i]); } catch (e) { continue; }
      for (const k of keys) for (const pre of spec.domKeys) if (k.startsWith(pre)) out.domKeys[pre] = true;
    }
    for (const sel of spec.dom) { try { if (document.querySelector(sel)) out.dom[sel] = true; } catch (e) { /* invalid selector */ } }
    for (const [sel, attr] of spec.attrs) {
      try { const el = document.querySelector(sel); if (el) out.attrs[sel + '|' + attr] = el.getAttribute(attr) || true; } catch (e) { /* ignore */ }
    }
    const csH = getComputedStyle(document.documentElement);
    const csB = document.body ? getComputedStyle(document.body) : null;
    for (const v of spec.cssVars) if ((csH.getPropertyValue(v) || (csB && csB.getPropertyValue(v)) || '').trim()) out.cssVars[v] = true;

    const urls = new Set();
    const addU = (u) => { if (u && urls.size < 2500) urls.add(String(u).slice(0, 600)); };
    document.querySelectorAll('script[src]').forEach((s) => addU(s.src));
    document.querySelectorAll('link[href]').forEach((l) => addU(l.href));
    document.querySelectorAll('iframe[src]').forEach((f) => addU(f.src));
    try { performance.getEntriesByType('resource').forEach((e) => addU(e.name)); } catch (e) { /* ignore */ }
    out.urls = [...urls];

    document.querySelectorAll('meta[name], meta[property], meta[http-equiv]').forEach((m) => {
      const k = (m.getAttribute('name') || m.getAttribute('property') || m.getAttribute('http-equiv') || '').toLowerCase();
      if (k) (out.metas[k] = out.metas[k] || []).push(m.getAttribute('content') || '');
    });
    try { out.cookies = document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter(Boolean); } catch (e) { /* ignore */ }
    let inline = '';
    for (const s of document.querySelectorAll('script:not([src])')) {
      const t = (s.type || '').toLowerCase();
      if (t && !/javascript|module/.test(t)) continue;
      inline += (s.textContent || '').slice(0, 50000) + '\n';
      if (inline.length > 300000) break;
    }
    out.inline = inline;
    return out;
  }

  // Match the probe's signals plus the page's response headers against the rules.
  function match(sig, headers) {
    headers = headers || {};
    const found = new Map();
    for (const r of R) {
      let hit = false, version = '';
      const via = [];
      const take = (v, label) => {
        hit = true;
        if (!version) version = cleanVer(v);
        if (!via.includes(label)) via.push(label);
      };
      for (const re of toArr(r.url)) {
        for (const u of sig.urls) { const m = re.exec(u); if (m) { take(m[1], 'resource URL'); break; } }
      }
      for (const p of toArr(r.js)) if (p in sig.globals) take(sig.globals[p], 'JavaScript global');
      for (const p of toArr(r.jsPrefix)) if (sig.prefixes[p]) take('', 'JavaScript global');
      for (const p of toArr(r.domKey)) if (sig.domKeys[p]) take('', 'DOM properties');
      for (const s of toArr(r.dom)) if (sig.dom[s]) take('', 'page markup');
      if (r.attr) { const v = sig.attrs[r.attr[0] + '|' + r.attr[1]]; if (v) take(v, 'page markup'); }
      for (const v of toArr(r.cssVar)) if (sig.cssVars[v]) { take('', 'CSS variables'); break; }
      if (r.meta) {
        for (const [k, re] of Object.entries(r.meta)) {
          for (const c of sig.metas[k] || []) { const m = re.exec(c); if (m) { take(m[1], `<meta ${k}>`); break; } }
        }
      }
      if (r.headers) {
        for (const [k, re] of Object.entries(r.headers)) {
          const v = headers[k];
          if (v == null) continue;
          const m = re.exec(v);
          if (m) take(m[1], `${k} header`);
        }
      }
      if (r.cookies && sig.cookies.some((c) => r.cookies.test(c))) take('', 'cookie');
      if (r.inline && r.inline.test(sig.inline)) take('', 'inline script');
      if (!hit) continue;
      if (!version && r.jsVersion && typeof sig.globals[r.jsVersion] === 'string') version = cleanVer(sig.globals[r.jsVersion]);
      found.set(r.name, { rule: r, version, via, implied: false });
    }
    // Add implied technologies (e.g. Next.js implies React).
    let changed = true;
    while (changed) {
      changed = false;
      for (const [name, f] of [...found]) {
        for (const imp of toArr(f.rule.implies)) {
          if (found.has(imp)) continue;
          const rule = R.find((x) => x.name === imp);
          if (!rule) continue;
          found.set(imp, { rule, version: '', via: [`implied by ${name}`], implied: true });
          changed = true;
        }
      }
    }
    const catIndex = new Map(CATS.map(([c], i) => [c, i]));
    const catColor = new Map(CATS);
    return [...found.values()]
      .map((f) => ({ name: f.rule.name, cat: f.rule.cat, color: catColor.get(f.rule.cat) || '#64748b', web: f.rule.web || '', version: f.version, via: f.via, implied: f.implied }))
      .sort((a, b) => (catIndex.get(a.cat) ?? 99) - (catIndex.get(b.cat) ?? 99) || a.name.localeCompare(b.name));
  }

  g.SEOSYNC_TECH = { CATS, RULES: R, spec: buildSpec(), probe, match };
})(typeof globalThis !== 'undefined' ? globalThis : self);
