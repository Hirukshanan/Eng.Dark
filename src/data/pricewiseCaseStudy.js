export const pricewiseRepository = 'https://github.com/Hirukshanan/PriceWise';
export const pricewiseRevision = 'c8d18817fbfc1afa6ed8d7c9d511f9b9d9201a6c';
export const pricewiseOverview = 'PriceWise is a responsive Vue and TypeScript frontend for browsing a sample product catalog, comparing simulated retailer offers, and saving favourites and price targets locally.';

const asset = `${import.meta.env.BASE_URL}projects/pricewise/`;
const source = `${pricewiseRepository}/tree/${pricewiseRevision}/src`;
const detailSource = `${pricewiseRepository}/blob/${pricewiseRevision}/src/views/ProductDetailView.vue`;

function screenshot(group, file, title, description, alt, width = 1920, height = 1080) {
  return {
    group,
    title,
    description,
    image: { src: `${asset}${file}.webp`, alt, width, height }
  };
}

function contribution(title, description, references) {
  return {
    title,
    description,
    links: references.map(([label, ref]) => ({ label, url: `${pricewiseRepository}/${ref}` }))
  };
}

const discovery = 'Catalog & Discovery';
const comparison = 'Product Comparison';
const workspace = 'Personal Workspace';
const settings = 'Authentication & Settings';
const responsive = 'Responsive Experience';

const catalog = screenshot(discovery, 'catalog-desktop', 'Desktop catalog', 'The homepage shows the sample catalog with search and category controls.', 'PriceWise desktop navigation, category buttons, and a six-column sample product grid.');
export const pricewiseCover = catalog.image;

