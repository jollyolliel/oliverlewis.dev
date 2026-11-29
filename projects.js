/* Project sheet content (the panel that opens when you click a project card).
   Plain data: edit it here, or in edit mode (index.html?edit with tools/edit_server.py running). */
window.PROJECTS = {
  "integrated": {
    "title": "IntegratED",
    "kind": "Platform",
    "year": "2025–Ongoing",
    "lede": "A youth-to-youth learning platform where school volunteers and refugee learners bond and learn through social interaction.",
    "role": "I build and run everything behind it: hosting, updates, features and deployment.",
    "stack": [
      "Python",
      "Flask (JX)",
      "Postgres (Neon)",
      "Cloud Run",
      "PostHog",
      "ElevenLabs",
      "Gemini Agent Platform"
    ],
    "points": [
      "It runs from ACS Athens: student volunteers are paired with young refugee learners from The Home Project, and the platform is the shared space around each pair.",
      "It’s designed for learners who can’t read yet, so meaning comes from icons, pictures, colour and speech, in 13 languages including right-to-left ones.",
      "There’s an adaptive placement test, a learning path, calm minigames, and XP that unlocks avatar items.",
      "Teachers get tools for matching, attendance and printable worksheets, plus an AI assistant that proposes changes but never acts on its own."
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
    "lede": "My Python remake of the old QBasic game Gorillas.bas. Two gorillas, a city skyline, and precision. 99% human made.",
    "role": "Solo project: game logic, physics and packaging.",
    "stack": [
      "Python",
      "Pygame"
    ],
    "points": [
      "Two gorillas stand on rooftops and take turns throwing bananas at each other.",
      "You set the angle and velocity with the keyboard, then let go: first to hit the other gorilla wins.",
      "It’s packaged as a Mac app and a Windows .exe, with a version you can play in the browser on Replit."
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
    "lede": "A pixel-art dashboard for your phone that shows what your Claude Code agents are doing. I built it because I wanted to focus on other things while Claude Code was working, without missing the moment an agent needed me.",
    "role": "Solo project: Rust server, tray app, hooks and the pixel-art web dashboard.",
    "stack": [
      "Rust",
      "HTML",
      "CSS",
      "JavaScript"
    ],
    "points": [
      "Prop your phone next to the keyboard and you can see who’s working, who’s done and who needs you, without switching windows.",
      "It’s one ~630 KB Rust binary that sits in the Windows tray and uses about 2 MB of RAM. Claude Code hooks post every event to it, and the phone checks in once a second.",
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
      "The details are under wraps for now."
    ],
    "links": [],
    "gallery": [
      {
        "mock": "phone",
        "bg": "url('assets/img/bg-phone-dither.png')",
        "px": true
      }
    ]
  }
};
