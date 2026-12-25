# ProjectSphere

### A Unified Web Platform for Capstone & Thesis Management

\<p align="center">   \<strong>Plan • Collaborate • Track • Submit\</strong> \</p>

\<p align="center">   A centralized academic project management platform connecting students, supervisors, and administrators throughout the capstone and thesis lifecycle. \</p>

\<p align="center">   \<a href="[https://projectsphere-frontend.vercel.app/](https://projectsphere-frontend.vercel.app/)">\<strong>Live Application\</strong>\</a> •   \<a href="[https://projectsphere-39m1.onrender.com/docs](https://projectsphere-39m1.onrender.com/docs)">\<strong>API Documentation\</strong>\</a> •   \<a href="[https://github.com/Sadik-Hasan1/capstone-thesis-management-system](https://github.com/Sadik-Hasan1/capstone-thesis-management-system)">\<strong>Source Code\</strong>\</a> \</p>

\<p align="center">   \<img src="[https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black](https://img.shields.io/badge/React-19-61DAFB?logo=react\&logoColor=black)" alt="React 19" />   \<img src="[https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript\&logoColor=white)" alt="TypeScript" />   \<img src="[https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white](https://img.shields.io/badge/Vite-8-646CFF?logo=vite\&logoColor=white)" alt="Vite" />   \<img src="[https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white](https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter\&logoColor=white)" alt="React Router" />   \<img src="[https://img.shields.io/badge/Deployment-Vercel-black?logo=vercel](https://img.shields.io/badge/Deployment-Vercel-black?logo=vercel)" alt="Vercel" />   \<img src="[https://img.shields.io/badge/Backend-REST_API-009688](https://img.shields.io/badge/Backend-REST_API-009688)" alt="REST API" /> \</p>

---

## Table of Contents

\<details open>
\<summary>\<strong>Explore ProjectSphere Documentation\</strong>\</summary>

