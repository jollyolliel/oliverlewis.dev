/* Project sheet content (the panel that opens when you click a project card).
   Plain data: edit it here, or in edit mode (index.html?edit with tools/edit_server.py running). */
window.PROJECTS = {
  "integrated": {
    "title": "IntegratED",
    "kind": "Platform",
    "year": "Ongoing",
    "lede": "A youth-to-youth learning platform where school students tutor young refugees, and nobody has to be able to read to take part.",
    "role": "I build it and run everything behind it: hosting, domains, email and keeping it up.",
    "stack": [
      "Python",
      "Flask",
      "Postgres",
      "Tailwind",
      "Cloud Run"
    ],
    "points": [
      "Run from ACS Athens: student volunteers tutor young refugees from The Home Project, and the platform is the shared space around each pair.",
      "Designed for learners who can’t read yet. Meaning comes from icons, pictures, colour and speech, in 13 languages including right-to-left.",
      "An adaptive placement test, a learning path, five calm minigames, and XP that unlocks avatar items.",
      "Teacher tools for matching, attendance and printable worksheets, plus an AI assistant that proposes changes but never acts on its own.",
      "Built for scale-to-zero on Cloud Run: the app and its database sleep when nobody is using them."
    ],
    "links": [
      {
        "label": "View on GitHub",
        "href": "https://github.com/jollyolliel/IntegratED",
        "cls": "sh-btn--gh",
        "gh": true
      },
      {
        "label": "Open the live app",
        "href": "https://integrated-484503328073.europe-west1.run.app/",
        "cls": "sh-btn--main"
      }
    ],
    "gallery": [
      {
        "mock": "integrated",
        "bg": "url('assets/img/bg-integrated.jpg')",
        "cap": "Teacher dashboard (illustration)"
      }
    ]
  },
  "gorillas": {
    "title": "Gorillas",
    "kind": "Game",
    "year": "2024",
    "lede": "My Python remake of the old QBasic game Gorillas.bas. Two gorillas, a city skyline, and a lot of bananas.",
    "role": "Solo project: game logic, physics and packaging.",
    "stack": [
      "Python"
    ],
    "points": [
      "Two gorillas stand on rooftops and take turns throwing bananas at each other.",
      "You set the angle and velocity with the keyboard, then let go. First to hit the other gorilla wins, and equal scores end in a tie.",
      "Packaged as a Mac app and a Windows .exe, with a version you can play in the browser on Replit."
    ],
    "links": [
      {
        "label": "View on GitHub",
        "href": "https://github.com/jollyolliel/Gorillas",
        "cls": "sh-btn--gh",
        "gh": true
      },
      {
        "label": "Download (Mac / Windows)",
        "href": "https://github.com/jollyolliel/Gorillas/releases",
        "cls": "sh-btn--main"
      }
    ],
    "gallery": [
      {
        "src": "assets/img/shots/gorillas.png",
        "alt": "Gorillas: two gorillas on a city skyline, mid-game",
        "bg": "url('assets/img/bg-gorillas.jpg')",
        "cap": "In game"
      }
    ]
  },
  "agent": {
    "title": "agent-monitor",
    "kind": "Tool",
    "year": "2026",
    "lede": "A pixel-art dashboard for your phone that shows what your Claude Code agents are doing. Prop it next to your keyboard and see who’s working, who’s done and who needs you.",
    "role": "Solo project: Rust server, tray app, hooks and the pixel-art web dashboard.",
    "stack": [
      "Rust",
      "HTML",
      "CSS",
      "JavaScript"
    ],
    "points": [
      "One ~630 KB Rust binary that sits in the Windows tray and uses about 2 MB of RAM.",
      "Claude Code hooks post every event to it, and the phone dashboard checks in once a second.",
      "Agents that need you come first and the edge of the screen glows. Finished cards turn green, then tidy themselves away.",
      "The pixel sky follows the clock: dots by day, an aurora around sunrise and sunset, stars at night."
    ],
    "links": [
      {
        "label": "View on GitHub",
        "href": "https://github.com/jollyolliel/agent-monitor",
        "cls": "sh-btn--gh",
        "gh": true
      },
      {
        "label": "Download",
        "href": "https://github.com/jollyolliel/agent-monitor/releases",
        "cls": "sh-btn--main"
      }
    ],
    "gallery": [
      {
        "src": "assets/img/shots/agent-four.png",
        "alt": "Four agents in a 2x2 grid: one needs an OK, one has a question, one is working, one is done",
        "bg": "url('assets/img/bg-agent.jpg')",
        "cap": "Four agents"
      },
      {
        "src": "assets/img/shots/agent-one.png",
        "alt": "One agent: its card on the left, the pixel mascot and a big clock on the right",
        "bg": "url('assets/img/bg-integrated.jpg')",
        "cap": "One agent"
      },
      {
        "src": "assets/img/shots/agent-dusk.png",
        "alt": "Two agents side by side over a pixel sunset sky",
        "bg": "url('assets/img/bg-gorillas.jpg')",
        "cap": "Sunset sky"
      },
      {
        "src": "assets/img/shots/agent-night.png",
        "alt": "Night mode: dark card, moon and stars",
        "bg": "url('assets/img/bg-alison.jpg')",
        "cap": "Night mode"
      }
    ]
  },
  "phone": {
    "title": "Phone app",
    "kind": "In the works",
    "year": "2026",
    "lede": "A phone app I’m building right now. It’s not ready to show yet, but it’s on its way.",
    "role": "Solo project",
    "status": "In progress",
    "stack": [],
    "points": [
      "The details are under wraps for now.",
      "Want to hear about it when it’s ready? Say hi and I’ll let you know."
    ],
    "links": [
      {
        "label": "Ask me about it",
        "href": "#contact",
        "cls": "sh-btn--main"
      }
    ],
    "gallery": [
      {
        "mock": "phone",
        "bg": "url('assets/img/bg-phone-dither.png')",
        "px": true
      }
    ]
  }
};
