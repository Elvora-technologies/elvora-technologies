"""Public marketing routes and metadata. Never expose workspace or course data."""
from html import escape
import json
import re
from urllib.parse import urlsplit

DEFAULT_ORIGIN = 'https://elvoratechnologies.software'
NAME = 'Elvora Technologies'
LOGO = '/assets/images/elvora-logo-white.png'
GITHUB_URL = 'https://github.com/Elvora-technologies'

# Original service copy based on the six published practices. Features are scoped
# per engagement; examples describe use cases, not claimed customer results.
PAGES = {
    '/services/ai-development': {
        'name': 'AI & machine learning', 'title': 'AI Development & Machine Learning Services',
        'description': 'Build AI applications, conversational agents, LLM integrations and machine learning solutions with Elvora Technologies.',
        'intro': 'Bring AI into a real business workflow, not a separate demonstration. We plan and develop applications around the data, people and systems that already support your operations.',
        'items': [('AI applications', 'Build assistants and search experiences that use your approved knowledge, with clear boundaries and human review.'), ('LLM integration', 'Connect language models to existing software and APIs. Select a model based on task quality, latency, cost and privacy requirements.'), ('Machine learning', 'Develop data preparation, evaluation and prediction pipelines for problems such as classification, forecasting and document processing.'), ('Deployment & evaluation', 'Define acceptance tests, monitor output quality and establish a maintenance plan before moving an AI workflow into production.')],
        'use': 'A support team might need an assistant that searches policy documents and drafts answers, while a human reviews uncertain cases. We can start with a restricted pilot and measure whether the workflow actually helps.',
        'faq': [('Can you integrate AI with an existing application?', 'Yes. We can scope API integrations and modular AI components around your existing software.'), ('Do we need to train a model from scratch?', 'Usually not. Existing models, retrieval and focused evaluation may be enough; training is considered only when justified by the problem.')],
        'related': ['/services/ai-voice-agents', '/services/business-automation', '/services/data-analytics'],
    },
    '/services/ai-voice-agents': {
        'name': 'AI voice agents', 'title': 'AI Voice Agent Development & Conversational AI',
        'description': 'Explore custom AI voice agents for business enquiries, call workflows and conversational automation with Elvora Technologies.',
        'intro': 'An AI voice agent combines speech recognition, conversation logic and speech synthesis to interact with callers. Elvora is developing an AI voice agent SaaS platform and can discuss custom voice workflows for your business.',
        'items': [('Voice conversation design', 'Define the caller journey, greeting, intents, knowledge sources, escalation and what the agent must not do.'), ('Speech and language', 'Evaluate speech-to-text and text-to-speech options for the languages, accents and response time your users require.'), ('Telephony & application integration', 'Scope inbound or outbound call integrations, CRM updates and appointment workflows where supported by the selected providers.'), ('Human handoff and testing', 'Plan fallback behavior for low-confidence answers, failed integrations and requests needing a person. Test consent, privacy and call quality before launch.')],
        'use': 'Potential use cases include handling routine enquiries, qualifying incoming leads and helping schedule appointments. Availability, languages, telephony providers and pricing depend on the implementation; the platform is in development.',
        'faq': [('Can an AI agent replace every support call?', 'No. Voice automation is best for well-defined workflows, with a clear way to reach a human for sensitive, unusual or unresolved requests.'), ('Can I request a demo?', 'Use the project enquiry form to tell us your intended use case. We can discuss the prototype and suitable evaluation steps.')],
        'related': ['/services/ai-development', '/services/saas-development', '/services/business-automation'],
    },
    '/services/web-development': {
        'name': 'Web & software development', 'title': 'Custom Web & Software Development Services',
        'description': 'Develop custom websites, web applications, business portals, APIs and software integrations with Elvora Technologies.',
        'intro': 'Build software around how your organization works. From a public website to a complex internal portal, we translate requirements into maintainable user interfaces and reliable backend systems.',
        'items': [('Websites and portals', 'Develop responsive websites, customer portals and administrative dashboards with consistent navigation and accessible interfaces.'), ('Full-stack applications', 'Design frontend components, API endpoints, relational data models and authenticated workflows to fit the project.'), ('API integration', 'Connect existing business systems through documented endpoints, validation and error handling rather than manual copy-and-paste.'), ('Maintenance & handover', 'Plan testing, deployment, documentation and code ownership from the start so your team can maintain the system.')],
        'use': 'A service business might replace spreadsheet-based tracking with a portal that captures enquiries, assigns tasks and reports project progress. The first release can focus on the most valuable workflow before adding other modules.',
        'faq': [('Can you improve an existing website?', 'Yes. We can review its code, performance and content structure, then propose targeted improvements.'), ('Which stack do you use?', 'We choose tools based on your project requirements; our published practices include React, Next.js, Node.js, TypeScript and Python.')],
        'related': ['/services/saas-development', '/services/cloud-devops', '/services/business-automation'],
    },
    '/services/saas-development': {
        'name': 'SaaS development', 'title': 'Custom SaaS Platform Development',
        'description': 'Design and develop SaaS platforms with tenant isolation, user access, subscription workflows and cloud deployment.',
        'intro': 'Take a software product from its core workflow to an application customers can use. We scope SaaS platform development around onboarding, roles, subscription needs and long-term maintainability.',
        'items': [('MVP development', 'Define the problem and essential workflow, then build a focused first release for real product feedback.'), ('Multi-tenant architecture', 'Plan tenant isolation, role-based access and data ownership so customers can use a shared platform safely.'), ('Subscriptions and integrations', 'Scope billing, onboarding and account management alongside business integrations; provider selection depends on your operating region and needs.'), ('Deployment and evolution', 'Build repeatable deployment, testing and monitoring processes and prioritize features based on usage and feedback.')],
        'use': 'For example, a business management platform may need separate tenant workspaces, staff roles, records and reports. We recommend starting with core customer workflows before adding advanced automation and billing tiers.',
        'faq': [('Can you start with only an MVP?', 'Yes. An MVP can validate the main user journey before expanding to a multi-tenant or enterprise release.'), ('How is pricing determined?', 'We estimate the effort after understanding features, integrations, security needs and launch expectations. Request a project scope for a proposal.')],
        'related': ['/services/web-development', '/services/cloud-devops', '/services/ai-voice-agents'],
    },
    '/services/business-automation': {
        'name': 'Business automation', 'title': 'Business Process & Workflow Automation Services',
        'description': 'Automate repetitive workflows, CRM updates, business integrations and operational tasks with Elvora Technologies.',
        'intro': 'Reduce repetitive administrative work by connecting the systems your business already uses. We map workflows, identify manual steps and build automation with explicit checks for exceptions.',
        'items': [('Workflow mapping', 'Document triggers, decisions, approvals and outputs before choosing what to automate.'), ('CRM and data workflows', 'Connect contact records, enquiries, notifications and reporting through permitted integrations and APIs.'), ('Integration engineering', 'Use event-driven tools, webhooks or scheduled jobs to move data reliably between applications.'), ('Operational safeguards', 'Include validation, duplicate prevention, error alerts and manual intervention where an automated decision would be risky.')],
        'use': 'A team receiving project enquiries through several channels might automate the creation of a CRM record and a follow-up notification. Exceptional cases remain available for a human to review.',
        'faq': [('Does every workflow need AI?', 'No. Reliable rules, APIs and database operations are often simpler and cheaper; AI can be useful for unstructured messages or classification.'), ('Can you use n8n or webhooks?', 'Yes. These are among the automation tools listed in our practices; the right tool depends on the systems and hosting needs.')],
        'related': ['/services/whatsapp-automation', '/services/ai-development', '/services/web-development'],
    },
    '/services/whatsapp-automation': {
        'name': 'WhatsApp automation', 'title': 'WhatsApp Business Automation & API Integration',
        'description': 'Plan WhatsApp Business workflows, customer enquiry routing, chatbot integrations and CRM automation with Elvora Technologies.',
        'intro': 'Make customer conversations easier to manage by connecting WhatsApp Business workflows to your wider business systems. We help scope automation around legitimate customer messaging and the official business integration options.',
        'items': [('Enquiry routing', 'Organize incoming conversations and direct enquiries to the relevant team or workflow.'), ('Automated replies', 'Design responses for common questions and define when the conversation must escalate to a person.'), ('CRM and notifications', 'Scope integrations with customer records, appointment tools and internal notifications using approved APIs.'), ('Consent and reliability', 'Plan opt-in, template requirements, delivery errors and message history in line with the messaging provider policies.')],
        'use': 'A business that receives recurring enquiries about services could route incoming messages to a shared workflow, answer common questions and notify a team member when a conversation needs follow-up.',
        'faq': [('Can you integrate with WhatsApp Cloud API?', 'We can scope official WhatsApp Business API integrations. Account eligibility, provider configuration and approval requirements are assessed before deployment.'), ('Can we send bulk unsolicited messages?', 'No. Workflows should respect consent, platform policies and customer preferences; we focus on legitimate customer communication.')],
        'related': ['/services/business-automation', '/services/ai-development', '/services/web-development'],
    },
    '/services/cloud-devops': {
        'name': 'Cloud & DevOps', 'title': 'Cloud Infrastructure & DevOps Services',
        'description': 'Plan cloud deployments, Docker containers, CI/CD pipelines, infrastructure automation and application monitoring.',
        'intro': 'Reliable hosting is part of the application, not an afterthought. We scope infrastructure and deployment workflows based on reliability, security, traffic, operating costs and team needs.',
        'items': [('Cloud architecture', 'Choose a deployment topology that balances performance, budget and operational complexity across supported cloud or private environments.'), ('Container deployment', 'Package applications with documented dependencies and repeatable runtime settings using Docker where appropriate.'), ('CI/CD and releases', 'Plan automated builds, tests, staging environments and predictable deployment or rollback processes.'), ('Monitoring and resilience', 'Set up health checks, logs, metrics, backup strategies and maintenance procedures appropriate for the application.')],
        'use': 'A growing application may need a clearer separation between its web service, database and background tasks. We can design an incremental migration that takes deployment risks and downtime requirements into account.',
        'faq': [('Do I need Kubernetes for a small application?', 'Not necessarily. A simpler managed service or container deployment may be more suitable; orchestration is considered when justified by the workload.'), ('Can you work with an existing cloud account?', 'Yes. We can scope improvements around your current infrastructure and agree on access, responsibilities and security controls.')],
        'related': ['/services/saas-development', '/services/web-development', '/services/data-analytics'],
    },
    '/services/data-analytics': {
        'name': 'Data analytics & Power BI', 'title': 'Data Analytics & Power BI Dashboard Services',
        'description': 'Develop data pipelines, Power BI dashboards, reporting, business intelligence and analytics solutions with Elvora Technologies.',
        'intro': 'Turn operational records into understandable metrics. We help define the business questions, prepare the data and build reports that can be maintained as the organization changes.',
        'items': [('Data preparation', 'Review data sources, quality, definitions and update frequency before designing dashboards.'), ('Power BI dashboards', 'Create focused reports and visuals for agreed metrics, with filters and clearly documented calculations.'), ('Business intelligence', 'Build reporting models and scheduled refresh workflows that support repeatable decisions instead of one-off exports.'), ('Predictive analytics', 'Assess whether forecasting or machine learning can improve a decision, with validation against historical data and explicit limitations.')],
        'use': 'An operations team could consolidate sales, enquiries and project records into a dashboard that separates current workload from historical performance. The underlying definitions make it possible to understand why a metric changed.',
        'faq': [('Can you build dashboards from Excel or SQL data?', 'Yes. We can assess these sources and the appropriate connection, transformation and refresh approach.'), ('Can dashboards update automatically?', 'Depending on the source and hosting configuration, we can plan a scheduled or event-driven refresh and monitoring process.')],
        'related': ['/services/business-automation', '/services/ai-development', '/services/cloud-devops'],
    },
    '/about': {
        'name': 'About Elvora', 'title': 'About Elvora Technologies',
        'description': 'Learn about Elvora Technologies, our software engineering, AI development, cloud and business automation practices, and how we approach projects.',
        'intro': 'Elvora Technologies brings software engineering, artificial intelligence, cloud infrastructure and business automation together to help organizations develop custom digital solutions.',
        'items': [('Understand the problem', 'We begin with a discussion of your business objectives, current systems and constraints to define a realistic project scope.'), ('Build around your workflow', 'Our practices cover custom web applications, AI solutions, SaaS platforms, integrations and data systems. We choose the simplest appropriate technology.'), ('Test and deliver', 'We work toward clear milestones, testable requirements, documentation and a deployment approach suited to the project.'), ('Maintain and evolve', 'We discuss long-term support, code ownership and responsibilities as part of the engagement instead of assuming a one-size-fits-all solution.')],
        'use': 'Whether you are exploring a first prototype or replacing a manual internal workflow, start with a description of your goals and the systems you already use.',
        'faq': [('How do we start a project?', 'Share a project brief through the enquiry form. The team can review it and discuss the next steps.'), ('Where can I learn about individual services?', 'The service pages explain specific capabilities, use cases and considerations for each practice.')],
        'related': ['/services/ai-development', '/services/web-development', '/services/business-automation'],
    },
    '/careers': {
        'name': 'Careers & internships', 'title': 'Careers & Internship Inquiries at Elvora Technologies',
        'description': 'Learn how to express interest in software engineering, AI, cloud, design and internship opportunities at Elvora Technologies.',
        'intro': 'Interested in working with Elvora Technologies? We welcome expressions of interest from students, early-career applicants and experienced professionals who enjoy building useful technology. This is not a list of current vacancies.',
        'items': [('Software engineering', 'Tell us what you have built, which languages and frameworks you use, and the type of software problems you enjoy.'), ('AI and data', 'Share relevant experience with data analysis, machine learning, AI applications or evaluation, including student or personal projects.'), ('Cloud and DevOps', 'Describe your experience with infrastructure, automation, deployment environments or technical operations.'), ('Design and digital', 'Show examples of user interfaces, research, prototypes or other work that demonstrates your approach to practical problems.')],
        'use': 'Use the job inquiry section of our homepage to share your interests, experience level, relevant skills and an optional portfolio link. We will contact you if a suitable opportunity is available.',
        'faq': [('Are there currently open roles?', 'This page is a general expression of interest, not a vacancy announcement. Opportunities depend on the team’s requirements.'), ('What should I include in an inquiry?', 'Mention the role or internship you are seeking, your skills and one or two projects that demonstrate your work.')],
        'related': ['/about', '/services/web-development', '/services/ai-development'],
    },
}

