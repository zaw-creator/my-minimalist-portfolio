// A project with a `slug` and a `caseStudy` also gets its own page at /work/<slug>.
const projects = [
  {
    slug: "pm25-next-day-replay",
    categories: ["Full Stack", "Machine Learning"],
    title: "PM2.5 Next-Day Replay: Bangkok air-quality forecasts on a map 🗺️",
    image: "/images/pm25-city.webp",
    description:
      "An AIT team project with Ahmad Jawid Fedayi (Computer Programming for Data Science and AI, 2026). A map of 12 Bangkok stations that replays next-day PM2.5 forecasts from January to June 2023 next to what was really measured, with 80% ranges, warnings above Thailand's 37.5 µg/m³ limit, and a broken-sensor simulation. Ahmad built the forecasting models and data pipeline; I built the web app (a layered FastAPI backend and a React + TypeScript + Leaflet frontend, with over 170 tests) and its deployment: one Docker image, shipped to AWS EC2 by GitHub Actions with automatic rollback. The live site was shut down in December 2026.",
    technologies: [
      "Python",
      "FastAPI",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Leaflet",
      "Docker",
      "Caddy",
      "GitHub Actions",
      "AWS EC2",
    ],
    caseStudy: {
      meta: ["AIT", "Computer Programming for Data Science and AI", "2026"],
      intro:
        "A web app that replays next-day PM2.5 forecasts for Bangkok on a map. Pick a past day and it shows what the model predicted for tomorrow at each of 12 monitoring stations, next to what was really measured. It covers January to June 2023: it is a replay for checking the forecasts against what happened, not a live forecast.",
      team: [
        { who: "Ahmad Jawid Fedayi", did: "Forecasting models and data pipeline" },
        { who: "Han Htoo Zaw (me)", did: "Web app and its deployment" },
      ],
      sections: [
        {
          heading: "Result",
          paragraphs: [
            "Grade: 10/10 (full marks) for the final project, AIT Computer Programming course (CP, Aug 2026).",
          ],
          quote: {
            label: "Instructor's feedback",
            // Word for word: don't edit the text.
            text: "Strong work, particularly on rigorous evaluation, sensor-failure analysis, and practical implementation. I appreciate your critical thinking and transparent discussion of negative results. I encourage you to extend the fault-tolerant forecasting approach to simultaneous sensor failures, as I believe this work has strong potential for journal publication.",
            by: "Chantri Polprasert, Course instructor, Asian Institute of Technology",
          },
        },
        {
          heading: "How it works",
          steps: [
            {
              title: "Pick a past day",
              text: "A date picker steps through January to June 2023. Every screen carries the notice \"Replay of past data, not a live forecast\", because the app replays history rather than predicting from today's data.",
            },
            {
              title: "Read the map",
              text: "The 12 Bangkok stations appear as circles coloured by level: green below 25 µg/m³, amber from 25 to 37.5, red above. A switch flips the map between Forecast (the model's prediction for tomorrow), Actual (what the sensor measured) and Miss (how far off the forecast was), and a list ranks the stations from highest to lowest.",
              figures: [
                {
                  src: "/images/pm25-city.webp",
                  alt: "Map of Bangkok with 12 coloured station circles, a ranked station list on the left, a Start here panel on the right, and the Forecast, Actual and Miss switch at the bottom left.",
                  caption: "The city view for 10 February 2023, on the Forecast layer.",
                },
              ],
            },
            {
              title: "Open a station",
              text: "Tapping a station opens its card: tomorrow's forecast, an 80% range around it, a warning if the forecast is above Thailand's daily limit of 37.5 µg/m³, and the value that was really measured the next day, so you can see at once whether the model got it right.",
              figures: [
                {
                  src: "/images/pm25-station.webp",
                  alt: "The map with the station card for Nonsi Witthaya School open on the right, showing tomorrow's forecast of 15.7 µg/m³ and tabs for yesterday's forecast, today's actual, tomorrow's forecast and tomorrow's actual.",
                  caption: "A station card. Its tabs step through yesterday's forecast for today, today's actual, tomorrow's forecast and tomorrow's actual.",
                },
              ],
            },
            {
              title: "Simulate a broken sensor",
              text: "A switch on the card pretends that station's sensor is down. The app hides its reading and a virtual sensor rebuilds it from the other stations, which the map links with dashed lines. In testing, this cut the forecast error from 9.5 to 6.2 µg/m³ and recovered 84% of the accuracy lost when a sensor goes down.",
              figures: [
                {
                  src: "/images/pm25-sensor-down.webp",
                  alt: "The map with the broken-sensor switch turned on for Nonsi Witthaya School: dashed lines run to the other stations, each labelled with today's reading, and the card lists those readings.",
                  caption: "Broken-sensor mode: the station's reading is rebuilt from today's readings at the other stations.",
                },
                {
                  src: "/images/pm25-sensor-outage-chart.webp",
                  alt: "Bar chart of mean absolute error for eight approaches when the target sensor is down. With the sensor working the error is 5.5; weather and calendar only give 9.5; the virtual sensor with the normal model gives 6.2.",
                  caption: "How much each approach recovers when a sensor is down, on all test days and on severe-episode days. Chart by Ahmad Jawid Fedayi.",
                  light: true,
                },
              ],
            },
            {
              title: "Check the model",
              text: "An About the model panel shows the model's test scores and credits the data sources.",
            },
          ],
        },
        {
          heading: "The model (Ahmad's part)",
          paragraphs: [
            "Ahmad built the data pipeline and the forecasting models. The final model is a Lasso regression with an average error of 5.55 µg/m³, against 5.78 for the simplest guess, \"tomorrow = today\". He also built the virtual sensor, the 80% ranges and the warnings that the app shows.",
          ],
        },
        {
          heading: "My part: the web app",
          bullets: [
            "A FastAPI backend in four layers. A layer test reads each file's imports and fails the build if a layer reaches into one it shouldn't, for example if the API code imports the model libraries.",
            "Rate limiting on the API, and private request logs: each line records only the route, status and response time, with no IP addresses or query strings.",
            "A React, TypeScript, Tailwind CSS and Leaflet frontend laid out for both phone and laptop. On a phone, the map, the layer switch and the station card stack in one column.",
            "Over 50 backend tests and over 120 frontend tests.",
          ],
          figures: [
            {
              src: "/images/pm25-mobile.webp",
              alt: "The app on a phone: the title and About the model buttons, the date picker, the map with the broken-sensor lines, the Forecast, Actual and Miss switch, the replay notice and the legend, stacked in one column.",
              caption: "The phone layout.",
              narrow: true,
            },
          ],
        },
        {
          heading: "Deployment",
          paragraphs: [
            "The app shipped as one Docker image behind Caddy on AWS EC2. A GitHub Actions pipeline tested each change, deployed it to the server and rolled back automatically if a release failed. The live site was shut down on 10 December 2026.",
          ],
        },
      ],
    },
  },

  {
    categories: ["Machine Learning"],
    title: "Predicting Car Price — ML Model Comparison + Deployment 🚘",
    image: "/images/carprice.png",
    description:
      "An AIT Machine Learning course project predicting used-car prices from ~8,100 listings. Cleaned and explored the data, then compared Linear Regression, Decision Tree, and Random Forest models (Random Forest won, R² 0.975), wrapped in a Dash web app for instant price estimates. For the follow-up assignment, built a linear regression model entirely from scratch — hand-coded gradient descent with Ridge/Lasso variants and momentum, tuned via a 144-run MLflow-tracked grid search (R² ≈ 0.92) — and deployed it as a second page on the same app, plus standalone via Docker and Traefik on AIT's own ml-brain server.",
    technologies: [
      "Python",
      "Pandas",
      "scikit-learn",
      "Dash",
      "MLflow",
      "Docker",
      "Traefik",
    ],
    liveDemo: "https://chaky-car-price-predictor.onrender.com/",
    repo: "https://github.com/zaw-creator/A1_predicting_car_price"
  },

  {
    categories: ["3D"],
    title: "Three.js Room Portfolio 🛏️",
    image: "/images/room.png",
    description:
      "An interactive 3D portfolio showcasing a cozy isometric room built with Three.js and React. Users can explore the room environment where each object (like a laptop, bookshelf, or light) reveals different parts of the developer's work, skills, or contact links. The experience includes smooth animations, lighting effects, and clickable elements using raycasting.",
    technologies: [
      "Three.js",
      "React",
      "React Three Fiber",
      "Blender (3D Modeling)",
      "GSAP",
      "JavaScript",
      "Framer Motion"
    ],
    liveDemo: "https://portfolio-room-flax.vercel.app/",
    repo: "https://github.com/zaw-creator/my-portfolio-room"
  },

  {
    categories: ["3D"],
    title: "Christmas Tree for Everyone 🎄",
    image: "/images/tree.png",
    description:
      "A heartfelt 3D experience built with Three.js and React, centered around a beautifully rendered Christmas tree surrounded by snowfall and festive visuals. Inspired by the desire for unity and peace during conflict, this project sends a universal message of hope, love, and togetherness—regardless of background or belief.",
    technologies: [
      "Three.js",
      "React",
      "GSAP",
      "React Three Fiber",
      "JavaScript",
      "3D Modeling(Blender)",
      "Leva (GUI Controls)"
    ],
    liveDemo: "https://christmas-project-nine.vercel.app/",
    repo: "https://github.com/zaw-creator/christmas-project"
  },

  {
    categories: ["Full Stack", "Freelance"],
    image: "/images/patient.png",
    title: "Patient Record Holder 🏥",
    description:
      "A full-stack medical record management system built with the MERN stack. Features include a secure dashboard for managing patient profiles, form-based data entry with validation, and a clean UI powered by Material UI. Designed for efficiency, accessibility, and scalability in clinical environments.",
    technologies: [
      "MongoDB",
      "ExpressJS",
      "ReactJS",
      "NodeJS",
      "React Hook Form",
      "Material UI",
      "Axios",
      "Mongoose"
    ],
    liveDemo: "https://your-live-demo-link.com",
    repo: "https://github.com/zaw-creator/patientrecord"
  },

  {
    categories: ["Full Stack", "Freelance"],
    image: "/images/driftland.png",
    title: "DRIFTLAND — Driver Registration System 🏎️",
    description:
      "A full-stack MERN application for managing driver registrations at motorsport events in Myanmar. Features a four-step registration flow (personal details, vehicle info, event selection, safety acknowledgment), passwordless magic-link authentication via email, QR code generation for event check-in, and an admin panel for approvals. Supports both Drift and Time Attack event categories with bracket-style competition tracking.",
    technologies: [
      "Next.js",
      "React",
      "Express",
      "MongoDB",
      "Mongoose",
      "Nodemailer",
      "QRCode",
      "Multer",
      "CSS Modules"
    ],
    liveDemo: "https://nyokidrift.vercel.app",
    repo: "https://github.com/zaw-creator/DRIFTLAND"
  },

  {
    categories: ["Full Stack", "Freelance"],
    title: "AUTOCULT — Yangon Nation Car Community 🚗",
    description:
      "A freelance car community platform for Yangon Nation, scoped as the first of a five-phase roadmap. Phase 1 covers member registration, laying the groundwork for a full community platform for car enthusiasts.",
    technologies: [
      "ReactJS",
      "NodeJS",
      "Express",
      "MongoDB",
      "Mongoose",
    ],
  },

  {
    categories: ["Full Stack", "Freelance"],
    title: "Let Pan Pwint — Charity Website Renovation 🌸",
    description:
      "A website renovation for Let Pan Pwint, a UK-based Myanmar relief organisation. Features an interactive 3D globe with city markers built in Three.js, a public site, a member-exclusive area with a game-style join mechanic, and an admin portal, all in the organisation's crimson-and-rose branding.",
    technologies: [
      "ReactJS",
      "Three.js",
      "NodeJS",
      "Express",
      "MongoDB",
    ],
  },

  {
    categories: ["Freelance"],
    title: "Freelance Project - Portfolio Website 🎨",
    image: "/images/will.png",
    description:
      "A personal portfolio website showcasing my client's skills, projects, and experience. Built with a modern tech stack, this website features a responsive design, smooth animations, and a user-friendly interface.",
    technologies: [
      "ReactJS",
      "NodeJS",
      "Material UI",
      "Spline",
    ],
    liveDemo: "https://will-portfolio-olive.vercel.app/",
    repo: "https://github.com/zaw-creator/will-portfolio-project"
  }
];

export default projects;
