const revision = "https://github.com/st4rk-7/Riven/blob/bebbf10709932d5f37cf1302597f7412a896a506";

export default {
  initialEntity: "products",
  source: `${revision}/docs/database.md`,
  migrations: "https://github.com/st4rk-7/Riven/tree/bebbf10709932d5f37cf1302597f7412a896a506/server/data/migrations",
  contribution: {
    description: "I wrote the PostgreSQL migrations for retailer ownership and added composite foreign keys for retailer-scoped product references.",
    url: "https://github.com/st4rk-7/Riven/pull/14"
  },
  scheduling: {
    description: "The migration allows 6-, 12-, and 24-hour intervals. Pausing through the API sets both schedule fields to NULL. Automatic per-product collection workers remain incomplete.",
    url: "https://github.com/st4rk-7/Riven/commit/477b683525bef6ae0ddc4fa83c2ea1dd8070d6f5"
  },
  entities: [
    {
      name: "retailers", x: 450, y: 52,
      description: "Each retailer is a private workspace for users, products, observations, and collection attempts.",
      columns: [
        ["id", "text", "PK"],
        ["name", "text"],
        ["created_at", "timestamptz"]
      ],
      constraints: ["Workspace names are 1–200 characters after trimming."]
    },
    {
      name: "user", x: 150, y: 153,
      description: "Better Auth user profile. Every user belongs to one retailer workspace.",
      columns: [
        ["id", "text", "PK"],
        ["name", "text"],
        ["email", "text", "UNIQUE"],
        ["emailVerified", "boolean"],
        ["image", "text", "NULL"],
        ["createdAt", "timestamptz"],
        ["updatedAt", "timestamptz"],
        ["retailerId", "text", "FK"]
      ]
    },
    {
      name: "products", x: 450, y: 153,
      description: "Products tracked by a retailer, with optional selling prices and check schedules.",
      columns: [
        ["id", "text", "PK"],
        ["retailer_id", "text", "FK"],
        ["name", "text"],
        ["brand", "text"],
        ["asin", "text", "NULL"],
        ["created_at", "timestamptz"],
        ["own_price", "text", "NULL"],
        ["own_currency", "text", "NULL"],
        ["check_every_hours", "smallint", "NULL"],
        ["next_check_at", "timestamptz", "NULL"]
      ],
      constraints: [
        "UNIQUE (id, retailer_id) is the target of both composite foreign keys.",
        "Own prices use decimal text with two fractional digits and a three-letter currency. Unknown prices stay NULL.",
        "The interval defaults to 6 hours and accepts 6, 12, 24, or NULL. next_check_at defaults to six hours after insertion."
      ]
    },
    {
      name: "verification", x: 750, y: 153,
      description: "Better Auth verification records. This table has no direct retailer or user foreign key.",
      columns: [
        ["id", "text", "PK"],
        ["identifier", "text"],
        ["value", "text"],
        ["expiresAt", "timestamptz"],
        ["createdAt", "timestamptz"],
        ["updatedAt", "timestamptz"]
      ]
    },
    {
      name: "session", x: 150, y: 258,
      description: "Better Auth sessions belong to users. The API resolves the retailer through the verified session.",
      columns: [
        ["id", "text", "PK"],
        ["expiresAt", "timestamptz"],
        ["token", "text", "UNIQUE"],
        ["createdAt", "timestamptz"],
        ["updatedAt", "timestamptz"],
        ["ipAddress", "text", "NULL"],
        ["userAgent", "text", "NULL"],
        ["userId", "text", "FK"]
      ]
    },
    {
      name: "observations", x: 450, y: 258,
      description: "Historical offer readings with price, stock, matching state, and collection provenance. A reading always has a retailer and can be unlinked from a product.",
      columns: [
        ["id", "text", "PK"],
        ["retailer_id", "text", "FK"],
        ["product_id", "text", "FK", "NULL"],
        ["asin", "text"],
        ["product_name", "text"],
        ["source", "text"],
        ["seller", "text", "NULL"],
        ["price", "text", "NULL"],
        ["currency", "text", "NULL"],
        ["availability", "text"],
        ["match_status", "text"],
        ["observed_at", "timestamptz"],
        ["collected_via", "text"],
        ["parse_rules", "jsonb", "NULL"]
      ],
      constraints: [
        "A recorded price uses decimal text with two fractional digits and requires a three-letter currency. Unknown prices stay NULL.",
        "Without a product, match_status must be unverified. Other allowed match states are confirmed and mismatch.",
        "Availability is in_stock, out_of_stock, or unknown. Collection is attributed to extension or crawler."
      ]
    },
    {
      name: "attempts", x: 750, y: 258,
      description: "Collection attempts retain retailer ownership even when no product is linked and no observation is saved.",
      columns: [
        ["id", "text", "PK"],
        ["retailer_id", "text", "FK"],
        ["product_id", "text", "FK", "NULL"],
        ["source", "text"],
        ["status", "text"],
        ["reason", "text", "NULL"],
        ["attempted_at", "timestamptz"]
      ],
      constraints: ["Status is ok, blocked, or failed. A reason is optional."]
    },
    {
      name: "account", x: 150, y: 356,
      description: "Better Auth provider and credential metadata belongs to users.",
      columns: [
        ["id", "text", "PK"],
        ["accountId", "text"],
        ["providerId", "text"],
        ["userId", "text", "FK"],
        ["accessToken", "text", "NULL"],
        ["refreshToken", "text", "NULL"],
        ["idToken", "text", "NULL"],
        ["accessTokenExpiresAt", "timestamptz", "NULL"],
        ["refreshTokenExpiresAt", "timestamptz", "NULL"],
        ["scope", "text", "NULL"],
        ["password", "text", "NULL"],
        ["createdAt", "timestamptz"],
        ["updatedAt", "timestamptz"]
      ]
    }
  ],
  relationships: [
    { child: "user", parent: "retailers", fields: ["retailerId"], target: ["id"], onDelete: "CASCADE", path: "M150 127 V100 H382 V81" },
    { child: "session", parent: "user", fields: ["userId"], target: ["id"], onDelete: "CASCADE", path: "M150 232 V182" },
    { child: "account", parent: "user", fields: ["userId"], target: ["id"], onDelete: "CASCADE", path: "M28 356 H15 V163 H25" },
    { child: "products", parent: "retailers", fields: ["retailer_id"], target: ["id"], onDelete: "CASCADE", path: "M450 127 V81" },
    { child: "observations", parent: "retailers", fields: ["retailer_id"], target: ["id"], onDelete: "CASCADE", path: "M328 247 H294 V90 H410 V81" },
    { child: "attempts", parent: "retailers", fields: ["retailer_id"], target: ["id"], onDelete: "CASCADE", path: "M872 258 H890 V52 H575" },
    { child: "observations", parent: "products", fields: ["product_id", "retailer_id"], target: ["id", "retailer_id"], optional: true, path: "M450 232 V182" },
    { child: "attempts", parent: "products", fields: ["product_id", "retailer_id"], target: ["id", "retailer_id"], optional: true, path: "M628 258 H603 V205 H515 V182" }
  ]
};