- [1. Introduction](#1-introduction)
- [2. Problem Statement](#2-problem-statement)
- [3. Project Objectives](#3-project-objectives)
- [4. Project Scope](#4-project-scope)
- [5. Key Features](#5-key-features)
- [6. User Roles and Permissions](#6-user-roles-and-permissions)
- [7. Functional Modules](#7-functional-modules)
- [8. System Architecture](#8-system-architecture)
- [9. Application Workflows](#9-application-workflows)
- [10. Authentication and Access Control](#10-authentication-and-access-control)
- [11. Frontend Architecture](#11-frontend-architecture)
- [12. Technology Stack](#12-technology-stack)
- [13. API Integration](#13-api-integration)
- [14. User Interface and Experience](#14-user-interface-and-experience)
- [15. Installation and Setup](#15-installation-and-setup)
- [16. Environment Configuration](#16-environment-configuration)
- [17. Available Scripts](#17-available-scripts)
- [18. Deployment Architecture](#18-deployment-architecture)
- [19. Testing and Quality Considerations](#19-testing-and-quality-considerations)
- [20. Security Considerations](#20-security-considerations)
- [21. Project Limitations](#21-project-limitations)
- [22. Future Enhancements](#22-future-enhancements)
- [23. Project Structure](#23-project-structure)
- [24. Team Contributions](#24-team-contributions)
- [25. Academic Information](#25-academic-information)
- [26. Acknowledgements](#26-acknowledgements)

\</details>

---

# 1. Introduction

ProjectSphere is a web-based Capstone and Thesis Management System developed to organize and streamline academic project activities within a university environment.

Capstone projects and undergraduate theses involve several interconnected activities, including student group formation, supervisor selection, research proposal submission, task distribution, progress monitoring, academic communication, and final thesis preparation.

When these activities are managed through disconnected tools or manual processes, students and supervisors may face difficulties maintaining organized records, tracking deadlines, and coordinating their work.

ProjectSphere introduces a centralized digital workspace where the major participants of an academic project can access relevant information and perform their responsibilities through role-specific dashboards.

The application is designed around three primary user roles:

- **Students:** Manage groups, submit supervisor preferences, work on research proposals, and complete assigned tasks.
- **Supervisors:** Access assigned groups, organize academic tasks, and coordinate project activities.
- **Administrators:** Manage students, supervisors, groups, semesters, and thesis-related oversight.

The system uses a React-based frontend connected to a separately deployed REST API backend.

# 2. Problem Statement

Traditional academic project management can become difficult when multiple student groups, supervisors, and administrative activities must be coordinated simultaneously.

Common challenges include:

| Problem                  | Description                                                          | ProjectSphere Approach                                                   |
| ------------------------ | -------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Fragmented communication | Academic discussions happen across multiple platforms.               | Group-based communication workspace.                                     |
| Group organization       | Creating and maintaining student groups can be difficult.            | Centralized group management.                                            |
| Supervisor allocation    | Supervisor preferences and assignment require coordination.          | Supervisor preference submission and administrative allocation workflow. |
| Proposal management      | Research topics and proposal documents need organized handling.      | Proposal submission and status-related information.                      |
| Deadline management      | Students may lose track of assigned work.                            | Task management with deadlines.                                          |
| Progress visibility      | Academic activities may be difficult to monitor.                     | Dashboard-based project information.                                     |
| Administrative workload  | Managing students, supervisors, and groups manually requires effort. | Dedicated administrative modules.                                        |

ProjectSphere aims to address these challenges through a unified academic management platform.

# 3. Project Objectives

## Primary Objectives

1. Develop a centralized web-based capstone and thesis management platform.
2. Implement role-based access for students, supervisors, and administrators.
3. Provide structured student group management.
4. Support supervisor preference submission.
5. Facilitate academic research proposal submission.
6. Provide task creation and submission workflows.
7. Improve communication between project participants.
8. Organize academic project information through dedicated dashboards.
9. Provide an accessible and consistent user interface.
10. Integrate the frontend with backend REST API services.

## Technical Objectives

- Develop reusable React components.
- Use TypeScript for structured frontend development.
- Implement client-side navigation using React Router.
- Integrate backend services through HTTP requests.
- Manage authentication state and role-based dashboard rendering.
- Handle API loading, error, and success states.
- Build a responsive and maintainable frontend architecture.
- Deploy the frontend through a production hosting platform.

# 4. Project Scope

ProjectSphere focuses on the digital management of academic capstone and thesis activities.

### Included in the Current Frontend

- User registration and authentication interfaces.
- Email verification and password management workflows.
- Role-specific dashboards.
- Student group management.
- Supervisor preference submission.
- Research proposal submission.
- Academic task management.
- Task evidence submission.
- Group communication interface.
- Student progress and thesis-related sections.
- Administrative management interfaces.
- Profile and theme settings.

### System Boundaries

The project is divided into two major application layers:

1. **Frontend:** User interface, client-side navigation, state management, validation, and API communication.
2. **Backend:** REST API services, server-side processing, authorization, and data persistence.

The frontend repository does not contain the complete backend implementation or database schema.

# 5. Key Features

## 5.1 Authentication and Account Management

The application provides authentication-related interfaces and API integration.

Features include:

- User registration.
- Login using email and password.
- Email verification.
- Resending verification codes.
- Forgot password workflow.
- Password reset through token-based links.
- Password setup through invitation links.
- Retrieving authenticated user profiles.
- Role-based dashboard rendering.
- Sign-out functionality.

## 5.2 Student Group Management

Students can access group-related functionality through the student dashboard.

Available frontend operations include:

- Creating a group.
- Joining an existing group using a join code.
- Viewing group information.
- Viewing group members.
- Updating group names.
- Regenerating group join codes.
- Locking groups.
- Leaving groups.

The group interface uses structured group and member data returned by the backend API.

## 5.3 Supervisor Preference Management

Students can submit supervisor preferences as part of the academic allocation workflow.

The frontend includes functionality for:

- Retrieving supervisor information.
- Selecting a research interest area.
- Submitting supervisor preferences.
- Managing preference-related information.

The final supervisor allocation is handled through the administrative/backend workflow.

## 5.4 Research Proposal Management

ProjectSphere includes a research proposal module.

Frontend capabilities include:

- Submitting proposal titles.
- Uploading proposal-related files.
- Retrieving the current user's proposal information.
- Displaying proposal status and related information.
- Showing feedback and resubmission-related fields when provided by the backend.

The proposal interface is designed to keep research submission information organized.

## 5.5 Academic Task Management

Supervisors can create academic tasks for assigned groups.

Task creation includes:

- Selecting an assigned group.
- Entering a task title.
- Providing a task description.
- Setting a deadline.
- Attaching an optional reference file.

Students can:

- View assigned tasks.
- Review task descriptions.
- Check deadlines.
- Expand a task submission interface.
- Submit a file.
- Provide a GitHub URL.
- Add submission notes.

## 5.6 Group Communication

The group chat interface supports communication between group participants and supervisors.

Implemented frontend capabilities include:

- Loading group messages.
- Displaying sender information.
- Displaying message timestamps.
- Sending text messages.
- Attaching files.
- Opening available attachments.
- Refreshing the message list.

The current frontend uses request-based message loading and manual refresh; it should not be described as WebSocket-based real-time messaging.

## 5.7 Student Progress and Thesis Workspace

The student dashboard includes separate project-related sections, such as:

- Project journey.
- Progress information.
- Evidence.
- Final submission.
- Thesis repository.
- Proposal overview.
- Upcoming deadlines.
- Pending tasks.

These sections provide a structured workspace for managing academic project activities.

## 5.8 Administrative Management

The administrative dashboard contains dedicated navigation areas for:

- Overview.
- Supervisor management.
- Student management.
- Group management.
- Semester management.
- Thesis oversight.

The overview retrieves administrative counts for supervisors, students, groups, and semesters through backend API requests.

---

# 6. User Roles and Permissions

ProjectSphere follows a role-oriented application structure.

| Application Area         | Student |    Supervisor   |           Admin          |
| ------------------------ | :-----: | :-------------: | :----------------------: |
| Personal dashboard       |    ✓    |        ✓        |             ✓            |
| Profile access           |    ✓    |        ✓        |             ✓            |
| Group creation/joining   |    ✓    |        —        |             —            |
| Group management         |    ✓    | Assigned groups |             ✓            |
| Supervisor preferences   |    ✓    |        —        | Administrative oversight |
| Proposal submission      |    ✓    |        —        |     Thesis oversight     |
| Assigned task viewing    |    ✓    |        —        |             —            |
| Task creation            |    —    |        ✓        |             —            |
| Task evidence submission |    ✓    |        —        |             —            |
| Group communication      |    ✓    |        ✓        |             —            |
| Student management       |    —    |        —        |             ✓            |
| Supervisor management    |    —    |        —        |             ✓            |
| Semester management      |    —    |        —        |             ✓            |
| Thesis oversight         |    —    |        —        |             ✓            |

*This table represents the intended application responsibilities and visible frontend modules. Actual permissions are enforced by the backend and may differ by endpoint.*

# 7. Functional Modules

| Module                | Main Responsibility                                  |
| --------------------- | ---------------------------------------------------- |
| Authentication Module | Account access and authentication workflows          |
| Profile Module        | User profile information                             |
| Group Module          | Group creation, joining, and management              |
| Supervisor Module     | Supervisor information and preference submission     |
| Proposal Module       | Research proposal submission and retrieval           |
| Task Module           | Academic task creation and submission                |
| Communication Module  | Group messaging and attachments                      |
| Progress Module       | Student project progress interface                   |
| Thesis Module         | Thesis-related workspace and repository              |
| Administration Module | Academic user, group, semester, and thesis oversight |

---

# 8. System Architecture

ProjectSphere uses a separated frontend and backend architecture.

## 8.1 High-Level Architecture

```mermaid
flowchart TB
    U[Application Users]

    U --> S[Student]
    U --> V[Supervisor]
    U --> A[Administrator]

    S --> FE
    V --> FE
    A --> FE

    subgraph FRONTEND["Frontend Application - React + TypeScript"]
        FE[ProjectSphere Web Interface]
        AUTH[Authentication]
        DASH[Role-Based Dashboards]
        GROUP[Group Management]
        PROP[Proposal Management]
        TASK[Task Management]
        CHAT[Group Communication]

        FE --> AUTH
        FE --> DASH
        DASH --> GROUP
        DASH --> PROP
        DASH --> TASK
        DASH --> CHAT
    end

    FE --> HTTP[HTTP / Fetch API]

    subgraph BACKEND["Backend Application - REST API"]
        HTTP --> API[Backend API]
        API --> BA[Authentication Services]
        API --> BG[Group Services]
        API --> BP[Proposal Services]
        API --> BT[Task Services]
    end

    API --> DATA[(Data Persistence Layer)]
```

The diagram illustrates the logical application architecture. Backend internal services and database implementation are represented conceptually because their source code is maintained separately.

## 8.2 Frontend–Backend Communication

```mermaid
sequenceDiagram
    actor User
    participant UI as React Frontend
    participant API as REST API Backend

    User->>UI: Perform an application action
    UI->>UI: Validate input
    UI->>API: Send HTTP request
    API->>API: Process request
    API-->>UI: Return JSON response
    UI->>UI: Update application state
    UI-->>User: Display result
```

## 8.3 Application Layers

| Layer                 | Responsibility                                 |
| --------------------- | ---------------------------------------------- |
| Presentation Layer    | React pages, components, forms, and dashboards |
| Navigation Layer      | Route and view transitions                     |
| Application Logic     | UI state, validation, and event handling       |
| API Integration Layer | HTTP requests and response handling            |
| Backend Layer         | Server-side operations and business logic      |
| Persistence Layer     | Backend-managed data storage                   |

---

# 9. Application Workflows

## 9.1 Authentication Workflow

```mermaid
flowchart TD
    A([Start]) --> B[Open ProjectSphere]
    B --> C[Enter Email and Password]
    C --> D[Submit Login Form]
    D --> E[POST /auth/login]
    E --> F{Login Successful?}

    F -->|No| G[Display Error Message]
    G --> C

    F -->|Yes| H[Receive Access Token]
    H --> I[Retrieve User Profile]
    I --> J{Identify User Role}

    J -->|Student| K[Student Dashboard]
    J -->|Supervisor| L[Supervisor Dashboard]
    J -->|Admin| M[Admin Dashboard]
```

## 9.2 Student Group Workflow

```mermaid
flowchart TD
    A([Student Dashboard]) --> B[Open My Group]
    B --> C{Existing Group?}

    C -->|No| D[Create Group]
    C -->|Yes| E[View Group Information]

    D --> F[Group Created]
    F --> E

    E --> G[Manage Group]
    G --> H[Update Group Name]
    G --> I[Regenerate Join Code]
    G --> J[Lock Group]
    G --> K[Leave Group]
```

## 9.3 Supervisor Preference Workflow

```mermaid
flowchart TD
    A([Student]) --> B[Open Supervisor Preference]
    B --> C[Select Research Interest]
    C --> D[Choose Supervisor Preferences]
    D --> E[Submit Preferences]
    E --> F[Backend Processing]
    F --> G[Administrative Allocation Workflow]
    G --> H([Supervisor Assignment])
```

## 9.4 Academic Task Workflow

```mermaid
flowchart TD
    A([Supervisor]) --> B[Open Assigned Groups]
    B --> C[Select Group]
    C --> D[Create Task]
    D --> E[Set Title and Description]
    E --> F[Set Deadline]
    F --> G[Optional Reference File]
    G --> H[Submit Task]
    H --> I[Task Available to Student]

    I --> J([Student])
    J --> K[Review Task]
    K --> L[Submit Evidence]
    L --> M[File / GitHub URL / Notes]
    M --> N[Backend Receives Submission]
```

## 9.5 Proposal Submission Workflow

```mermaid
flowchart TD
    A([Student]) --> B[Open Proposal Module]
    B --> C[Enter Proposal Title]
    C --> D[Select Proposal Files]
    D --> E[Submit Proposal]
    E --> F[POST /proposals/submit]
    F --> G[Backend Processes Submission]
    G --> H[Retrieve Proposal Information]
    H --> I[Display Available Proposal Status]
```

---

# 10. Authentication and Access Control

The frontend uses an access-token-based authentication flow.

After a successful login:

1. The frontend sends the login credentials to the backend.
2. The backend returns an access token.
3. The frontend retrieves the authenticated user's profile.
4. The application identifies the user's role.
5. The appropriate dashboard is rendered.

### Authentication API Integration

| Operation           | HTTP Method | Endpoint                    |
| ------------------- | ----------- | --------------------------- |
| Login               | POST        | `/auth/login`               |
| Registration        | POST        | `/auth/register`            |
| Email verification  | POST        | `/auth/verify-email`        |
| Resend verification | POST        | `/auth/resend-verification` |
| Forgot password     | POST        | `/auth/forgot-password`     |
| Reset password      | POST        | `/auth/reset-password`      |
| Set password        | POST        | `/auth/set-password`        |
| Retrieve profile    | GET         | `/settings/profile`         |

Protected requests use the authorization header:

```http
Authorization: Bearer <access_token>
```

The backend is responsible for validating credentials, tokens, and permissions.

---

# 11. Frontend Architecture

The frontend is developed using React and TypeScript with a component-based structure.

## 11.1 Component-Based Design

The application separates major dashboard areas into dedicated components.

Examples:

- `StudentDashboard`
- `SupervisorDashboard`
- `AdminDashboard`
- `StudentTasks`
- `SupervisorTasks`
- `GroupChatPanel`
- `StudentSettings`
- `StudentEvidence`
- `StudentFinalSubmission`
- `StudentThesisRepository`

This separation improves maintainability and allows individual modules to evolve independently.

## 11.2 API Service Organization

The `src/lib/` directory contains reusable API integration logic.

| File           | Responsibility                              |
| -------------- | ------------------------------------------- |
| `auth.ts`      | Authentication and profile-related requests |
| `groups.ts`    | Group-related operations                    |
| `proposals.ts` | Proposal submission and retrieval           |

Other modules use their respective API integration logic where appropriate.

## 11.3 State Management

The frontend uses React hooks for local component state and lifecycle management.

Examples include:

- `useState` for form values, selected pages, messages, and loading states.
- `useEffect` for data fetching and synchronization.
- `useRef` for DOM references and interaction handling.

## 11.4 Role-Based Dashboard Rendering

```mermaid
flowchart TD
    A[Application Starts] --> B[User Login]
    B --> C[Retrieve Access Token]
    C --> D[Fetch User Profile]
    D --> E{Profile Role}

    E -->|student| S[StudentDashboard]
    E -->|supervisor| V[SupervisorDashboard]
    E -->|admin| AD[AdminDashboard]
```

---

# 12. Technology Stack

## Frontend Technologies

| Technology         | Usage                                    |
| ------------------ | ---------------------------------------- |
| React 19           | Component-based user interface           |
| TypeScript         | Static typing                            |
| Vite 8             | Development and production build tooling |
| React Router DOM 7 | Client-side routing                      |
| CSS                | Interface styling                        |
| CSS Modules        | Component-scoped styling                 |
| Fetch API          | REST API communication                   |
| Jaro Font          | Application typography                   |

## Development Tools

| Tool    | Usage                    |
| ------- | ------------------------ |
| Git     | Version control          |
| GitHub  | Source code hosting      |
| VS Code | Development environment  |
| npm     | Package management       |
| ESLint  | Code quality and linting |
| Vercel  | Frontend deployment      |
| Render  | Backend hosting          |

## Backend Integration

The frontend connects to a separately hosted backend through REST API endpoints.

Backend API documentation:

[https://projectsphere-39m1.onrender.com/docs](https://projectsphere-39m1.onrender.com/docs)

---

# 13. API Integration

The application communicates with the backend using HTTP requests.

## 13.1 API Endpoint Reference

The following endpoints are referenced by the current frontend implementation.

| Feature                 | Method | Endpoint                         |
| ----------------------- | ------ | -------------------------------- |
| Login                   | POST   | `/auth/login`                    |
| Registration            | POST   | `/auth/register`                 |
| Email verification      | POST   | `/auth/verify-email`             |
| Resend verification     | POST   | `/auth/resend-verification`      |
| Forgot password         | POST   | `/auth/forgot-password`          |
| Reset password          | POST   | `/auth/reset-password`           |
| Set password            | POST   | `/auth/set-password`             |
| User profile            | GET    | `/settings/profile`              |
| Current group           | GET    | `/groups/me`                     |
| Create group            | POST   | `/groups/create`                 |
| Join group              | POST   | `/groups/join`                   |
| Supervisor preferences  | POST   | `/groups/supervisor-preferences` |
| Submit proposal         | POST   | `/proposals/submit`              |
| Retrieve proposal       | GET    | `/proposals/mine`                |
| Assigned groups         | GET    | `/supervisors/me/groups`         |
| Group tasks             | GET    | `/groups/{group_id}/tasks`       |
| Create group task       | POST   | `/groups/{group_id}/tasks`       |
| Submit task evidence    | POST   | `/tasks/{task_id}/submit`        |
| Retrieve group messages | GET    | `/groups/{group_id}/messages`    |
| Send group message      | POST   | `/groups/{group_id}/messages`    |

Additional administrative requests include:

- `/admin/supervisors`
- `/admin/students`
- `/admin/groups`
- `/admin/semesters`

For the complete API contract, request schemas, response models, and additional endpoints, refer to the backend's OpenAPI documentation.

**API Documentation:** [https://projectsphere-39m1.onrender.com/docs](https://projectsphere-39m1.onrender.com/docs)

## 13.2 API Request Lifecycle

1. A user performs an action through the interface.
2. The frontend validates required input.
3. The relevant API function or component sends an HTTP request.
4. The request includes the necessary authentication information.
5. The backend processes the request.
6. The frontend handles the response.
7. The interface updates based on the result.

---

# 14. User Interface and Experience

ProjectSphere emphasizes a structured and accessible user experience.

### Interface Characteristics

- Role-specific dashboards.
- Consistent application branding.
- Dark and light theme support.
- Structured navigation.
- Reusable interface components.
- Form-based data entry.
- Loading and error feedback.
- Responsive layout considerations.
- Clear task and deadline presentation.

### Theme Support

The application supports two visual modes:

| Theme      | Description                                  |
| ---------- | -------------------------------------------- |
| Dark Mode  | Dark interface for reduced screen brightness |
| Light Mode | Light interface for a brighter appearance    |

The selected theme is stored in browser local storage.

### Interaction Design

The frontend uses interactive forms, buttons, navigation elements, expandable task sections, dialogs, and message interfaces to make academic workflows easier to navigate.

---

# 15. Installation and Setup

Follow these instructions to run the frontend locally.

## Prerequisites

Install the following:

- Node.js
- npm
- Git
- A code editor such as Visual Studio Code

## Step 1 — Clone the Repository

```bash
git clone https://github.com/Sadik-Hasan1/capstone-thesis-management-system.git
```

## Step 2 — Navigate to the Project

```bash
cd capstone-thesis-management-system
```

## Step 3 — Install Dependencies

```bash
npm install
```

## Step 4 — Configure Environment Variables

Create a `.env` file in the project root.

```env
VITE_API_BASE_URL=https://projectsphere-39m1.onrender.com/
```

## Step 5 — Start Development Server

```bash
npm run dev
```

The development server normally runs at:

```text
http://localhost:5173
```

## Step 6 — Build for Production

```bash
npm run build
```

## Step 7 — Preview Production Build

```bash
npm run preview
```

---

# 16. Environment Configuration

The frontend uses Vite environment variables to configure backend communication.

| Variable            | Required | Description          |
| ------------------- | -------- | -------------------- |
| `VITE_API_BASE_URL` | Yes      | Backend API base URL |

Example:

```env
VITE_API_BASE_URL=https://projectsphere-39m1.onrender.com/
```

### Important Notes

- Environment variables prefixed with `VITE_` are exposed to frontend code.
- Never store private backend secrets in frontend environment variables.
- Do not commit sensitive credentials to the repository.
- Restart the development server after modifying `.env`.

---

# 17. Available Scripts

The project provides the following npm scripts:

| Command           | Description                                                |
| ----------------- | ---------------------------------------------------------- |
| `npm run dev`     | Starts the Vite development server                         |
| `npm run build`   | Runs TypeScript build checks and creates production assets |
| `npm run lint`    | Runs ESLint                                                |
| `npm run preview` | Previews the production build locally                      |

---

# 18. Deployment Architecture

ProjectSphere uses separate hosting environments for the frontend and backend.

```mermaid
flowchart TB
    USER[User Browser]

    subgraph FRONTEND_HOST["Frontend Hosting"]
        VERCEL[Vercel]
        APP[ProjectSphere React Application]
        VERCEL --> APP
    end

    subgraph BACKEND_HOST["Backend Hosting"]
        RENDER[Render]
        API[REST API Application]
        RENDER --> API
    end

    USER --> VERCEL
    APP -->|HTTPS Requests| RENDER
    API -->|JSON Responses| APP
```

## Deployment Information

| Component         | Platform | Address                                                                                                                                |
| ----------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend          | Vercel   | [https://projectsphere-frontend.vercel.app/](https://projectsphere-frontend.vercel.app/)                                               |
| Backend           | Render   | [https://projectsphere-39m1.onrender.com/](https://projectsphere-39m1.onrender.com/)                                                   |
| API Documentation | Render   | [https://projectsphere-39m1.onrender.com/docs](https://projectsphere-39m1.onrender.com/docs)                                           |
| Source Code       | GitHub   | [https://github.com/Sadik-Hasan1/capstone-thesis-management-system](https://github.com/Sadik-Hasan1/capstone-thesis-management-system) |

The frontend is configured to communicate with the backend through `VITE_API_BASE_URL`.

---

# 19. Testing and Quality Considerations

The frontend is structured with maintainability and error handling in mind.

### Quality Practices

- TypeScript type definitions.
- Component-based architecture.
- Input validation.
- API response validation in selected modules.
- Loading-state handling.
- Error-state handling.
- Protected request headers.
- ESLint-based code checks.
- Production build validation.

### Suggested Verification Checklist

- [ ] Verify registration and email verification.
- [ ] Verify login for each user role.
- [ ] Verify group creation and joining.
- [ ] Verify supervisor preference submission.
- [ ] Verify proposal submission.
- [ ] Verify task creation.
- [ ] Verify task evidence submission.
- [ ] Verify group messaging and attachments.
- [ ] Verify administrative modules.
- [ ] Verify dark and light themes.
- [ ] Verify responsive layouts.
- [ ] Verify production deployment.

Only mark a test as completed after it has actually been performed.

---

# 20. Security Considerations

Security is an important consideration in an academic management platform.

The frontend follows several security-conscious practices:

- Uses HTTPS production URLs.
- Sends access tokens through authorization headers.
- Avoids embedding private backend secrets in frontend code.
- Validates selected API response structures.
- Uses controlled form inputs.
- Handles invalid or unsuccessful API responses.
- Restricts attachment URLs to HTTP or HTTPS protocols in the group chat interface.

### Backend Security Responsibilities

The backend must enforce:

- Password hashing.
- Authentication token validation.
- Role-based authorization.
- Input validation.
- File upload validation.
- Access restrictions for group and academic records.
- Secure handling of sensitive information.

Frontend role-based rendering alone is not a security boundary.

---

# 21. Project Limitations

The current frontend repository has a defined scope.

- Backend source code is maintained separately.
- The database schema is not included in this frontend repository.
- Backend security implementation cannot be fully verified from frontend code alone.
- Actual application behavior depends on backend availability and API responses.
- Some administrative and thesis workflows require backend-side support.
- The current group chat interface uses request-based loading and manual refresh rather than a verified WebSocket implementation.
- Screenshot documentation and complete user manuals can be added as the project evolves.

These limitations define the boundary between frontend implementation and backend-managed functionality.

---

# 22. Future Enhancements

The platform can be extended with additional features.

### Communication

- WebSocket-based real-time messaging.
- Message notifications.
- Read receipts.
- Improved attachment management.

### Academic Workflow

- Detailed proposal review interface.
- Supervisor feedback history.
- Thesis milestone tracking.
- Automated deadline reminders.
- Academic progress analytics.
- Structured final thesis evaluation.

### Administration

- Advanced user management.
- Bulk student import.
- Supervisor workload analytics.
- Semester-wise reporting.
- Exportable academic reports.

### User Experience

- Advanced search and filtering.
- Improved accessibility.
- More detailed mobile optimization.
- Dashboard customization.
- Notification center.

### Reporting and Analytics

- Group progress reports.
- Task completion statistics.
- Proposal status summaries.
- Supervisor workload reports.
- Semester-wise project analytics.

These are proposed enhancements and should not be interpreted as currently completed features.

---

# 23. Project Structure

The following is a simplified representation of the frontend repository.

```text
capstone-thesis-management-system/
│
├── public/
│
├── src/
│   │
│   ├── lib/
│   │   ├── auth.ts
│   │   ├── groups.ts
│   │   └── proposals.ts
│   │
│   ├── App.tsx
│   ├── App.module.css
│   │
│   ├── StudentDashboard.tsx
│   ├── SupervisorDashboard.tsx
│   ├── AdminDashboard.tsx
│   │
│   ├── StudentTasks.tsx
│   ├── SupervisorTasks.tsx
│   ├── GroupChatPanel.tsx
│   │
│   ├── StudentEvidence.tsx
│   ├── StudentFinalSubmission.tsx
│   ├── StudentThesisRepository.tsx
│   ├── StudentSettings.tsx
│   │
│   └── ...
│
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── eslint.config.js
├── vercel.json
├── .gitignore
└── README.md
```

The structure above highlights major application files. Additional components and styles are maintained in the `src` directory.

---

# 24. Team Contributions

ProjectSphere was developed collaboratively as an academic group project.

| Team Member    | Role                                | Responsibilities                                                                                                                |
| -------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Sadik Hasan    | Frontend Developer & UI/UX Designer | Frontend architecture, user interface design, React components, dashboard development, frontend API integration, and deployment |
| Mahmudul Hasan | Backend Developer                   | Backend application development and API services                                                                                |

### Frontend Contribution

The frontend development work includes:

- Designing and implementing the application interface.
- Developing role-specific dashboards.
- Creating reusable React components.
- Implementing navigation and interaction flows.
- Integrating frontend modules with REST API endpoints.
- Handling application states and API errors.
- Supporting theme switching.
- Configuring frontend deployment.

---

# 25. Academic Information

| Field            | Information                                                    |
| ---------------- | -------------------------------------------------------------- |
| Project Name     | ProjectSphere                                                  |
| Project Type     | Web-Based Academic Management System                           |
| Course Name      | Internet Programming Lab                                       |
| Course Code      | CSE 4113                                                       |
| Department       | Computer Science and Engineering                               |
| Institution      | National Institute of Textile Engineering and Research (NITER) |
| Group            | A1                                                             |
| Academic Purpose | Capstone and Thesis Management                                 |

---

# 26. Acknowledgements

We would like to express our gratitude to our course instructor and the Department of Computer Science and Engineering at the National Institute of Textile Engineering and Research (NITER) for providing the opportunity to develop this project as part of the Internet Programming Lab course.

We also acknowledge the collaborative effort of our team members throughout the planning, development, and deployment of ProjectSphere.

---

## Project Links

| Resource          | Link                                                                                                                                   |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Live Application  | [https://projectsphere-frontend.vercel.app/](https://projectsphere-frontend.vercel.app/)                                               |
| GitHub Repository | [https://github.com/Sadik-Hasan1/capstone-thesis-management-system](https://github.com/Sadik-Hasan1/capstone-thesis-management-system) |
| Backend API       | [https://projectsphere-39m1.onrender.com/](https://projectsphere-39m1.onrender.com/)                                                   |
| API Documentation | [https://projectsphere-39m1.onrender.com/docs](https://projectsphere-39m1.onrender.com/docs)                                           |

---

\<p align="center">
&#x20; \<strong>ProjectSphere\</strong>
&#x20; \<br />
&#x20; Bringing Academic Project Management Together.
&#x20; \<br />
&#x20; \<sub>Developed as part of CSE 4113 — Internet Programming Lab.\</sub>
\</p>
