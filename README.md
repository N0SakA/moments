# Moments – AI-Powered Personal Journal

## Overview

Moments is an AI-powered personal journaling application developed as part of the Google Cloud Gen AI Academy – Cohort 3 / Cloud Run AI Challenge.

The application combines traditional journaling with AI-powered features that help users capture thoughts, revisit past experiences, identify recurring themes and preserve meaningful moments.

It uses Firebase for authentication and personal data storage, and Google's Gemini API for AI-powered capabilities through a backend deployed on Google Cloud Run.

## Core Features

### 1. Personal Journal
- Secure Google Sign-In
- Create and manage journal entries
- Rich-text editing and formatting
- Categories, priorities and search
- Archive, trash and restore
- Image and document attachments

### 2. Planner
- Daily and upcoming views
- Calendar and event management
- Events linked to journal entries
- Browser-based reminder notifications

### 3. Magic Capture
- Capture thoughts through voice
- Gemini-powered transcription
- Convert spoken thoughts into structured journal drafts
- Generate emotional tags and reflection questions
- Review entries before saving

### 4. Ask My Past Self
- Retrieve relevant past journal entries
- Explore memories through natural-language questions
- AI-generated responses grounded in retrieved journal context
- Source references for supporting entries

### 5. Memory Lens
- Identify recurring themes in journal entries
- Compare earlier and recent interests
- Explore changes in personal focus over time
- Handle cases where available evidence is insufficient

### 6. Life Cards
- Turn journal moments into visual cards
- Multiple card styles and customisation
- Share and download cards as PNG images

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| File storage | Firebase Storage |
| Generative AI | Google Gemini API |
| AI integration | Google GenAI SDK |
| Deployment | Google Cloud Run |
| Visual cards | html-to-image |

## Application Architecture

1. The React frontend handles the user interface, journal interactions and application features.
2. Firebase Authentication manages user sign-in and identity.
3. Cloud Firestore stores journal entries and planner events under individual user accounts.
4. Firebase Storage handles user attachments.
5. The Express backend processes AI requests and communicates with the Gemini API.
6. Firebase Admin SDK verifies authentication tokens on protected backend routes.

### Data Organisation

The primary Firestore structure is:

- `users/{userId}`
- `users/{userId}/entries/{entryId}`
- `users/{userId}/events/{eventId}`

Journal context for AI features is retrieved by the frontend and supplied to the backend as explicit context. Gemini does not directly access Firestore.

## Local Development

### Prerequisites
- Node.js and npm
- A Firebase project with Authentication, Firestore and Storage configured
- A Google Gemini API key

### Installation

Clone the repository and install dependencies:

```bash
git clone <repository-url>
cd moments-ai-journal
npm install
```

### Environment Variables

Create a `.env` file using `.env.example` as a reference.

Configure the following variables:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=your_application_url
```

Never commit actual API keys or `.env` files to GitHub.

### Run Locally

Start the development server:

```bash
npm run dev
```

Run TypeScript checks:
```bash
npm run lint
```

Build for production:
```bash
npm run build
```

Start the production server:
```bash
npm start
```

## Cloud Run Deployment

The application uses an Express backend bundled for production and is designed to run on Google Cloud Run.

Deployment outline:
1. Build the application using `npm run build`.
2. Configure the required Firebase project and environment variables.
3. Store the Gemini API key securely using Google Cloud Secret Manager.
4. Deploy the application to Cloud Run.
5. Verify the deployed service and application functionality.

The server listens on the port provided by the Cloud Run `PORT` environment variable.

Secret Manager configuration should be completed and verified for the target deployment. Do not assume that a local environment variable is automatically stored in Secret Manager.

## Security Controls

- Firebase Authentication for user sign-in.
- Firestore rules restrict access to each user's own data.
- Storage rules restrict access to user-owned files.
- Supported attachment types include JPEG, PNG, WebP and PDF.
- Maximum attachment size: 25 MB.
- Firebase Admin SDK verifies backend authentication tokens.
- Gemini API requests are handled by the backend.
- Gemini chat endpoint requires Firebase authentication.
- API keys are intended to remain on the server.
- Raw audio is processed temporarily and is not permanently stored by default.

Never commit private credentials, service-account keys or actual environment files.

## Testing and Validation

The recovered application was reviewed and tested locally.

### Completed Checks
- TypeScript validation completed successfully.
- Production build completed successfully.
- Unauthenticated Gemini chat requests returned HTTP 401.
- Requests with invalid authentication tokens returned HTTP 403.
- The live application was previously checked for core feature functionality.

### Remaining Validation
- End-to-end Gemini chat testing with a valid Firebase ID token remains pending.
- Account deletion was not tested because it is a destructive operation.
- The updated local source has not been deployed to the original Cloud Run service.
- Production Firebase rules and Secret Manager configuration should be independently verified.