export default {
  featuresBeforeGallery: true,
  galleryLayout: 'framed',
  features: [
    { title: 'Catalog and discovery', description: 'Browse a responsive grid, search product titles without regard to case, and filter by category.' },
    { title: 'Product details and comparison', description: 'Inspect a product and compare five simulated retailer offers. Recommendations use rating and shipping.' },
    { title: 'Saved products and price targets', description: 'Save favourites, revisit recent comparisons, and edit local price targets. Price Watch checks those targets against sample data when the view loads.' },
    { title: 'Demo account and settings', description: 'Register or sign in locally to access saved items and profile controls. Theme and notification preferences stay in the browser. The prototype does not deliver notifications.' }
  ],
  heroCaption: 'PriceWise desktop catalog with sample products from DummyJSON.',
  screenshotCaption: 'Captured from the running PriceWise prototype on desktop and mobile.',
  gallery: [
    screenshot(comparison, 'product-comparison-full', 'Product details and retailer comparison', 'Simulated retailer offers based on DummyJSON sample product data. The full page includes all five offers and the rating and shipping recommendations.', 'Complete PriceWise desktop product page with navigation, product information, five example offers and two recommendation cards.', 1920, 1403),
    catalog,
    screenshot(discovery, 'title-search', 'Product title search', 'A search for “chair” filters the loaded catalog by title.', 'PriceWise search field populated with chair and matching product cards below.'),
    screenshot(discovery, 'category-filter', 'Category filtering', 'Selecting Fragrances narrows the grid to products in that category.', 'PriceWise catalog with the Fragrances filter selected and matching products visible.'),
    screenshot(discovery, 'dark-catalog', 'Dark theme', 'The theme toggle changes the catalog and navigation and stores the preference locally.', 'PriceWise catalog in dark mode with product cards and category links.'),
    screenshot(workspace, 'favourites', 'Saved favourites', 'Three products saved in the demo browser are available from the favourites page.', 'PriceWise favourites page with three saved product cards and a navigation count badge.'),
    screenshot(workspace, 'price-watch', 'Price Watch and saved targets', 'The browser compares stored price targets with sample prices on load and displays their current status.', 'Price Watch with three configured price targets and sample product status cards.'),
    screenshot(workspace, 'edit-target', 'Edit a price target', 'The edit dialog changes a saved local target price.', 'Price Watch edit dialog displaying the target price field and save and cancel controls.'),
    screenshot(workspace, 'comparison-history', 'Recent comparison history', 'Recent product views appear in a local history dialog with links back to their details.', 'Comparison History dialog populated with three recently viewed sample products.'),
    screenshot(settings, 'login', 'Demo login', 'The sign-in form checks a browser-only demo account.', 'Blank PriceWise login form with email and password inputs.'),
    screenshot(settings, 'register', 'Demo registration', 'The registration form creates a local demo account and opens the catalog.', 'Blank PriceWise registration form with name, email, password and consent controls.'),
    screenshot(settings, 'account-sidebar', 'Account page and sidebar', 'The account route provides a placeholder workspace. The sidebar opens implemented profile and preference dialogs.', 'PriceWise account placeholder with the account navigation drawer open.'),
    screenshot(settings, 'profile-settings', 'Profile settings', 'The profile editor shows synthetic demo details and saves profile changes in the browser.', 'PriceWise Update Profile dialog showing synthetic account fields and a local save action.'),
    screenshot(settings, 'notification-channels', 'Notification preferences', 'The dialog stores channel and alert-type preferences locally. The prototype does not send notifications.', 'PriceWise Notification Settings dialog with channel, alert type and preference switches.'),
    screenshot(settings, 'notification-options', 'Quiet-hours controls', 'Enabling the local quiet-hours preference reveals start and end time inputs.', 'Notification Settings dialog with Quiet Hours enabled and the time controls visible.'),
    screenshot(responsive, 'mobile-catalog', 'Mobile catalog', 'The catalog adapts to a two-column grid on a phone.', 'PriceWise mobile catalog with two product columns and a scrollable category row.', 390, 844),
    screenshot(responsive, 'mobile-navigation', 'Mobile navigation', 'The expanded menu exposes search, favourites and account controls.', 'PriceWise mobile header with the navigation menu and product search open.', 390, 844),
    screenshot(responsive, 'mobile-detail-full', 'Full mobile product page', 'The complete portrait capture includes the saved target indicator, the comparison table and recommendation cards.', 'Entire PriceWise mobile product page with product details, simulated offer rows and recommendations.', 390, 1578),
    screenshot(responsive, 'mobile-comparison-columns', 'Mobile comparison columns', 'Scrolling the comparison table sideways reveals the shipping and delivery columns.', 'Mobile simulated comparison table scrolled horizontally to show shipping and delivery estimates.', 390, 844)
  ],
  architecture: {
    title: 'Frontend architecture',
    summary: 'PriceWise is a client-side Vue single-page application with a static Vite build. Views fetch the DummyJSON sample catalog directly.',
    contributionLabel: 'My frontend engineering work',
    initialNode: 'views',
    groups: [],
    nodes: [
      ['user', 'User', 150, 82, 'Browses the catalog, compares offers and saves products or price targets.'],
      ['router', 'Vue Router and guard', 450, 82, 'Matches application routes and gates detail, favourites, Price Watch and account views using the browser demo session.'],
      ['views', 'Vue views and components', 750, 82, 'Render catalog, details and account workflows. Reusable product cards, navigation and dialogs share the same frontend state.', 'I built the catalog, comparison screen and responsive components.'],
      ['state', 'Vue reactive shared state', 750, 250, 'Shares search, session, theme, favourites, history, price targets and preferences across views.', 'I implemented the reactive store and browser persistence.'],
      ['fetch', 'Fetch API', 450, 250, 'Requests the catalog, category list and individual products from DummyJSON.'],
      ['catalog', 'DummyJSON sample catalog', 450, 418, 'External API serving sample product data, including titles, base prices and images.'],
      ['storage', 'Browser localStorage', 750, 418, 'Restores saved state on load and retains changes in the current browser.']
    ].map(([id, title, x, y, description, contribution]) => ({ id, title, label: title, x, y, description, contribution })),
    connections: [
      ['user', 'router', 'Navigate to a route.', 'M273 82 H327'],
      ['router', 'views', 'Render the view after the route guard runs.', 'M573 82 H627'],
      ['views', 'state', 'Share reactive UI state and saved items.', 'M750 114 V218'],
      ['views', 'fetch', 'Request product, category or detail data.', 'M750 114 V165 H450 V218'],
      ['fetch', 'catalog', 'Load public sample data.', 'M450 282 V386'],
      ['state', 'storage', 'Persist changes in the browser.', 'M730 282 V386'],
      ['storage', 'state', 'Restore preferences and saved items.', 'M770 386 V282']
    ],
    note: 'Vue manages shared state in memory and restores persisted values from browser storage.',
    source
  },
  engineeringFlows: [{
    title: 'How the comparison works',
    intro: 'Listings and details come from DummyJSON. The detail view generates five retailer rows in the browser and randomizes each offer around the sample product price on load.',
    flows: [],
    note: 'Ratings, shipping charges and delivery estimates are fixed demo values. Recommendations rank by rating and shipping. Reloading the product page can change the displayed offers.',
    links: [{ label: 'Comparison implementation', url: detailSource }]
  }],
  contributions: [
    contribution('API integration and reactive catalog', 'Integrated DummyJSON with typed product cards, reactive title search and category filtering.', [['Catalog integration', 'commit/31a28db'], ['Filtering improvements', 'commit/6a81fcd']]),
    contribution('Product comparison and shared state', 'Built the product comparison screen and shared state for navigation and account flows.', [['Product comparison', 'commit/f4b152e'], ['Shared state', 'commit/f940fec'], ['Merged PR #1', 'pull/1']]),
    contribution('Responsive frontend', 'Adapted the catalog cards and navigation for phone-sized screens.', [['Mobile layout', 'commit/8cab683']]),
    contribution('Favourites, history and local price targets', 'Added saved products, recent comparison history and locally persisted target prices.', [['Favourites', 'commit/8200b0f'], ['Comparison history', 'commit/0f4342c'], ['Price targets', 'commit/3033695']])
  ],
  stack: {
    'UI and routing': ['Vue 3.5 Composition API', 'TypeScript 5.9', 'Vue Router 4'],
    'Build and styling': ['Vite 7', 'Tailwind CSS 4'],
    'Data and persistence': ['Fetch API', 'DummyJSON Products API', 'Browser localStorage']
  },
  collapseEvidence: true,
  combineEvidence: true,
  verification: {
    title: 'Testing and prototype limitations',
    summary: 'The PriceWise production build, TypeScript type-check and git diff --check passed. The repository defines no lint or automated test script.',
    checks: [
      'Playwright verified catalog loading, category and title filtering, guest redirects, favourites, five comparison rows, local price-target persistence, and desktop and mobile layouts.'
    ],
    links: [{ label: 'Audited PriceWise revision', url: `${pricewiseRepository}/tree/${pricewiseRevision}` }]
  },
  limitations: [
    'Retailer offers are simulated. Price Watch evaluates targets on load. Background price tracking and notification delivery are outside the implemented workflow.',
    'Demo authentication stores credentials in browser storage and is unsuitable for production. The app has no project-owned backend or database.',
    'Some store buttons and footer links are placeholders. A public deployment remains unverified.',
    'A catalog network failure can appear as an empty search. Product detail fetch-error handling is incomplete.'
  ]
};
