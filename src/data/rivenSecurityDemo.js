const catalog = (id, name, brand) => ({ id, name, brand, asin: null, ownPrice: null, ownCurrency: null });

const retailers = [
  {
    id: "retailer-a",
    name: "Retailer A",
    products: [
      catalog("demo-a-01", "Orbit Desk Lamp", "Demo Home"),
      catalog("demo-a-02", "Cedar Notebook", "Demo Stationery")
    ]
  },
  {
    id: "retailer-b",
    name: "Retailer B",
    products: [
      catalog("demo-b-01", "Harbor Travel Mug", "Demo Outdoor"),
      catalog("demo-b-02", "Mesa Phone Stand", "Demo Desk")
    ]
  }
];

function simulate({ session, operation, requestedRetailer, productId, interval }) {
  const retailer = retailers.find(item => item.id === session);
  const hint = retailers.find(item => item.id === requestedRetailer);
  const stages = [];
  const request = operation === "read"
    ? `GET /api/v1/products${hint ? `?retailerId=${hint.id}` : ""}`
    : `PATCH /api/v1/products/${productId}/schedule`;
  const body = operation === "schedule" ? { checkEveryHours: interval === "pause" ? null : Number(interval) } : null;

  function respond(status, explanation, response) {
    return { request, body, status, explanation, response, stages };
  }

  if (!retailer) {
    stages.push({ state: "Stopped", detail: "There is no valid session." });
    return respond(401, "The session check stopped this request before any product read or write.", {
      code: "UNAUTHENTICATED",
      message: "Please sign in."
    });
  }

  stages.push(
    { state: "Passed", detail: "The simulated session is valid." },
    { state: "Resolved", detail: `The verified session identifies ${retailer.name}.` }
  );

  if (operation === "read") {
    stages.push(
      { state: "Scoped", detail: hint ? "The supplied retailerId does not set the read scope." : "The session determines the read scope." },
      { state: "Read", detail: `Read only ${retailer.name}’s catalog.` }
    );
    return respond(
      200,
      hint && hint.id !== retailer.id
        ? `The request supplied ${hint.name}, but the verified session belongs to ${retailer.name}. Only ${retailer.name}’s products were returned.`
        : `The verified session scoped the catalog read to ${retailer.name}.`,
      { products: retailer.products }
    );
  }

  if (![6, 12, 24, null].includes(body.checkEveryHours)) {
    stages.push({ state: "Stopped", detail: "The interval failed validation." });
    return respond(400, "The session was valid, but the interval was rejected before the product update.", {
      code: "INVALID_SCHEDULE",
      message: "checkEveryHours must be 6, 12, 24, or null."
    });
  }

  stages.push({ state: "Scoped", detail: "The interval is valid. The update is scoped to the session retailer." });

  if (!retailer.products.some(product => product.id === productId)) {
    stages.push({ state: "No match", detail: "The product ID and session retailer matched no row." });
    return respond(404, "No product matched both the requested ID and the retailer from the session, so the update changed no rows.", {
      code: "NOT_FOUND",
      message: "Product not found."
    });
  }

  stages.push({ state: "Updated", detail: "The product ID and session retailer matched an owned product." });
  const { checkEveryHours } = body;
  const exampleTime = Date.UTC(2026, 0, 1);
  return respond(
    200,
    checkEveryHours === null
      ? "The simulated update paused scheduling. Both schedule fields were set to null."
      : "The simulated update accepted the new interval. The next check time is illustrative.",
    { checkEveryHours, nextCheckAt: checkEveryHours === null ? null : new Date(exampleTime + checkEveryHours * 3600000).toISOString() }
  );
}

export default {
  retailers,
  simulate,
  evidence: [
    { label: "Authentication and retailer isolation · PR #14", url: "https://github.com/st4rk-7/Riven/pull/14" },
    { label: "Session and isolation browser tests · PR #45", url: "https://github.com/st4rk-7/Riven/pull/45" },
    {
      label: "Pinned integration tests",
      url: "https://github.com/st4rk-7/Riven/blob/bebbf10709932d5f37cf1302597f7412a896a506/server/auth.integration.test.ts"
    }
  ]
};
