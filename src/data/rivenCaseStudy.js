import rivenDatabase from "./rivenDatabase";
import rivenSecurityDemo from "./rivenSecurityDemo";

const screenshotPath = `${import.meta.env.BASE_URL}projects/riven/`;

function screenshot(file, title, description, alt, mobile = false) {
  return {
    title,
    description,
    image: {
      src: `${screenshotPath}${file}.webp`,
      alt,
      width: mobile ? 390 : 1440,
      height: mobile ? 844 : 900
    }
  };
}

const offerComparison = screenshot(
  "04-offer-comparison-and-match-states-desktop",
  "Offer comparison and match states",
  "Compare a retailer’s own price with confirmed competitor offers. Unverified and mismatched offers stay visible for review without affecting the comparison.",
  "Desktop offer comparison showing summary prices and four offers marked Confirmed, Unverified, or Mismatch."
);

export default {
  subtitle: "Competitor Price & Stock Monitoring Platform",
  screenshotCaption: "Local Riven demo with synthetic retailer and offer data.",
  database: rivenDatabase,
  securityDemo: rivenSecurityDemo,
  architecture: {
    source: "https://github.com/st4rk-7/Riven/blob/bebbf10709932d5f37cf1302597f7412a896a506/docs/design.md#2-architecture",
    summary: "Architectural representation of one application with a modular Node.js backend. This diagram shows documented connections and has no live telemetry.",
    note: "This diagram shows the original API design. I later added server-side scheduling and an endpoint for the extension to request due listings.",
    initialNode: "api",
    groups: [
      { label: "Client layer", left: 0.5, top: 0.5, width: 65.5, height: 18.7 },
      { label: "External system", left: 67, top: 0.5, width: 32.5, height: 18.7 },
      { label: "Server layer · Node.js", left: 0.5, top: 22.8, width: 99, height: 57.7 },
      { label: "Data layer", left: 0.5, top: 82.4, width: 32.5, height: 15.7 }
    ],
    nodes: [
      {
        id: "web", title: "Web application", label: "React + Vite", x: 150, y: 62,
        description: "The React and Vite client sends HTTPS JSON requests to Fastify for retailer data and actions. Competitor page requests are handled by the collection components."
      },
      {
        id: "extension", title: "Chrome Extension", label: "Chrome Extension", x: 450, y: 62,
        description: "The Manifest V3 extension reads a supported Amazon product page the retailer is viewing, extracts offer details in the browser, and submits an offer or collection attempt to the API."
      },
      {
        id: "marketplace", title: "Competitor marketplace", label: "Competitor marketplace", x: 750, y: 62,
        description: "Supported listing and search pages are external to Riven. The extension can read a supported product page in Chrome, while server collection depends on whether the marketplace accepts server requests."
      },
      {
        id: "auth", title: "Better Auth & sessions", label: "Better Auth", x: 150, y: 166,
        description: "Better Auth manages sign-in and sessions. Protected backend requests derive retailer identity from the verified session.",
        contribution: "I integrated Better Auth and session-based authorization for protected routes."
      },
      {
        id: "api", title: "Fastify API", label: "Fastify API", x: 450, y: 166,
        description: "The Node.js application receives browser and extension requests through Fastify, validates input and dispatches requests to internal route modules."
      },
      {
        id: "discovery", title: "Discovery", label: "Discovery", x: 750, y: 166,
        description: "Discovery searches supported marketplace pages for candidate offers, calls source parsers, and evaluates candidates with the matching rules."
      },
      {
        id: "products", title: "Product & observation APIs", label: "Product & observation APIs", x: 150, y: 263,
        description: "These routes manage tracked products, read offer history, accept submitted observations, and save per-product scheduling settings. Retailer data access is scoped to the verified session.",
        contribution: "I developed product and observation APIs, including scheduling settings, ownership checks, and validation."
      },
      {
        id: "persistence", title: "Observation persistence", label: "Observation persistence", x: 450, y: 263,
        description: "The shared save path checks matching and writes validated observations for the relevant retailer. Collection also records an attempt, including when an observation cannot be saved."
      },
      {
        id: "crawler", title: "Crawler", label: "Crawler", x: 750, y: 263,
        description: "The server crawler rechecks known offers where server requests are accepted. It parses supported responses and sends observations through the shared save path."
      },
      {
        id: "matching", title: "Product matching", label: "Product matching", x: 450, y: 360,
        description: "Matching checks identifiers, conflicting product details, and titles to classify offers as confirmed, unverified, or mismatched."
      },
      {
        id: "parsing", title: "Source parsing", label: "Source parsing", x: 750, y: 360,
        description: "Source-specific parsers turn marketplace page content into structured offer fields. The extension uses the Amazon parser in the browser, and server collection calls the source parsers on fetched pages."
      },
      {
        id: "database", title: "PostgreSQL", label: "PostgreSQL", x: 150, y: 461,
        description: "One database stores accounts, products, observations, and attempts. Retailer data operations use retailer-scoped queries, and composite foreign keys protect cross-retailer relationships.",
        contribution: "I authored PostgreSQL migrations and added database constraints for retailer data isolation."
      }
    ],
    connections: [
      ["web", "api", "HTTPS JSON requests", "M150 88 V108 H390 V137"],
      ["extension", "api", "Offer or collection attempt submission", "M450 88 V137"],
      ["extension", "marketplace", "Reads the product page open in Chrome", "M572 62 H624"],
      ["api", "auth", "Verifies the session and resolves retailer identity", "M328 166 H276"],
      ["api", "products", "Dispatches protected product and observation requests", "M382 192 V216 H150 V234"],
      ["api", "discovery", "Runs product offer discovery on request", "M572 166 H624"],
      ["auth", "database", "Reads and writes authentication records", "M28 166 H14 V461 H25"],
      ["products", "database", "Retailer-scoped reads and writes", "M200 289 V432"],
      ["products", "persistence", "Submits a validated observation for saving", "M272 263 H324"],
      ["discovery", "marketplace", "Searches for candidate offers", "M750 140 V91"],
      ["discovery", "parsing", "Parses candidate page content", "M872 178 H883 V353 H876"],
      ["discovery", "matching", "Evaluates candidate matches", "M628 179 H603 V351 H576"],
      ["crawler", "marketplace", "Rechecks known listings where server access is supported", "M872 248 H894 V73 H876"],
      ["crawler", "parsing", "Parses a fetched listing", "M750 289 V331"],
      ["crawler", "persistence", "Passes an observation through the shared save path", "M628 263 H576"],
      ["persistence", "matching", "Resolves the match before storing an observation", "M450 289 V331"],
      ["persistence", "database", "Persists retailer-scoped observations", "M382 289 V307 H300 V395 H250 V432"]
    ]
  },
  gallery: [
    screenshot(
      "01-landing-desktop",
      "Public landing page",
      "The public entry point introduces competitor offers, price history, match checks, and the Chrome extension.",
      "Riven landing page with the headline Watch every price and a Sign In link."
    ),
    screenshot(
      "03-product-dashboard-desktop",
      "Product dashboard",
      "Retailers can search their catalog and see which products have confirmed offers or matches that need review.",
      "Desktop catalog with a search field and product rows showing offer counts, lowest confirmed prices, and match summaries."
    ),
    offerComparison,
    screenshot(
      "05-offer-price-history-desktop",
      "Offer price history",
      "A seller’s offer page plots recorded price observations and shows the latest price, stock, and match status.",
      "Desktop offer detail with seven price observations on a line chart and summary cards for price, stock, match, and currency."
    ),
    screenshot(
      "06-second-retailer-products-desktop",
      "Second retailer workspace",
      "A separate demo retailer signs in to its own product catalog.",
      "A second demo retailer’s desktop catalog displaying a single microphone product."
    ),
    screenshot(
      "08-review-unverified-offer-desktop",
      "Review an unverified offer",
      "A retailer can confirm a match or mark it as a different product. A missing price and unknown stock remain visible.",
      "Unverified offer showing Price unavailable, Unknown stock, and controls to confirm or reject the match."
    ),
    screenshot(
      "03-product-dashboard-mobile",
      "Product dashboard on mobile",
      "The mobile catalog stacks product cards and keeps offer counts, the lowest confirmed price, and review status together.",
      "Mobile product dashboard with four vertically stacked catalog cards.",
      true
    ),
    screenshot(
      "05-offer-price-history-mobile",
      "Offer price history on mobile",
      "On a narrow screen, the offer summary sits above the seller’s price history chart.",
      "Mobile offer detail showing a two-column price and stock summary above a price history chart.",
      true
    )
  ],
  features: [
    {
      title: "Authentication and private workspaces",
      description: "Retailers sign in through team-provisioned accounts and access their own product and offer data."
    },
    {
      title: "Searchable product catalog",
      description: "Retailers can search their products, manage listings, and enter their own prices for comparison."
    },
    {
      title: "Offer discovery and match review",
      description: "Discover candidate offers and review them as confirmed, unverified, or mismatched. Lowest and average comparisons use confirmed matches only."
    },
    {
      title: "Price history and stock states",
      description: "Review historical observations for each offer. The interface shows unavailable prices and unknown stock explicitly and leaves chart gaps when a price is missing."
    },
    {
      title: "Amazon collection through Chrome",
      description: "The Manifest V3 extension can submit observation data from supported Amazon product pages a retailer visits. Available fields depend on the page and its current state."
    }
  ],
  contributions: [
    {
      title: "Authentication and database engineering",
      points: [
        "Integrated Better Auth and session-based authentication for protected backend APIs.",
        "Wrote PostgreSQL migrations and implemented retailer-specific authorization.",
        "Used composite foreign-key constraints to enforce retailer data isolation in the database.",
        "Developed product and observation APIs."
      ],
      evidence: "Authentication and database PR #14",
      url: "https://github.com/st4rk-7/Riven/pull/14"
    },
    {
      title: "Product scheduling",
      points: [
        "Per-product scheduling settings, database migration and API implementation.",
        "Supported 6-, 12-, and 24-hour settings and pause, with ownership checks and input validation.",
        "I added server-side scheduling for due product checks and an API that lets the browser extension request listings due for collection. End-to-end collection reliability still needs verification."
      ],
      links: [
        { label: "Scheduling settings and migration", url: "https://github.com/st4rk-7/Riven/commit/477b683525bef6ae0ddc4fa83c2ea1dd8070d6f5" },
        { label: "Scheduled checks and due listings API", url: "https://github.com/st4rk-7/Riven/commit/0cebd3a1984fb76213372364546f64608aa9ce08" }
      ]
    },
    {
      title: "Automated testing",
      points: [
        "Wrote browser tests for retailer authentication, session persistence, logout, and retailer data isolation.",
        "Integrated Playwright browser automation with GitHub Actions."
      ],
      evidence: "Browser testing PR #45",
      url: "https://github.com/st4rk-7/Riven/pull/45"
    }
  ],
  stack: {
    Frontend: ["React", "Vite", "TypeScript"],
    Backend: ["Node.js", "Fastify", "Better Auth"],
    Database: ["PostgreSQL"],
    "Browser integration": ["Chrome Extension", "Manifest V3"],
    Testing: ["Vitest", "Playwright"],
    Deployment: ["Docker", "Caddy", "GitHub Actions"]
  },
  limitations: [
    "End-to-end collection reliability still needs verification. The server schedules product checks and exposes due listings to the extension.",
    "Shared cross-retailer listing readings, eBay collection, automated alerts, billing, and public registration remain pending.",
    "The screenshots show seeded demo observations. Live marketplace collection requires separate verification."
  ]
};