# Concise search titles retain the company name without repeating it.
SEARCH_TITLES = {
    '/services/ai-development': 'AI & ML Development',
    '/services/ai-voice-agents': 'AI Voice Agent Development',
    '/services/web-development': 'Web & Software Development',
    '/services/saas-development': 'Custom SaaS Development',
    '/services/business-automation': 'Business Workflow Automation',
    '/services/whatsapp-automation': 'WhatsApp Business Automation',
    '/services/cloud-devops': 'Cloud & DevOps Services',
    '/services/data-analytics': 'Data Analytics & Power BI',
    '/about': 'About Us: AI & Software Engineering',
    '/careers': 'Careers & Internship Inquiries',
}

# Practical guidance for prospective customers and applicants, not invented
# client case studies or promises of capabilities outside a scoped agreement.
PLANNING = {
    '/services/ai-development': (
        'Planning an AI project',
        ('Prepare a representative dataset', 'Identify the tasks that need improvement, examples of expected answers and examples that the system must reject or escalate. Before sharing data, remove unnecessary personal information and confirm which sources can be used. A small collection of realistic examples is more useful than an unrelated large dataset.'),
        ('Define a successful pilot', 'Agree on the evaluation criteria, including correctness, response time, permitted knowledge sources and the cost per completed task. Test against new examples that were not used during development, and decide who reviews uncertain results before expanding the pilot.'),
    ),
    '/services/ai-voice-agents': (
        'Planning a voice agent deployment',
        ('Map your call flow', 'Prepare a sample greeting, common caller questions, the information the agent may collect, and the conditions that require a human transfer. Note the languages and accents callers typically use, existing phone systems, and the expected number of simultaneous calls. Use consented or synthetic test calls when evaluating a prototype.'),
        ('Test real conversation conditions', 'Evaluate interruptions, background noise, silence, pronunciation, incorrect caller information and dropped connections. Agree on acceptable response latency and escalation behavior. Integration with calendars or CRM records should be verified independently before the agent is trusted to update them.'),
    ),
    '/services/web-development': (
        'Before starting a web project',
        ('List the pages, users and workflows', 'Describe who will use the application, what each user should be able to do, and which records or payments need to be handled. Share existing designs and a list of integrations if available. A written inventory helps separate launch essentials from later enhancements.'),
        ('Agree on delivery and testing', 'Decide which browsers and screen sizes must be supported, how accounts are secured, and where the application will be hosted. Discuss staging access, backup arrangements and acceptance tests. Clarify source code ownership, deployment instructions and ongoing maintenance responsibilities in the project scope.'),
    ),
    '/services/saas-development': (
        'Defining a SaaS product',
        ('Identify the smallest useful subscription', 'Write down the target customer, the core outcome they expect and the steps they take from signing up to achieving that outcome. Distinguish features that every tenant needs from customer-specific settings. This helps prevent a first release from becoming unnecessarily complex.'),
        ('Plan for customer data and product operations', 'Identify role permissions, tenant boundaries, account deletion or export requirements, billing events and usage limits. Define how a failed payment or interrupted background job should be handled. Confirm the backup, deployment and support expectations before inviting paying customers.'),
    ),
    '/services/business-automation': (
        'Preparing an automation brief',
        ('Capture your current process', 'Document one typical transaction from beginning to end: how it starts, who approves it, which systems hold the data and what happens when information is missing. Include approximate volumes and processing times to help estimate whether automation will save meaningful effort.'),
        ('Decide how exceptions are handled', 'Define what should happen if an API is unavailable, a duplicate request arrives or an approval is delayed. Agree on a manual recovery path, useful event logs and a person responsible for reviewing failed jobs. Validate the workflow with sample records before using live business data.'),
    ),
    '/services/whatsapp-automation': (
        'Preparing a WhatsApp integration',
        ('Review message types and account setup', 'List customer-initiated enquiries, appointment confirmations and any approved business-initiated notifications that the workflow needs to handle. Prepare permitted message content, your business account details and an opt-in process. Do not provide account passwords or access tokens in a project enquiry.'),
        ('Plan routing and recovery', 'Decide how messages should connect to your existing helpdesk, CRM or booking workflow, and identify when a person should respond instead of a bot. Test template approvals, delivery failures and duplicate webhook events in the relevant provider environment before relying on automated notifications.'),
    ),
    '/services/cloud-devops': (
        'Preparing your infrastructure project',
        ('Document the existing environment', 'Identify the application runtime, database, file storage, external dependencies and current deployment method. Describe typical traffic patterns, expected growth and any maintenance windows. Share an architecture diagram or non-sensitive service inventory rather than credentials, private keys or customer data.'),
        ('Plan a controlled release', 'Agree on environments, health checks, backup and restore procedures, and how a deployment can be rolled back if it fails. Consider the cost and complexity of each managed service before migrating. Access permissions, monitoring and incident responsibilities should be defined for the systems in scope.'),
    ),
    '/services/data-analytics': (
        'Preparing a reporting project',
        ('Start with decisions and metrics', 'Identify the business decisions a report needs to support and the people who will use it. For each important metric, document its definition, source system, filters and refresh frequency. Provide a small anonymized dataset or sample report so data quality and reporting needs can be assessed.'),
        ('Validate before sharing a dashboard', 'Compare calculated totals with the source records and investigate missing values, duplicates or unusual changes. Decide who can view detailed records versus aggregated metrics. Report owners should understand the refresh process, calculation definitions and limitations before using the dashboard to make decisions.'),
    ),
    '/about': (
        'Working with Elvora Technologies',
        ('Start with a clear project brief', 'Tell us what you want the software to accomplish, who will use it, what systems need integration and which constraints matter most. If you are unsure about the technology, describe the problem first. Initial discussions can help identify a focused scope before selecting a specific architecture.'),
        ('Understand project responsibilities', 'A useful project proposal should clarify deliverables, acceptance criteria, access permissions, hosting needs and who maintains the system after handover. Discuss these topics during scoping rather than relying on assumptions. This website is the official online home of Elvora Technologies; our public GitHub organization is linked below.'),
    ),
    '/careers': (
        'Preparing an internship or career inquiry',
        ('Share relevant work', 'Include the technologies you have used and a short description of a project you completed, what you contributed and what you learned. A repository or portfolio can demonstrate your skills, but avoid exposing private coursework, credentials or confidential code. Students can include their educational program and availability.'),
        ('Set expectations for the inquiry', 'Explain the kind of role or internship you are interested in and your preferred timeline. The team may evaluate inquiries according to relevant skills and current needs. An inquiry is not an offer of employment, an internship placement or confirmation of college credit; wait for written confirmation before making commitments.'),
    ),
}

