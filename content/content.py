#all the words on the site live here so you never have to dig through the design code
#after you change something run: python3 build.py
#bullets dont get a period at the end, normal paragraphs do


#the browser tab and google use these two
NAME = "Kimone Walker"
JOB = "software engineer"
SUMMARY = (
    "Kimone Walker, software engineer. Three summers at AWS, data science at Boston University."
)


#the first thing people read
INTRO = "I’m a software engineer who likes making serious things fun."
NOW = "I’ve spent three summers building software at AWS, and I’m finishing a data science degree at Boston University."


#every theme reads its links from here so you only change them once
#this fixes the circuits theme having its own copy of the links
#no email here on purpose so strangers dont get it if the site spreads
LINKS = [
    {"name": "LinkedIn", "url": "https://www.linkedin.com/in/kimone-walker/"},
    {"name": "GitHub", "url": "https://github.com/some-kim"},
]


#the quick wins at the top for people who only skim
HIGHLIGHTS = [
    {
        "title": "Three summers at AWS",
        "text": "I interned as a software engineer in 2024, 2025 and 2026",
    },
    {
        "title": "On-call work streamlined by 78%",
        "text": "I built an AI tool at AWS that helps engineers find root causes faster",
    },
    {
        "title": "173 rejected requests, cut to 0",
        "text": "I wrote the routing policy for a cloud load balancing simulator",
    },
    {
        "title": "Founded ColorStack at BU",
        "text": "I started the university’s first chapter, which has grown to more than 42 members",
    },
    {
        "title": "First place at hackathons",
        "text": "I won the NSBE Region 1 FRC AI-a-Thon in 2026, and Rastic Mini-Hack & Hack Innovate in 2024",
    },
]


#newest job goes first
EXPERIENCE = [
    {
        "title": "A dashboard for GPU usage",
        "place": "AWS, Bellevue",
        "when": "May to August 2026",
        "points": [
            "I built it end to end from customer feedback. It brings two cluster orchestrators together into 16 metrics",
            "Customers can see which GPUs sit idle, so they can cut costs",
            "I also built the data pipelines that feed the charts",
        ],
    },
    {
        "title": "An AI helper for on-call engineers",
        "place": "AWS, Bellevue",
        "when": "May to August 2025",
        "points": [
            "It connects Amazon Q to an MCP server, and streamlined on-call workflows by 78%",
            "I designed it for three teams to adopt, and improved it with the engineers on call",
        ],
    },
    {
        "title": "Safer account updates",
        "place": "AWS, Seattle",
        "when": "May to August 2024",
        "points": [
            "I replaced risky manual changes with an automated workflow in TypeScript and AWS AppConfig",
            "I took it through code review, testing, and privacy and security analysis before launch",
        ],
    },
]


LEADERSHIP = [
    {
        "title": "ColorStack at BU",
        "role": "Founder and senior advisor",
        "when": "Since September 2025",
        "text": "I recruited and led a six-person board, and we ran technical workshops, résumé reviews and career panels. Now I mentor the next one.",
    },
    {
        "title": "BU Game Design",
        "role": "Vice president",
        "when": "Since August 2024",
        "text": "I help lead more than 20 members as they make video games. I also helped bring in an industry game designer for a panel of 40+ people.",
    },
    {
        "title": "Women in Data Science",
        "role": "Treasurer",
        "when": "Since September 2026",
        "text": "I manage the money for a group of 30+ members that hosts lectures, panels and internship support.",
    },
]


#leave the year empty if it doesnt have one
AWARDS = [
    {"title": "First place, NSBE Region 1 FRC AI-a-Thon", "year": "2026"},
    {"title": "First place, Rastic Mini-Hack & Hack Innovate", "year": "2024"},
    {"title": "Bloomberg Women in Data Forum Scholar, 1 of 35 selected", "year": "2025"},
    {"title": "Grace Hopper Celebration Scholar", "year": "2025"},
    {"title": "Harvard WECode Scholar", "year": "2025"},
    {"title": "Avanade Program Fellow", "year": "2023 to 2026"},
    {"title": "Amazon Future Engineer Scholar Ambassador", "year": ""},
]


SCHOOL = {
    "name": "Boston University, Kilachand Honors College",
    "degree": "BS in Data Science, minor in Computer Engineering. Graduating December 2026.",
    "classes": "I’ve studied algorithms, machine learning, deep learning, computer networks and cybersecurity.",
}


SKILLS = [
    {
        "title": "Languages",
        "text": "Python, TypeScript, Java, Go, JavaScript, HTML/CSS, SQL, MATLAB, C++",
    },
    {
        "title": "AI and frameworks",
        "text": "React, Node.js, PyTorch, MCP, RAG, Vertex AI, Gemini, Amazon Q, Claude, Cursor",
    },
    {
        "title": "Cloud and tools",
        "text": "AWS (EC2, Lambda, S3, DynamoDB, CDK, AppConfig), GCP, BigQuery, Docker, Kubernetes, Git",
    },
]


