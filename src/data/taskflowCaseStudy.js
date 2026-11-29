export const taskflowRepository = "https://github.com/taskflowpro-dev/taskflowpro-devops-workflow-tracker";
export const taskflowRevision = "7e6701d850277d55649865098462070c851cf47a";
const source = `${taskflowRepository}/blob/${taskflowRevision}`;
const screenshotPath = `${import.meta.env.BASE_URL}projects/taskflow-pro/`;

export const taskflowDashboard = {
  src: `${screenshotPath}01-dashboard-desktop.webp`,
  alt: "TaskFlow Pro dashboard with repository, project and open-task totals alongside engineering practice signals.",
  width: 1440,
  height: 900
};

function shot(group, file, title, description, alt) {
  const mobile = group === "Mobile experience";
  return {
    group, title, description,
    image: { src: `${screenshotPath}${file}.webp`, alt, width: mobile ? 390 : 1440, height: mobile ? 844 : 900 }
  };
}

export default {
  subtitle: "Engineering Intelligence & DevOps Platform",
  screenshotCaption: "Local demonstration using synthetic accounts and task data.",
  problem: "A repository can expose dozens of scattered engineering signals without telling a team which improvements to prioritize. Teams also need somewhere to turn findings into work, keep personal and team data separate, and prepare repeatable delivery configurations.",
  objectives: [
    "Turn bounded GitHub evidence into recommendations the team can review and prioritize.",
    "Connect findings to project tasks and organize work in personal or shared workspaces.",
    "Prepare inspectable Docker, workflow, and deployment drafts for manual review."
  ],
  gallery: [
    { group: "Product overview", title: "Workspace dashboard", description: "The overview connects saved repository reports, projects, open follow-up tasks, and detected engineering practices.", image: taskflowDashboard },
    shot("Repository intelligence", "02-repository-analysis-desktop", "Saved repository report", "A GitHub report summarizes inspected source evidence and detected practices. Signal coverage counts detected signals.", "Saved GitHub repository report with signal coverage, source inspection totals and dependency samples."),
    shot("Repository intelligence", "03-engineering-roadmap-desktop", "Engineering roadmap", "Prioritized recommendations turn a saved report into implementation steps with self-reported progress.", "Engineering roadmap with recommendations and checklist steps beside the assistant panel."),
    shot("Repository intelligence", "04-rules-based-assistant-desktop", "Rules-based repository assistant", "The captured assistant provides rules-based guidance grounded in repository context.", "Assistant conversation with a rules-based response about Docker Compose verification."),
    shot("Repository intelligence", "10-code-health-evidence-desktop", "Code health evidence", "The evidence view distinguishes detected signals from unknown coverage and other unmeasured metrics.", "Code Health panel with unknown test coverage, test file counts and detected engineering practices."),
    shot("Engineering workspace", "05-project-task-board-desktop", "Project task board", "Engineering follow-ups appear in To do, In progress, and Done, with a project filter.", "Kanban board with six demo tasks grouped into three status columns."),
    shot("Engineering workspace", "07-private-workspace-member-desktop", "Separate personal workspace", "A second synthetic account sees its own private task list.", "Personal task board showing one synthetic task in the second account’s workspace."),
    shot("Team collaboration", "06a-team-invitation-desktop", "In-app invitation", "The invited account can accept or decline a team invitation from its Teams page.", "Teams dashboard with a pending invitation and Accept and Decline actions."),
    shot("Team collaboration", "06b-team-members-desktop", "Team members", "The shared workspace shows accepted membership and owner controls for invitations.", "Team management view with a synthetic owner, member, and invitation form."),
    shot("Docker and deployment", "08-docker-configuration-desktop", "Dockerfile draft", "The Workflow Builder previews a Dockerfile for an inspected module and presents its static validation result.", "Workflow Builder with a Spring Boot Dockerfile draft and a Static checks passed message."),
    shot("Docker and deployment", "09-deployment-advisory-desktop", "Deployment advisory", "A saved staging plan lists preparation and review steps for a proposed release.", "Deployment Center showing a synthetic staging review plan and implementation steps."),
    shot("Mobile experience", "11-dashboard-mobile", "Dashboard on mobile", "The dashboard stacks workspace totals and keeps navigation available on a narrow screen.", "Mobile workspace dashboard showing repository, project, and follow-up task summaries."),
    shot("Mobile experience", "12-project-task-board-mobile", "Task board on mobile", "The mobile layout presents project filters and status columns in a vertical flow.", "Mobile task board with project filters and the To do column.")
  ],
  features: [
    { title: "Personal and team workspaces", description: "Keep personal records private, share projects within teams, and accept invitations in the app." },
    { title: "Projects and task boards", description: "Organize repository follow-ups by project, assign tasks within the workspace, and track their status." },
    { title: "Repository reports and engineering evidence", description: "Save GitHub analysis and review detected practices, dependency samples, code-health signals, and available GitHub activity." },
    { title: "Prioritized recommendations and guides", description: "Use repository evidence to generate an engineering roadmap with saved implementation guides and manually tracked steps." },
    { title: "Delivery configuration drafts", description: "Generate and statically check workflows and module Dockerfiles. Save deployment advisories for review." },
    { title: "Saved assistant conversations", description: "The captured assistant uses rules-based guidance. Optional Ollama integration exists, and real model responses remain unverified." }
  ],
  architecture: {
    source: `${source}/docs/product-transformation.md#existing-architecture-inspection-complete`,
    summary: "A Next.js frontend uses one modular Spring Boot backend and a shared PostgreSQL database. This diagram represents application dependencies and request paths.",
    note: "Browser requests use the Spring Boot API. GitHub and optional Ollama are integrations called from the backend.",
    initialNode: "api",
    groups: [
      { label: "Client", left: 0.5, top: 0.5, width: 32.5, height: 18.7 },
      { label: "External integrations", left: 34, top: 0.5, width: 65.5, height: 18.7 },
      { label: "Spring Boot backend", left: 0.5, top: 22.8, width: 99, height: 57.7 },
      { label: "Data layer", left: 34, top: 82.4, width: 32.5, height: 15.7 }
    ],
    nodes: [
      { id: "frontend", title: "Next.js frontend", label: "Next.js frontend", x: 150, y: 62, description: "Next.js App Router and React render the workspace. Protected browser requests go to the API with a bearer token." },
      { id: "ollama", title: "Optional Ollama integration", label: "Ollama (optional)", x: 450, y: 62, description: "A configured Ollama model can answer using repository context. The default assistant uses rules-based guidance. Real model responses remain unverified." },
      { id: "github", title: "GitHub integration", label: "GitHub integration", x: 750, y: 62, description: "The analyzer reads repository metadata and bounded source evidence for reports without executing repository scripts." },
      { id: "jwt", title: "JWT authentication", label: "JWT auth", x: 150, y: 166, description: "Spring Security verifies the bearer token. The verified subject identifies the signed-in user." },
      { id: "api", title: "Spring Boot API", label: "Spring Boot API", x: 450, y: 166, description: "One Java 25 application serves authentication, workspaces, repository analysis, and engineering-intelligence endpoints." },
      { id: "jpa", title: "JPA account persistence", label: "JPA accounts", x: 150, y: 263, description: "Spring Data JPA backs the user repository used by account registration and sign-in." },
      { id: "authorization", title: "Workspace authorization", label: "Workspace authorization", x: 450, y: 263, description: "The API resolves the personal workspace from the verified identity or checks membership in the requested team before reading or writing workspace records.", contribution: "I implemented personal isolation and contributed team workspaces, invitations, and membership checks." },
      { id: "flyway", title: "Flyway database migrations", label: "Flyway migrations", x: 150, y: 360, description: "Flyway applies the versioned database migrations on startup. Hibernate validates the resulting schema." },
      { id: "jdbc", title: "JdbcTemplate workspace access", label: "JdbcTemplate", x: 450, y: 360, description: "Workspace authorization and application modules use JdbcTemplate for scoped SQL queries and writes." },
      { id: "postgres", title: "PostgreSQL database", label: "PostgreSQL", x: 450, y: 461, description: "One PostgreSQL store holds account, workspace, repository-report, and engineering-intelligence records. Relational constraints protect stored associations." }
    ],
    connections: [
      ["frontend", "api", "Calls the API for account and workspace operations", "M150 88 V108 H390 V137"],
      ["api", "jwt", "Verifies the bearer token on protected requests", "M328 166 H276"],
      ["api", "jpa", "Uses the account repository for registration and sign-in", "M382 192 V215 H150 V234"],
      ["api", "authorization", "Passes the verified principal and requested workspace to scope resolution", "M450 192 V234"],
      ["api", "github", "Reads repository metadata and source evidence", "M572 166 H750 V91"],
      ["api", "ollama", "Requests contextual chat only when the model is configured", "M450 140 V91"],
      ["authorization", "jdbc", "Checks membership and scopes workspace queries", "M450 289 V331"],
      ["jpa", "postgres", "Reads and writes user accounts", "M250 289 V310 H300 V405 H515 V432"],
      ["jdbc", "postgres", "Reads and writes scoped application records", "M450 386 V397 H550 V432"],
      ["flyway", "postgres", "Applies schema migrations at startup", "M150 386 V461 H324"]
    ]
  },
  engineeringFlows: [
    {
      title: "Workspace isolation and backend security",
      intro: "Personal workspaces belong to the signed-in account. Team invitations are handled in-app, and accepting one grants membership. The server checks that membership and constrains resource access to the resolved workspace.",
      flows: [{
        label: "Protected request flow",
        steps: ["User", "JWT authentication", "Verified identity", "Workspace authorization", "Scoped data access", "PostgreSQL"]
      }],
      note: "A client-supplied user ID cannot replace the verified JWT subject. A requested team ID selects a candidate workspace and still requires an accepted membership. Database constraints protect record relationships and uniqueness. API authorization separately decides which reads and writes are allowed."
    },
    {
      title: "Docker engineering and local workflow",
      intro: "Separate images give Node and Java their own build inputs and runtime. The frontend serves a Next.js standalone build, then the browser calls the configured API URL directly. The API runs a packaged Spring Boot JAR with Flyway migrations.",
      flows: [{
        label: "Docker Compose · local service topology",
        steps: ["Browser", "Next.js frontend container", "Spring Boot API container", "PostgreSQL container"]
      }, {
        label: "Local build and startup",
        steps: ["Build frontend and API images", "Start PostgreSQL", "Start API and apply migrations", "Start frontend and check health"]
      }],
      note: "At the audited revision, both Dockerfiles passed BuildKit checks, both images built, and Compose reported the frontend, API, and database healthy in the local review.",
      links: [{ label: "Compose configuration", url: `${source}/compose.yaml` }]
    },
    {
      title: "Jenkins CI/CD pipeline",
      intro: "My teammate implemented the Jenkins pipeline. I authored the Dockerfiles and build configuration and prepared the Docker Hub credential integration.",
      flows: [{
        label: "Main Jenkinsfile · configured pipeline",
        steps: ["Checkout", "Verify Docker", "Build API and frontend images", "Push image tags to Docker Hub"]
      }, {
        label: "Local Jenkinsfile · configured workflow",
        steps: ["Build with Compose", "Start the local stack", "Check API and frontend health"]
      }],
      note: "The pipelines are committed configuration. A successful Jenkins run, Docker Hub publication and runtime access, and production deployment remain unverified.",
      links: [
        { label: "Main Jenkinsfile", url: `${source}/Jenkinsfile` },
        { label: "Local Jenkinsfile", url: `${source}/Jenkinsfile.local-build` }
      ]
    }
  ],
  contributionTitle: "Engineering Contributions",
  stack: {
    Frontend: ["Next.js", "React"],
    Backend: ["Java 25", "Spring Boot"],
    Database: ["PostgreSQL", "Flyway migrations"],
    Authentication: ["JWT authentication"],
    "Data access": ["Spring Data JPA for accounts", "JdbcTemplate for workspace data"],
    Integrations: ["GitHub metadata and source evidence", "Optional Ollama"],
    DevOps: ["Docker", "Docker Compose", "Jenkins"]
  },
  decisions: [
    { title: "Scope personal records to their workspace", description: "Resolve the personal workspace from the authenticated account before querying so private work stays separate even when IDs are supplied by the client." },
    { title: "Check team membership on the server", description: "Separate invitations from accepted membership and verify access for the requested team before handling shared records." },
    { title: "Use JPA and explicit SQL where they fit", description: "Use Spring Data JPA for account persistence and JdbcTemplate for direct control over workspace filters and queries." },
    { title: "Version database changes with Flyway", description: "Use the same migration sequence for new and existing environments so the packaged backend can bring the schema to the required version." },
    { title: "Build frontend and backend images separately", description: "Keep Node and Java runtimes and their build processes independent while keeping the frontend API URL configurable at build time." },
    { title: "Make local startup reproducible with Compose", description: "Declare the database, API, and frontend together with service dependencies and health checks." }
  ],
  limitations: [
    "Implemented scope includes workspace and task management, team collaboration, repository analysis, and Dockerization.",
    "Real Ollama responses, automated release execution, an end-to-end Jenkins run, Docker Hub publication, and actual deployment remain unverified.",
    "Coverage measurement, CVE scanning, and cloud provisioning are outside the verified implementation. Deployment advisory and generated configurations support planning and static review."
  ]
};