PUBLIC_PATHS = ('/', *PAGES, '/privacy.html', '/terms.html')
PRIVATE_PATHS = ('/api/', '/portal.html', '/workspace.html', '/intern-course.html', '/reset-password.html', '/offline.html', '/certificate.html', '/personnel-document.html')


def normalize_origin(value):
    """Use only a configured absolute HTTPS origin; never trust the Host header."""
    value = str(value or '').rstrip('/')
    if re.fullmatch(r'https://[a-zA-Z0-9.-]+(?::\d+)?', value):
        parsed = urlsplit(value)
        if parsed.hostname:
            return value
    return DEFAULT_ORIGIN


def structured_data(path, origin):
    org = {'@type': 'Organization', '@id': origin + '/#organization', 'name': NAME, 'url': origin + '/', 'logo': origin + LOGO,
           'description': 'Elvora Technologies develops custom software, AI applications, SaaS platforms, voice agent solutions, cloud infrastructure and business automation.',
           'sameAs': [GITHUB_URL]}
    website = {'@type': 'WebSite', '@id': origin + '/#website', 'name': NAME, 'url': origin + '/', 'publisher': {'@id': org['@id']}}
    graph = [org, website]
    if path in PAGES:
        page = PAGES[path]
        url = origin + path
        graph.append({'@type': 'BreadcrumbList', '@id': url + '#breadcrumb', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': origin + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': page['name'], 'item': url}]})
        graph.append({'@type': 'AboutPage' if path == '/about' else 'WebPage', '@id': url + '#page', 'url': url, 'name': page['title'], 'description': page['description'], 'isPartOf': {'@id': website['@id']}, **({'about': {'@id': org['@id']}} if path == '/about' else {}), 'breadcrumb': {'@id': url + '#breadcrumb'}})
        if path.startswith('/services/'):
            graph.append({'@type': 'Service', '@id': url + '#service', 'name': page['title'], 'serviceType': page['name'], 'description': page['description'], 'url': url, 'provider': {'@id': org['@id']}})
    data = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=True, separators=(',', ':')).replace('<', '\\u003c').replace('>', '\\u003e').replace('&', '\\u0026')
    return '<script type="application/ld+json">' + data + '</script>'


