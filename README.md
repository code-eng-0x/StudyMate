# StudyMate

**StudyMate** is a full-stack student web application designed to organize coursework, notes, and daily study workflows in a clean, distraction-free interface.

---

## Overview

Built with a modular architecture, StudyMate separates client and server concerns into dedicated `frontend/` and `backend/` workspaces. It pairs a Node.js/Express REST API with MongoDB Atlas for cloud data persistence and is configured for deployment on Render.

---

## Key Features

- **Distraction-Free Study Interface:** Clean, minimalist workspace built for focused academic work.
- **Modular Full-Stack Architecture:** Independent `frontend/` and `backend/` workspaces for maintainability and scalable deployment.
- **RESTful API & Security:** Environment-driven Express backend with CORS configuration and token-based authentication readiness.
- **Cloud Database Persistence:** Managed MongoDB Atlas integration for consistent data storage across environments.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | JavaScript / React (`frontend/`) |
| **Backend** | Node.js, Express (`@studymate/backend`) |
| **Database** | MongoDB Atlas |
| **Deployment** | Render (Web Service) |

---

## Project Structure

```text
StudyMate/
├── backend/
│   ├── src/
│   │   └── server.js       # Express server entry point & database connection
│   ├── .env                # Local environment variables (excluded from Git)
│   └── package.json        # Backend dependencies & scripts
├── frontend/
│   └── ...                 # Client application source files
└── README.md               # Project documentation
