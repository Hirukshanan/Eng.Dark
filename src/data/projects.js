import rivenCaseStudy, { rivenHero } from "./rivenCaseStudy";
import warrioCaseStudy, { warrioCover, warrioRepository, warrioRevision } from "./warrioCaseStudy";
import pricewiseCaseStudy, { pricewiseCover, pricewiseOverview, pricewiseRepository, pricewiseRevision } from "./pricewiseCaseStudy";
import bidnetCaseStudy, { bidnetCover, bidnetRepository, bidnetRevision } from "./bidnetCaseStudy";
import fpgaPongCaseStudy, { pongCover, pongMain, pongRepository } from "./fpgaPongCaseStudy";
import taskflowCaseStudy, { taskflowDashboard, taskflowRepository, taskflowRevision } from "./taskflowCaseStudy";
import valluvamCaseStudy, { valluvamCover, valluvamRepository, valluvamRevision, valluvamWebsite } from "./valluvamCaseStudy";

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
      "Riven helps small online retailers monitor competitor prices and availability, identify offers for matching products, and review historical price observations. Development is ongoing on this four-member software engineering project.",

    technologies: [
      "Node.js",
      "Fastify",
      "TypeScript",
      "PostgreSQL",
      "Better Auth",
      "Vitest",
      "Playwright"
    ],
    featured: true,
    flagship: true,
    repository: "https://github.com/st4rk-7/Riven",
    website: "https://riven.sbs",
    cover: {
      src: `${import.meta.env.BASE_URL}projects/riven/Riven.png`,
      alt: "White Riven wordmark on a blue background.",
      width: 1833,
      height: 918
    },
    artwork: rivenHero,
    caseStudy: rivenCaseStudy
  },

  {
    id: "veil-of-veyra",
    ownership: "solo",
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
    id: "taskflow-pro",
    title: "TaskFlow Pro",
    category: "Engineering Intelligence & DevOps Platform",
    status: "In Development",
    featured: true,
    description:
      "A collaborative engineering workspace that transforms GitHub repository analysis into actionable engineering insights, project tasks, recommendations and deployment preparation.",
    overview:
      "TaskFlow Pro is a collaborative engineering workspace that translates GitHub repository analysis into actionable engineering insights, recommendations, project tasks, and deployment guidance. The two-member team is actively developing the project.",
    repository: taskflowRepository,
    auditedRevision: taskflowRevision,
    cover: taskflowDashboard,
    artwork: taskflowDashboard,
    caseStudy: taskflowCaseStudy,
    technologies: [
      "Next.js App Router",
      "Java 25",
      "Spring Boot",
      "PostgreSQL",
      "Flyway",
      "Docker and Docker Compose",
      "Jenkins",
      "JWT Authentication",
      "GitHub API",
      "Optional Ollama integration"
    ],
    contributions: [
      {
        title: "Dockerization",
        description: "Added backend and frontend Dockerfiles, build-context exclusions, and Next.js standalone configuration.",
        evidence: "Dockerization commit",
        url: `${taskflowRepository}/commit/669cbdbc4cb103298aa36821e4929fe22a586566`
      },
      {
        title: "Repository analysis and workspace management",
        description: "Added GitHub repository analysis and workspace project and task management.",
        evidence: "PR #6",
        url: `${taskflowRepository}/pull/6`
      },
      {
        title: "Personal workspace data isolation",
        description: "Scoped private workspace records to the authenticated user.",
        evidence: "PR #8",
        url: `${taskflowRepository}/pull/8`
      },
      {
        title: "Team workspaces",
        description: "Added shared workspaces, invitations, and membership checks.",
        evidence: "PR #9",
        url: `${taskflowRepository}/pull/9`
      },
      {
        title: "Workspace sidebar navigation",
        description: "Unified the workspace sidebar with tree navigation.",
        evidence: "PR #10",
        url: `${taskflowRepository}/pull/10`
      },
      {
        title: "Java and frontend diagnostics",
        description: "Resolved Java warnings and frontend lint errors.",
        evidence: "PR #13",
        url: `${taskflowRepository}/pull/13`
      }
    ]
  },

  {
    id: "valluvam",
    ownership: "solo",
    title: "Valluvam",
    subtitle: "From Classroom to Community",
    category: "Full-Stack Development & Community Impact",
    role: "Solo Full-Stack Developer",
    status: "Live Website",
    repository: valluvamRepository,
    auditedRevision: valluvamRevision,
    website: valluvamWebsite,
    websiteLabel: "Visit Live Website",
    artwork: valluvamCover,
    caseStudy: valluvamCaseStudy,

    description:
      "A bilingual nonprofit website and content management platform built as an individual university project and provided to Valluvam free of charge.",
    overview:
      "Valluvam is a bilingual website and administration platform for a local nonprofit. It grew out of my university Web Application Development coursework and gives staff a place to publish activities and manage community enquiries.",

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
    subtitle: "Concurrent Bidding with Java Sockets",
    category: "Networking & Concurrent Programming",
    role: "Networking and Swing Client Developer",
    collaboration: "three-member university team",
    status: "Locally verified auction application",
    repository: bidnetRepository,
    auditedRevision: bidnetRevision,
    artwork: bidnetCover,
    caseStudy: bidnetCaseStudy,

    description:
      "A real-time Java auction application with concurrent bids, live updates and a Swing desktop client.",
    overview:
      "BidNet is a Java-based real-time auction system that accepts concurrent bids, broadcasts live auction state and announces the winner at a server-controlled deadline. Developed as a university Network Programming project, it combines TCP communication, UDP server discovery, multithreading and a Swing desktop interface.",

    technologies: [
      "Java 21",
      "TCP sockets",
      "UDP discovery",
      "Swing",
      "Virtual threads"
    ],

    featured: true
  },

  {
    id: "warrio",
    title: "Warrio",
    subtitle: "On-Device OCR & Warranty Management",
    category: "Mobile Development & OCR",
    status: "In Development",
    role: "Android Developer — Receipt Processing, OCR & CI",
    collaboration: "collaborative Android application",
    repository: warrioRepository,
    auditedRevision: warrioRevision,
    artwork: warrioCover,
    caseStudy: warrioCaseStudy,

    description:
      "On-device receipt recognition and editable warranty registration for Android.",
    overview:
      "Warrio is an Android application under development for organizing products, receipts and warranty information. It integrates on-device text recognition with a structured product review workflow, allowing users to extract receipt information, correct suggested fields and register warranty records.",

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
    ownership: "solo",
    title: "PriceWise",
    subtitle: "A Vue Product Comparison Prototype",
    category: "Frontend Engineering",
    role: "Solo Frontend Developer",
    status: "Prototype",
    repository: pricewiseRepository,
    auditedRevision: pricewiseRevision,
    artwork: pricewiseCover,
    caseStudy: pricewiseCaseStudy,

    description: pricewiseOverview,
    overview: pricewiseOverview,

    technologies: [
      "Vue 3",
      "TypeScript",
      "Vite"
    ],

    featured: false
  },

  {
    id: "fpga-pong",
    title: "FPGA Pong",
    subtitle: "Frame-Gated Ball Movement & Collision Logic",
    category: "Digital Systems Engineering",
    role: "Verilog RTL Developer — Member 3, Ball Engine",
    collaboration: "4-member team",
    status: "Early Development",
    description: "A collaborative university digital systems project targeting classic Pong in Verilog HDL and VGA. Current milestone: ball engine verified in simulation.",
    overview: "FPGA Pong is a four-member university project targeting a hardware implementation of classic Pong in Verilog HDL with VGA output. The verified milestone is my standalone ball engine and its simulation testbench. Board-level integration remains planned.",
    repository: pongRepository,
    auditedRevision: pongMain,
    artwork: pongCover,
    technologies: ["Verilog HDL", "Icarus Verilog", "Artix-7 target", "VCD"],
    caseStudy: fpgaPongCaseStudy
  },
];

export default projects;