def metadata(path, origin, include_graph=True):
    result = f'<link rel="canonical" href="{escape(origin + path)}"><meta property="og:url" content="{escape(origin + path)}">'
    if include_graph:
        result += structured_data(path, origin)
    return result


def render_existing(content, path, origin):
    """Preserve all website and admin-controlled content; add server-side SEO tags."""
    return content.replace('</head>', metadata(path, origin, include_graph=path == '/') + '</head>', 1).replace('content="assets/images/elvora-logo-white.png"', f'content="{escape(origin + LOGO)}"')


def sitemap(origin):
    return ('<?xml version="1.0" encoding="UTF-8"?>'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            + ''.join('<url><loc>' + escape(origin + path) + '</loc></url>' for path in PUBLIC_PATHS)
            + '</urlset>')


def robots(origin):
    return 'User-agent: *\nAllow: /\n' + ''.join(f'Disallow: {path}\n' for path in PRIVATE_PATHS) + f'Sitemap: {origin}/sitemap.xml\n'


def render_page(path, origin):
    page = PAGES[path]
    title = escape(SEARCH_TITLES[path] + ' | ' + NAME)
    desc = escape(page['description'])
    items = ''.join(f'<article><h3>{escape(h)}</h3><p>{escape(p)}</p></article>' for h, p in page['items'])
    planning_heading, *planning_items = PLANNING[path]
    planning = ''.join(f'<article><h3>{escape(h)}</h3><p>{escape(p)}</p></article>' for h, p in planning_items)
    official_link = f'<p><a class="service-detail-link" href="{escape(GITHUB_URL)}">Elvora Technologies on GitHub ↗</a></p>' if path == '/about' else ''
    faq = ''.join(f'<details><summary>{escape(q)}</summary><p>{escape(a)}</p></details>' for q, a in page['faq'])
    related = ''.join(f'<li><a href="{escape(link)}">{escape(PAGES[link]["name"])} <span aria-hidden="true">↗</span></a></li>' for link in page['related'])
    all_services = ''.join(f'<li><a href="{escape(link)}">{escape(value["name"])}</a></li>' for link, value in PAGES.items() if link.startswith('/services/'))
    careers = path == '/careers'
    cta = 'Open job inquiry section' if careers else 'Discuss your project'
    action = '/#contact'  # The existing homepage has the enquiry and job inquiry forms.
    heading = 'Areas of interest' if careers else 'Our approach' if path == '/about' else 'What we can build'
    example = 'How to apply' if careers else 'Getting started' if path == '/about' else 'Example use case'
    return f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}">
