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

export const rivenHero = offerComparison.image;

export default {
  subtitle: "Competitor Price & Stock Monitoring Platform",
  screenshotCaption: "Local Riven demo with synthetic retailer and offer data.",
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
        "Supported 6-, 12-, and 24-hour settings and pause, with ownership checks and input validation."
      ],
      evidence: "Product scheduling commit",
      url: "https://github.com/st4rk-7/Riven/commit/477b683525bef6ae0ddc4fa83c2ea1dd8070d6f5"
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
    "The API saves per-product scheduling settings. Automatic per-product background collection workers are still incomplete.",
    "Shared cross-retailer listing readings, eBay collection, automated alerts, billing, and public registration remain pending.",
    "The screenshots show seeded demo observations. Live marketplace collection requires separate verification."
  ]
};