#the six big projects, they show up in this order
#line is the one sentence pitch and win is the bold result under it
#long, points and stack only show after you open the project
#keep the ids the same because every theme uses them to pick its drawing
#leave url empty if the code is private
PROJECTS = [
    {
        "id": "sidequest",
        "name": "SideQuest",
        "when": "December 2026",
        "kind": "Solo project",
        "line": "Friends race to earn the most side income in a year.",
        "win": "One codebase runs on the web and iOS.",
        "long": "You log a win, attach the receipt, and watch the podium move.",
        "points": [
            "One Expo and React Native codebase for the web and iOS",
            "On the web, receipts are read in the browser with Tesseract, so no image goes to an outside OCR service",
            "Row-level security rules in the Supabase schema limit each group’s records to its members",
        ],
        "stack": "TypeScript, React Native, Expo, Supabase, Postgres",
        "url": "https://github.com/some-kim/side-quester",
        "images": [
            {
                "file": "sidequest-podium.webp",
                "alt": "SideQuest home screen with five friends ranked on a podium",
            },
            {
                "file": "sidequest-over-time.webp",
                "alt": "SideQuest line chart of earnings over time",
            },
        ],
    },
    {
        "id": "promptforward",
        "name": "PromptForward",
        "when": "September 2026",
        "kind": "HackMIT team",
        "line": "A game that teaches you to write better AI image prompts.",
        "win": "I built its 40 problems and 80 hints.",
        "long": "You try to recreate a target picture in as few tries as you can, with a live estimate of the energy and CO2 each prompt uses.",
        "points": [
            "I built 40 problems across 8 prompting skills, with 80 hints",
            "I rewrote the answer keys until all 40 passed the AI grader",
            "I added a cache, so the same prompt always earns the same score and isn’t paid for twice",
        ],
        "stack": "Python, FastAPI, MongoDB, React, TypeScript, OpenAI API",
        "url": "https://github.com/some-kim/PromptForward",
        "images": [
            {
                "file": "promptforward.webp",
                "alt": "PromptForward home screen with a choice of Learn or Battle mode",
            }
        ],
    },
    {
        "id": "versetal",
        "name": "Versetal Chatbot",
        "when": "April 2026",
        "kind": "BU Spark client project",
        "line": "A chatbot that answers questions from thousands of support tickets.",
        "win": "I owned the Google Cloud side for a team of six.",
        "long": "Client staff ask in plain words, and it finds the tickets that matter. We refined it with the client’s tech leads.",
        "points": [
            "I designed the retrieval system with Vertex AI embeddings, Vector Search and Gemini",
            "I set up the cloud storage and BigQuery pipelines",
            "I added secure key management to protect client data",
        ],
        "stack": "GCP, Vertex AI, Gemini, BigQuery",
        "url": "",
        "images": [],
    },
    {
        "id": "loadbalancer",
        "name": "Load Balancing Simulator",
        "when": "October 2026",
        "kind": "Cloud computing course",
        "line": "What happens when one region gets too many requests?",
        "win": "My routing policy cut rejected requests from 173 to 0.",
        "long": "It shows how different ways of sharing out traffic hold up under pressure.",
        "points": [
            "My policy sends traffic elsewhere once a region is 90% full. In a 650-request test, it also cut average latency by 62%",
            "I showed that data just 2 seconds old made one common policy reject 33% of traffic",
            "I added a graceful way to drain a region, which removed all 15 failures that a sudden crash caused",
        ],
        "stack": "Python, FastAPI, React",
        "url": "https://github.com/ec528-fall26/load-balancing",
        "images": [],
    },
    {
        "id": "photosynthesizer",
        "name": "Photosynthesizer",
        "when": "April 2025",
        "kind": "Team project",
        "line": "Turns a photo of a flower into music.",
        "win": "Trained on 8,000+ photos of 102 species.",
        "long": "One neural network reads the flower’s visual features, and another uses them to write the music.",
        "points": [
            "We paired each species with MIDI files, so its looks shape a piece for several instruments",
            "A CNN classifies the image, and an LSTM writes the melody",
        ],
        "stack": "Python, PyTorch",
        "url": "https://github.com/some-kim/photosynthesizer",
        "images": [],
    },
    {
        "id": "seedlink",
        "name": "Seedlink",
        "when": "February 2025",
        "kind": "TreeHacks team of four",
        "line": "Finds an endangered plant that will grow where you live.",
        "win": "It uses local environmental data to match seeds to places.",
        "long": "You plant it, track its growth and earn rewards along the way.",
        "points": [
            "We used Mistral AI to match seeds with the right planting conditions",
            "Interactive maps and community tools help people restore native species",
        ],
        "stack": "React, Express, Mistral AI, Google Maps",
        "url": "https://github.com/vicksey/SeedLink",
        "images": [],
    },
]


#smaller projects that just get a line and a link
ALSO_BUILT = [
    {
        "name": "CareConnector",
        "text": "A health assistant that remembers your allergies",
        "url": "https://github.com/some-kim/HMack2025",
    },
    {
        "name": "Prosperity",
        "text": "A dashboard that shows you where your money goes",
        "url": "https://github.com/some-kim/HackMIT2025-Prosper",
    },
    {
        "name": "Terrabyte",
        "text": "A look at whether mining goes along with forest loss",
        "url": "https://github.com/some-kim/terabyte",
    },
]


#only shows on the back of the circuit board when you flip the work mode switch
HOBBIES = "If you couldn’t tell from the themes, I like video games, circuits, crochet and plants."
#the separate circuits page has no other themes so it needs its own version
HOBBIES_ALONE = "I like video games, circuits, crochet and plants."