<meta name="robots" content="index, follow"><meta property="og:type" content="website">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{escape(origin + LOGO)}"><meta property="og:site_name" content="Elvora Technologies">
<meta name="twitter:card" content="summary"><link rel="icon" href="/assets/images/favicon.png" type="image/png">
{metadata(path, origin)}
<link rel="stylesheet" href="/assets/css/styles.css"><link rel="stylesheet" href="/assets/css/public-seo.css">
</head><body class="seo-page">
<header class="seo-header"><div class="container seo-header-inner"><a href="/" aria-label="Elvora Technologies home"><img src="{LOGO}" alt="Elvora Technologies" width="156" height="44"></a><nav aria-label="Main navigation"><a href="/#services">Services</a><a href="/about">About</a><a href="/careers">Careers</a><a href="/#contact">Contact</a></nav></div></header>
<main id="main">
<div class="container seo-hero"><nav class="seo-crumb" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <span aria-current="page">{escape(page['name'])}</span></nav>
<div class="seo-intro"><h1>{escape(page['title'])}</h1><p>{escape(page['intro'])}</p><a class="seo-cta" href="{action}">{cta} <span aria-hidden="true">↗</span></a></div></div>
<div class="container seo-body"><section aria-labelledby="capabilities"><h2 id="capabilities">{heading}</h2><div class="seo-grid">{items}</div></section>
<section class="seo-example" aria-labelledby="example"><h2 id="example">{example}</h2><p>{escape(page['use'])}</p></section>
<section aria-labelledby="planning"><h2 id="planning">{escape(planning_heading)}</h2><div class="seo-grid">{planning}</div>{official_link}</section>
<section aria-labelledby="questions"><h2 id="questions">Frequently asked questions</h2>{faq}</section>
<section aria-labelledby="related"><h2 id="related">Explore related pages</h2><ul class="seo-related">{related}</ul></section>
<div class="seo-bottom-cta"><h2>{'Share your interests' if careers else 'Ready to start a conversation?'}</h2><a class="seo-cta" href="{action}">{cta} <span aria-hidden="true">↗</span></a></div></div>
</main><footer class="seo-footer"><div class="container"><div class="seo-footer-grid"><div><strong>Elvora Technologies</strong><p>AI, software, cloud and business automation.</p></div><div><h2>Services</h2><ul>{all_services}</ul></div><div><h2>Company</h2><ul><li><a href="/about">About Elvora</a></li><li><a href="/careers">Careers</a></li><li><a href="/#contact">Contact</a></li><li><a href="/privacy.html">Privacy policy</a></li><li><a href="/terms.html">Terms and conditions</a></li></ul></div></div></div></footer>
</body></html>'''
