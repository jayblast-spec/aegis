export type CompareRow = { label: string; aegis: string; other: string }
export type Faq = { q: string; a: string }

export type Comparison = {
  slug: string
  name: string
  officialUrl: string
  category: string
  oneLiner: string
  useCaseAegis: string
  useCaseOther: string
  rows: CompareRow[]
  pricingAegis: string
  pricingOther: string
  freeAegis: string
  freeOther: string
  speedAegis: string
  speedOther: string
  accuracyAegis: string
  accuracyOther: string
  easeAegis: string
  easeOther: string
  prosAegis: string[]
  consAegis: string[]
  prosOther: string[]
  consOther: string[]
  verdict: string
  faqs: Faq[]
}

const PRICING_AEGIS = 'Free to try; the sandbox needs no signup.'
const FREE_AEGIS = 'Yes. AegisTrust is free to try, and the sandbox runs without signup.'

export const comparisons: Comparison[] = [
  {
    slug: 'aegis-vs-auth0-for-ai-agents',
    name: 'Auth0 for AI Agents',
    officialUrl: 'https://auth0.com/ai',
    category: 'Enterprise agent identity & access infrastructure',
    oneLiner:
      'Auth0 for AI Agents gives engineering teams identity, token and MCP-access infrastructure to ship AI agents into production. AegisTrust decides, on the server, whether each action an agent attempts is allowed, held for human approval, or blocked.',
    useCaseAegis:
      'An owner wants every action an agent takes checked before it happens. The agent calls POST /api/enforce; AegisTrust allows the action, holds it for approvers the owner chose, or blocks it, and records the decision in an append-only log.',
    useCaseOther:
      'A company shipping an AI agent or MCP server needs to give that agent a verifiable identity anchored to a user account, scope its tokens, and keep an audit trail as it calls APIs and moves data in production.',
    rows: [
      { label: 'Who configures it', aegis: 'The owner, in the web console; the agent adds one API call before it acts', other: 'Developers, via SDKs and the Auth0 dashboard' },
      { label: 'Unit of control', aegis: 'Rules per action type: allowed actions, allowed values per parameter, measured limits, rate limits, approval policy, optional spending caps', other: 'Agent identity, scoped token, short-lived credential' },
      { label: 'Enforcement point', aegis: 'Server-side: POST /api/enforce returns 200 allowed, 202 held for approval, or 403 blocked before the agent acts', other: 'Runtime, at the API/MCP layer, backed by Auth0’s identity platform' },
      { label: 'Audit trail', aegis: 'Append-only decision log in Postgres; the database rejects edits and deletes; each entry records actor and server timestamp', other: 'Production audit logs anchored to verified user identity' },
      { label: 'Deployment', aegis: 'Hosted enforcement API and web owner console', other: 'Integrated into a live product via Auth0 SDKs' },
    ],
    pricingAegis: PRICING_AEGIS,
    pricingOther: 'Freemium: free to start building, then usage-based pricing as active agent identities scale (per Auth0’s own site).',
    freeAegis: FREE_AEGIS,
    freeOther: 'Yes — Auth0 advertises a free tier to start building before paying for active agent identities.',
    speedAegis: 'Fast: set rules in the owner console, issue the agent its own API key, and add one POST /api/enforce call before the agent acts.',
    speedOther: 'Slower to first value — requires SDK integration, identity configuration, and token/scope design before an agent can call anything.',
    accuracyAegis: 'Checks the exact request against the rules for its action type: allowed values per parameter, measured limits, rate limits and approval thresholds. Unknown fields and reserved names are rejected.',
    accuracyOther: 'Fine-grained, enforced scopes and short-lived tokens designed to hold up under real production traffic.',
    easeAegis: 'Rules, approvals and the kill switch live in a web console; the agent side is a single HTTP call.',
    easeOther: 'Developer-oriented; requires engineering time to integrate correctly.',
    prosAegis: [
      'Every action is decided on the server before it runs: allowed, held, or blocked',
      'Approval by 1–5 people the owner chooses; each approval is single-use and bound to a hash of the exact request',
      'Kill switch revokes one or all agents server-side and cancels waiting requests',
    ],
    consAegis: [
      'Governs agents that call it; it is not an identity provider',
      'Issues API keys to agents, not identity tokens or user logins',
      'Auth0 covers MCP-server access; AegisTrust works at the level of individual actions over HTTP',
    ],
    prosOther: [
      'Production-grade identity and token infrastructure',
      'Built for MCP servers and agent-to-API access at scale',
      'Backed by Auth0’s existing enterprise compliance and support',
    ],
    consOther: [
      'Requires developer integration — not something an individual end user configures directly',
      'Roadmap items like Agent-as-Principal and Agent Gateway are still emerging',
      'Overhead is hard to justify for a single personal agent or a small project',
    ],
    verdict:
      'They work at different layers. Auth0 for AI Agents establishes who an agent is and which tokens it holds, and is built for companies shipping agents and MCP servers into production. AegisTrust decides whether a specific action goes ahead: the agent asks before acting, and AegisTrust allows it, holds it for named approvers, or blocks it, logging every decision in an append-only record. Choose Auth0 for agent identity and tokens; choose AegisTrust for action-level rules, human approval and a kill switch.',
    faqs: [
      { q: 'Is AegisTrust a replacement for Auth0 for AI Agents?', a: 'No. They solve different problems. Auth0 for AI Agents is identity and token infrastructure for companies building agents and MCP servers. AegisTrust is an enforcement API: it checks each action an agent attempts against the owner’s rules and returns allowed, held for approval, or blocked.' },
      { q: 'Does AegisTrust issue identities and tokens like Auth0?', a: 'No. AegisTrust authenticates agents to its own API with per-agent API keys and stores only SHA-256 hashes of them. Identity and token issuance are Auth0’s focus; AegisTrust governs what an authenticated agent may do.' },
      { q: 'Could a product use both?', a: 'Yes. Auth0 for AI Agents can handle the agent’s identity and scoped tokens, while AegisTrust decides, action by action, whether that agent may proceed, needs approval, or is blocked.' },
    ],
  },
  {
    slug: 'aegis-vs-permit-io',
    name: 'Permit.io',
    officialUrl: 'https://www.permit.io',
    category: 'Runtime authorization platform for apps, APIs, and agents',
    oneLiner:
      'Permit.io is a policy-as-code authorization engine that governs humans, services, and AI agents through a Policy Decision Point and MCP Gateway. AegisTrust is an enforcement API for agent actions: each one is allowed, held for approval, or blocked on the server.',
    useCaseAegis:
      'An owner wants to set rules per action type (allowed values, measured limits, rate limits, approval thresholds) in a console rather than a policy language, and have every agent action checked against them on the server before it runs.',
    useCaseOther:
      'A platform team wants to replace scattered permission checks with a centralized policy engine (RBAC/ABAC/ReBAC) that agents, services, and users all evaluate against — including per-tool-call checks on MCP traffic.',
    rows: [
      { label: 'Policy model', aegis: 'Rules per action type: allowed actions, allowed values per parameter (e.g. zone in VING1|AUSG1), measured limits (e.g. litres_per_min <= 5000), rate limits, approval policy', other: 'Formal policy as code (RBAC, ABAC, ReBAC), with a no-code editor option' },
      { label: 'Subjects governed', aegis: 'The agents an owner connects, each with its own API key', other: 'Humans, services, and agents under one unified model' },
      { label: 'Decision point', aegis: 'Server-side: POST /api/enforce returns 200 allowed, 202 held for approval, or 403 blocked', other: 'A real Policy Decision Point (PDP), deployable in the customer’s own network' },
      { label: 'MCP support', aegis: 'No MCP gateway; any agent that can make an HTTP call can be governed', other: 'Dedicated MCP Gateway enforcing policy on every tool call' },
      { label: 'Audit', aegis: 'Append-only decision log in Postgres; the database rejects edits and deletes', other: 'Comprehensive audit logging with decision traces' },
    ],
    pricingAegis: PRICING_AEGIS,
    pricingOther: 'Pricing is disclosed on request via Permit.io’s site; no public flat rate is listed there.',
    freeAegis: FREE_AEGIS,
    freeOther: 'Permit.io’s site does not clearly state a self-serve free tier — check their current pricing page before assuming one.',
    speedAegis: 'Minutes: define rules for an action type, issue the agent a key, and call /api/enforce before it acts.',
    speedOther: 'Longer runway — requires modeling a policy schema and integrating the PDP or gateway into your stack.',
    accuracyAegis: 'Each request is checked against explicit rules for its action type. Unknown fields and reserved names are rejected rather than ignored, and each agent has a cap on waiting requests.',
    accuracyOther: 'Formal policy evaluation (RBAC/ABAC/ReBAC) built to hold up against adversarial or ambiguous access requests, including prompt-injection-aware checks on agent tool calls.',
    easeAegis: 'Owner console with structured rule fields; no policy language to learn.',
    easeOther: 'Built for platform and security engineers; more powerful, more setup.',
    prosAegis: [
      'Structured rules per action type, with no policy language to learn',
      'Human approval built in: 1–5 approvers, any one deny denies, replays refused',
      'Server-side kill switch for one agent or all of them',
    ],
    consAegis: [
      'Governs the agents connected to it, not human users or internal services',
      'Rules are set per action type; it does not model RBAC, ABAC or ReBAC relationships',
      'Permit.io offers an MCP Gateway; AegisTrust is called over plain HTTP',
    ],
    prosOther: [
      'Unified authorization model across humans, services, and agents',
      'Purpose-built MCP Gateway for agent tool-call governance',
      'Enterprise customers already running it at scale (per Permit.io’s site)',
    ],
    consOther: [
      'Requires engineering investment to model policies correctly',
      'Not something a non-technical individual would set up alone',
      'Public pricing detail is limited on the marketing site',
    ],
    verdict:
      'Permit.io is a unified authorization platform for teams that want one policy model across humans, services, and agents, including live MCP tool-call governance through its gateway. AegisTrust focuses on one job: governing what connected agents do, action by action, with human approval and a kill switch built in. Teams that need organization-wide RBAC/ABAC/ReBAC policy fit Permit.io; owners who need agent actions allowed, held, or blocked on the server with an append-only record fit AegisTrust.',
    faqs: [
      { q: 'Does AegisTrust use a policy engine like Permit.io’s PDP?', a: 'AegisTrust makes its decisions on its own server. An agent calls POST /api/enforce, AegisTrust evaluates the request against the owner’s rules for that action type, and returns 200 allowed, 202 held for approval, or 403 blocked. Rules are structured fields rather than a formal policy language.' },
      { q: 'Is Permit.io meant for individual consumers?', a: 'No — it’s built for engineering and platform teams securing applications, APIs, and agents at the infrastructure level, not for an individual configuring their own personal agent.' },
      { q: 'Which one enforces MCP tool-call restrictions today?', a: 'Permit.io, via its MCP Gateway. AegisTrust governs actions over HTTP: the agent calls POST /api/enforce before acting, and AegisTrust allows, holds, or blocks that specific action.' },
    ],
  },
  {
    slug: 'aegis-vs-cerbos',
    name: 'Cerbos',
    officialUrl: 'https://www.cerbos.dev',
    category: 'Centralized authorization / policy decision engine',
    oneLiner:
      'Cerbos externalizes authorization logic into a fast, auditable decision service for apps, workloads, and agents. AegisTrust is an enforcement API built specifically for agent actions, with human approval and a kill switch built in.',
    useCaseAegis:
      'An owner wants agent actions checked against concrete rules (allowed values, measured limits, rate limits), risky actions held for approvers they choose, and every decision written to an append-only log.',
    useCaseOther:
      'A development team wants to move permission logic out of application code and into a single, testable policy service that any system — including AI workloads — calls for an allow/deny decision.',
    rows: [
      { label: 'Policy language', aegis: 'Structured rules per action type, set in the owner console', other: 'Human-readable YAML supporting RBAC, ABAC, ReBAC, and PBAC' },
      { label: 'Decision latency', aegis: 'Decided on the server for each request, before the agent acts', other: 'Sub-millisecond decisions from a locally deployed Policy Decision Point' },
      { label: 'Open source option', aegis: 'Hosted API and console; nothing to self-host', other: 'The Cerbos PDP is open-source; Cerbos Hub adds a free management tier' },
      { label: 'Compliance posture', aegis: 'Append-only decision log in Postgres recording actor and server timestamp; no certifications claimed', other: 'Audit trails positioned for ISO 27001, SOC 2, and HIPAA contexts (per Cerbos’s site)' },
      { label: 'Deployment options', aegis: 'Hosted enforcement API plus web owner console', other: 'Self-hosted, serverless, sidecar, or air-gapped' },
    ],
    pricingAegis: PRICING_AEGIS,
    pricingOther: 'Free and paid tiers exist; Cerbos’s site does not publish exact figures.',
    freeAegis: FREE_AEGIS,
    freeOther: 'Yes — the Cerbos PDP is open-source, and Cerbos Hub offers a free tier for policy management.',
    speedAegis: 'Quick to start: no policy files to write and no decision service to deploy; the agent adds one call to /api/enforce.',
    speedOther: 'Fast per-decision (sub-millisecond) once deployed, but initial setup requires writing and testing policies.',
    accuracyAegis: 'Explicit checks on the exact request: allowed values per parameter, measured limits, rate limits and approval thresholds. Unknown fields are rejected.',
    accuracyOther: 'Formal policy evaluation designed for consistent, testable allow/deny outcomes across RBAC, ABAC, ReBAC, and PBAC.',
    easeAegis: 'No policy syntax; rules are structured fields in a web console.',
    easeOther: 'Requires learning Cerbos’s policy YAML and integrating a PDP into your architecture.',
    prosAegis: [
      'No YAML or schema to author; rules are structured fields',
      'Human approval built in, bound to a hash of the exact request',
      'Nothing to self-host or operate',
    ],
    consAegis: [
      'Purpose-built for agent actions, not general application authorization',
      'Does not express relationship-based (ReBAC) rules',
      'Cerbos runs self-hosted or air-gapped; AegisTrust is a hosted service',
    ],
    prosOther: [
      'Open-source core with a free management tier',
      'Sub-millisecond, testable authorization decisions',
      'Compliance-oriented audit trails and flexible deployment models',
    ],
    consOther: [
      'Requires engineering effort to author and maintain policies',
      'Not designed for a non-technical person to configure directly',
      'Value shows up at the system level, not for a single personal agent',
    ],
    verdict:
      'Cerbos is an open-source-backed authorization engine for teams that want fast, testable, centralized decisions across applications and AI workloads, deployed wherever they run. AegisTrust is narrower and more opinionated: it governs agent actions specifically, holds risky ones for human approval, lets an owner revoke agents instantly, and keeps an append-only decision log. Pick Cerbos for general-purpose authorization inside your architecture; pick AegisTrust for hosted, action-level control over the agents you run.',
    faqs: [
      { q: 'Can AegisTrust replace a Cerbos PDP?', a: 'Not for general application authorization. Cerbos evaluates RBAC, ABAC, ReBAC and PBAC policies for any system that calls it. AegisTrust makes server-side decisions specifically for agent actions (allowed, held for approval, or blocked) and adds approvers and a kill switch on top.' },
      { q: 'Is Cerbos free to use?', a: 'The Cerbos Policy Decision Point is open-source, and Cerbos Hub offers a free tier for policy management, per Cerbos’s own site.' },
      { q: 'Who is AegisTrust actually for, then?', a: 'Owners of AI agents who want each action checked before it runs, risky actions approved by people they choose, a switch to revoke agents instantly, and a decision log that cannot be edited.' },
    ],
  },
  {
    slug: 'aegis-vs-descope',
    name: 'Descope',
    officialUrl: 'https://www.descope.com',
    category: 'Customer and agentic identity (CIAM) platform',
    oneLiner:
      'Descope is a no-code identity platform covering B2C, B2B, and AI-agent/MCP authentication and authorization. AegisTrust governs what an agent may do when it acts: every action is allowed, held for approval, or blocked on the server.',
    useCaseAegis:
      'An owner wants to control what agents actually do (which actions, which values, how often) and have people they choose approve the risky ones, without building identity infrastructure.',
    useCaseOther:
      'A company needs to build authentication and identity journeys — including passkeys, SSO, MFA, and now AI agent and MCP server identity — without building that infrastructure from scratch.',
    rows: [
      { label: 'Core domain', aegis: 'Action-level enforcement for connected agents', other: 'Full identity and access management (auth, consent, credentials, MFA)' },
      { label: 'Builder', aegis: 'Owner console for rules per action type, approvers and agent keys', other: 'A no-code, drag-and-drop workflow builder for identity journeys' },
      { label: 'Agent/MCP support', aegis: 'Any agent that can call POST /api/enforce over HTTP; no MCP-specific identity layer', other: 'Explicit standards-based identity infrastructure for AI agents and MCP servers' },
      { label: 'Auth methods', aegis: 'Owner, agent and approver API keys, stored only as SHA-256 hashes; no end-user login', other: 'Passkeys, magic links, OTP, biometrics, social login, SAML/OIDC SSO' },
      { label: 'Scope', aegis: 'An owner, the agents they connect, and 1–5 approvers they choose', other: 'Enterprise and mid-market, B2C to B2B, multi-tenant' },
    ],
    pricingAegis: PRICING_AEGIS,
    pricingOther: 'Not published on the marketing page; Descope’s site does not state specific tier pricing.',
    freeAegis: FREE_AEGIS,
    freeOther: 'Not clearly stated on Descope’s site — verify current tiers on their pricing page before assuming a free plan.',
    speedAegis: 'Immediate: no identity flows to configure; the agent adds one call before it acts.',
    speedOther: 'Fast for standard flows via no-code builder, but agent/MCP identity setup still requires integration work.',
    accuracyAegis: 'Checks each request against the owner’s rules (allowed values, measured limits, rate limits) and rejects unknown fields and reserved names.',
    accuracyOther: 'Fine-grained access control (RBAC, ReBAC, ABAC) plus adaptive MFA and account-takeover prevention.',
    easeAegis: 'Focused: one console for rules, approvals and the kill switch.',
    easeOther: 'No-code builder lowers the bar for identity engineering, but the surface area is much larger.',
    prosAegis: [
      'Controls actions, not only access: values, limits and rates per action type',
      'Approval by 1–5 people the owner chooses; any one deny denies',
      'Kill switch revokes one or all agents and cancels waiting requests',
    ],
    consAegis: [
      'Not an identity provider: no end-user login, SSO or MFA',
      'Does not federate identity across apps or tenants',
      'Descope provides MCP-server identity; AegisTrust governs actions over HTTP',
    ],
    prosOther: [
      'Covers the full identity lifecycle, including AI agents and MCP servers',
      'No-code workflow builder speeds up standard identity journeys',
      'Broad method support: passkeys, SSO, adaptive MFA',
    ],
    consOther: [
      'Much larger surface area than a single individual typically needs',
      'Pricing is not transparent on the public site',
      'Still requires integration work for agent/MCP-specific identity',
    ],
    verdict:
      'Descope is identity infrastructure for companies — it authenticates users, agents, and MCP servers at scale. AegisTrust works at the next layer: when an agent acts, AegisTrust decides on the server whether that action is allowed, needs approval, or is blocked, and records the decision in an append-only log. Identity (who is this agent, proven how) is Descope’s strength; authority over each action (what may this agent do right now) is AegisTrust’s.',
    faqs: [
      { q: 'Does AegisTrust authenticate agents like Descope does?', a: 'AegisTrust authenticates agents only to its own API, with per-agent keys stored as SHA-256 hashes. It is not an identity platform and offers no login flows, SSO or MFA. Its job is deciding whether each action goes ahead.' },
      { q: 'Can Descope and AegisTrust be used together?', a: 'Yes. Descope can prove which agent or user is acting; AegisTrust then decides, per action, whether that agent may proceed, needs approval, or is blocked.' },
      { q: 'Is Descope free?', a: 'Descope’s public site does not clearly state free-tier pricing; check their current pricing page directly before relying on this.' },
    ],
  },
  {
    slug: 'aegis-vs-oso',
    name: 'Oso',
    officialUrl: 'https://www.osohq.com',
    category: 'Enterprise AI agent monitoring and governance',
    oneLiner:
      'Oso discovers, monitors, and governs AI agents already running across an organization’s laptops, browsers, and terminals. AegisTrust governs the agents you connect: each action is checked on the server before it runs.',
    useCaseAegis:
      'An owner wants to set rules for the agents they connect, stop out-of-policy actions before they happen, route risky ones to approvers, and revoke any agent instantly.',
    useCaseOther:
      'A security or platform team needs to discover every agent already running across the company (including unauthorized ones), monitor every prompt and tool call, and flag or block risky behavior after agents are already in use.',
    rows: [
      { label: 'Vantage point', aegis: 'The agents an owner connects, governed before each action', other: 'Organization-wide, across many agents and employees, often discovered after the fact' },
      { label: 'Core motion', aegis: 'Check every action before it runs: allow, hold for approval, or block', other: 'Discover, monitor, detect, and control agents already operating' },
      { label: 'Detection', aegis: 'Out-of-policy requests are blocked at the point of action; agent discovery is outside its scope', other: 'Flags rule violations, high-velocity behavior, PII leakage, and exposed API keys' },
      { label: 'Reporting', aegis: 'Append-only decision log in Postgres recording actor and server timestamp; edits and deletes rejected', other: 'Compliance logs and audit trails built for incident investigation' },
      { label: 'Integration', aegis: 'One HTTP call: POST /api/enforce before the agent acts', other: 'Integrates with Claude, ChatGPT, and other LLM providers (per Oso’s site)' },
    ],
    pricingAegis: PRICING_AEGIS,
    pricingOther: 'Not itemized on the public site; Oso offers a free trial and an option to consult with their engineering team.',
    freeAegis: FREE_AEGIS,
    freeOther: 'A free trial is offered, per Oso’s site; ongoing pricing is not publicly itemized.',
    speedAegis: 'Immediate for each agent: issue a key, set rules, and its next action is governed.',
    speedOther: 'Value depends on rollout across the org; discovery and monitoring take time to reach full coverage.',
    accuracyAegis: 'Precise for the rules an owner defines: allowed values, measured limits, rate limits such as 6 per hour, and approval thresholds.',
    accuracyOther: 'Built to catch real behavioral risk (velocity spikes, PII leakage, key exposure) across many agents at once.',
    easeAegis: 'Web console for owners; approver keys see only the approval queue.',
    easeOther: 'Built for security teams managing agent sprawl across an entire company.',
    prosAegis: [
      'Stops an action before it runs rather than flagging it afterward',
      'Rate limits and measured limits per action type',
      'Kill switch revokes one or all agents and cancels waiting requests',
    ],
    consAegis: [
      'Governs the agents you connect; it does not discover others',
      'Decides on the requests it receives; it does not watch prompts or behavior',
      'Oso is built for organization-wide agent sprawl; AegisTrust is built for the agents an owner runs',
    ],
    prosOther: [
      'Finds unauthorized or shadow agents already running',
      'Real-time behavioral detection (PII leakage, key exposure, velocity)',
      'Generates compliance-ready audit logs for incident response',
    ],
    consOther: [
      'Primarily reactive — much of its value is discovering agents after they’re already active',
      'Built for organizations, not an individual’s personal agent',
      'Public pricing is not itemized',
    ],
    verdict:
      'Oso finds and watches agents across an organization, including ones IT never approved, and flags or blocks risky behavior. AegisTrust governs the agents you connect: each action is checked on the server before it runs, risky ones wait for named approvers, and every decision lands in an append-only log. Discovery and monitoring are Oso’s strength; preventive, per-action enforcement is AegisTrust’s. A security stack can run both.',
    faqs: [
      { q: 'Does AegisTrust detect agents I didn’t know were running, like Oso does?', a: 'No. Oso finds agents across an organization; AegisTrust governs the agents you connect, each with its own API key.' },
      { q: 'Is Oso meant for individual consumers?', a: 'No — Oso is built for enterprise security and platform teams governing agent use across an organization, not for a single person’s personal agent.' },
      { q: 'Which one would catch a misbehaving agent already in production?', a: 'Oso watches agent behavior across an organization and flags risk. AegisTrust stops a connected agent at the moment it asks to act: an out-of-policy request gets a 403, and the owner can revoke one or all agents server-side, cancelling their waiting requests.' },
    ],
  },
]

export function getComparison(slug: string) {
  return comparisons.find(c => c.slug === slug)
}
