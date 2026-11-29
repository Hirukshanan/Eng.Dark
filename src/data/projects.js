const veyraAssets = "https://raw.githubusercontent.com/Hirukshanan/veil-of-veyra/main";

function veyraScreenshot(file, title, alt) {
  return { src: `${veyraAssets}/docs/screenshots/${file}`, title, alt };
}

const projects = [
  {
    id: "riven",
    title: "Riven",
    category: "Software Engineering",
    status: "In Development",
    role: "Backend Developer",
    collaboration: "4-member team",

    description:
      "A competitor price monitoring platform designed to help small online retailers monitor competitor product prices and availability.",
    overview:
      "Development is ongoing. Current work includes product tracking, retailer-specific data isolation, and per-product scheduling settings.",

    technologies: [
      "Node.js",
      "Fastify",
      "TypeScript",
      "PostgreSQL",
      "Better Auth",
      "Vitest",
      "Playwright"
    ],
    contributions: [
      "Backend API development",
      "PostgreSQL database migrations and relationships",
      "Better Auth integration and session authentication",
      "Retailer-specific data isolation",
      "Product and observation API development",
      "Per-product scheduling settings, database migration and API implementation.",
      "Backend integration and automated testing"
    ],
    featured: true,
    flagship: true,
    repository: "https://github.com/st4rk-7/Riven",
    cover: {
      src: `${import.meta.env.BASE_URL}projects/riven/Riven.png`,
      alt: "White Riven wordmark on a blue background.",
      width: 1833,
      height: 918
    }
  },

  {
    id: "veil-of-veyra",
    title: "Veil of Veyra",
    subtitle: "The Curse Awakens — Chapter I",
    category: "Game Development",
    status: "Playable Chapter I",

    description:
      "A single-player dark fantasy action RPG for Android.",

    technologies: [
      "Godot 4.7.2",
      "GDScript",
      "Android"
    ],

    featured: true,
    repository: "https://github.com/Hirukshanan/veil-of-veyra",
    artwork: {
      src: `${veyraAssets}/assets/ui/brand/homepg_veil_of_veyra.png`,
      alt: "Chapter I title screen with a horned dragon clutching a crimson lantern beside the game menu.",
      width: 1672,
      height: 941
    },
    overview:
      "Guide Aru across a cursed island, track the guardians to recover three seal fragments, and restore the Forgotten Tidewarden Shrine. The trail leads through Ancient Grove and into the eastern cave for the Cursed Bear encounter.",
    specifications: {
      Engine: "Godot 4.7.2",
      Language: "GDScript",
      Renderer: "GL Compatibility",
      Platform: "Android (landscape)",
      Version: "0.12.7"
    },
    features: [
      {
        title: "Sword combat",
        description: "Chain light attacks, spend stamina on heavy strikes or dodges, and unleash Spirit Burst when the Spirit meter fills."
      },
      {
        title: "Guardian hunts and shrine seals",
        description: "Track the guardians in any order, recover their fragments and fit them into the shrine sockets to light the central beacon."
      },
      {
        title: "Landscape touch controls",
        description: "Move with the virtual joystick, swipe to look around, and use dedicated controls for attacks, potions and navigation."
      },
      {
        title: "Equipment and upgrades",
        description: "Spend Tide Shards in the Store and compare, equip and upgrade gear in the Armory. Equipment and quest progress carry through saves."
      }
    ],
    gameplayGallery: [
      veyraScreenshot("chapter-one-exploration.png", "Exploring the island", "Aru explores the Chapter I island with the quest tracker, minimap and touch controls visible."),
      veyraScreenshot("boar-stomp.jpg", "Demon Boar ground stomp", "Dust rises around the Demon Boar as Aru stands outside the orange stomp radius."),
      veyraScreenshot("fox-counter.jpg", "Countering the Demon Fox", "Aru swings his blade as the Demon Fox leaps into its marked landing area."),
      {
        ...veyraScreenshot("bear-fight.gif", "Cursed Bear fight", "Aru dodges sideways as the Cursed Bear charges across a ruined chamber."),
        animated: true
      }
    ],
    featureGallery: [
      veyraScreenshot("field-controls.jpg", "Field controls", "Numbered callouts identify the movement stick, camera area, combat buttons, potion and navigation controls."),
      veyraScreenshot("tidewarden-shrine.png", "Forgotten Tidewarden Shrine", "Aru approaches the Forgotten Tidewarden Shrine and its illuminated seal sockets."),
      veyraScreenshot("equipment-store.png", "Equipment Store", "The in-game Store displays equipment and potion options alongside their prices."),
      veyraScreenshot("chapter-one-armory.png", "Chapter I Armory", "Aru stands on the Armory platform beside his equipped blade, stats and upgrade cost."),
      {
        ...veyraScreenshot("seal-details.jpg", "Shrine seal details", "The Root, Tide and Beacon sockets glow green, cyan and gold."),
        wide: true
      }
    ]
  },

  {
    id: "valluvam",
    title: "Valluvam",
    category: "Full Stack",

    description:
      "A nonprofit website with an administration dashboard for managing website content.",

    technologies: [
      "MongoDB",
      "Express.js",
      "React",
      "Node.js"
    ],

    featured: true
  },

  {
    id: "bidnet",
    title: "BidNet",
    category: "Networking",

    description:
      "A real-time distributed auction system developed as a university networking project.",

    technologies: [
      "Java",
      "TCP",
      "UDP",
      "Swing",
      "Socket Programming"
    ],

    featured: true
  },

  {
    id: "warrio",
    title: "Warrio",
    category: "Mobile & AI",
    status: "Prototype",

    description:
      "An Android warranty and receipt management application with OCR-based text recognition.",

    technologies: [
      "Kotlin",
      "Jetpack Compose",
      "ML Kit",
      "OCR"
    ],

    featured: false
  },

  {
    id: "pricewise",
    title: "PriceWise",
    category: "Web Development",

    description:
      "A single-page application for product comparison using simulated seller pricing.",

    technologies: [
      "Vue.js",
      "TypeScript",
      "Vite"
    ],

    featured: false
  },

];

export default projects;
