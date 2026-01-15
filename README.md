# AI Creator Arena - Writing Dojo

Weekly constrained writing drills with AI-powered feedback, rubric scorecards, blind peer critique, and shareable artifacts.

## Features

- **Weekly Writing Drills**: New challenges every week with specific constraints
- **AI-Powered Generation**: Server-side text generation with fixed parameters
- **Rubric Scorecards**: Detailed scoring on clarity, voice, constraints, originality, and editing
- **Blind Peer Critique**: Anonymous peer review system
- **Shareable Artifacts**: Public share pages with before/after comparisons
- **Anonymous Mode**: Try the full experience without signing up
- **Pro Subscription**: Higher limits, no watermarks, version history

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Payments**: Stripe
- **AI**: OpenAI API (gpt-4o-mini)

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account
- OpenAI API key
- Stripe account (optional for payments)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/ai-creator-arena.git
cd ai-creator-arena
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

4. Fill in your environment variables (see below)

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000)

### Environment Variables

Create a `.env.local` file with the following:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
DATABASE_URL=your_database_url

# OpenAI
OPENAI_API_KEY=your_openai_api_key

# Stripe (optional)
STRIPE_SECRET_KEY=your_stripe_secret_key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=your_webhook_secret

# Stripe Price IDs (optional)
NEXT_PUBLIC_STRIPE_PRO_MONTHLY_PRICE_ID=price_xxx
NEXT_PUBLIC_STRIPE_PRO_ANNUAL_PRICE_ID=price_xxx

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Admin (optional)
ADMIN_SEED_SECRET=your_secret_for_seeding
```

### Database Setup

1. Create a new Supabase project
2. Run the schema SQL in the Supabase SQL editor:
   - First run `supabase/schema.sql`
   - Then run `supabase/rls.sql`

3. Seed the first drill:
   - Set `ADMIN_SEED_SECRET` in your environment
   - Visit `/admin/seed?secret=your_secret`

## Project Structure

```
app/
├── page.tsx              # Landing page
├── dojo/page.tsx         # Core writing experience
├── share/[id]/page.tsx   # Public share pages
├── dashboard/page.tsx    # User dashboard
├── auth/page.tsx         # Authentication
├── account/page.tsx      # Account settings
├── admin/seed/page.tsx   # Admin seeding
└── api/
    ├── ai/generate/      # Text generation
    ├── ai/evaluate/      # Submission evaluation
    ├── runs/start/       # Start new run
    ├── submissions/      # Create submission
    ├── reviews/          # Peer reviews
    ├── migrate/anon/     # Anonymous data migration
    └── stripe/           # Payment webhooks

components/
├── dojo/
│   ├── DojoClient.tsx    # Main drill interface
│   ├── Scorecard.tsx     # Score display
│   └── PeerReview.tsx    # Review form
├── pricing/
│   └── UpgradeCard.tsx   # Subscription upsell
└── ui/                   # shadcn components

lib/
├── supabase/             # Database clients
├── openai.ts             # AI integration
├── stripe.ts             # Payment integration
├── auth.ts               # Authentication helpers
├── entitlements.ts       # Plan limits
├── rateLimit.ts          # Rate limiting
└── drills.ts             # Drill management
```

## How Weekly Drills Work

1. **Drill Creation**: Admin seeds a new drill with:
   - Title and prompt
   - Constraints (word limits, required elements, etc.)
   - Rubric guidelines
   - Start and end dates

2. **User Flow**:
   - Users start a "run" for the active drill
   - Generate AI text within budget limits
   - Edit and refine the text
   - Submit for automated scoring
   - Optionally participate in peer critique

3. **Scoring Dimensions**:
   - Clarity (0-10)
   - Voice Consistency (0-10)
   - Constraint Adherence (0-10)
   - Originality (0-10)
   - Edit Quality (0-10)

## Plan Limits

| Feature | Free | Pro |
|---------|------|-----|
| Generations per run | 3 | 10 |
| Share watermark | Yes | No |
| Version history | No | Yes |
| Peer critique | Yes | Yes |

## Anonymous Mode

Users can try the full drill experience without signing up:
- Generate text (rate limited)
- Edit and submit
- Receive AI scorecard
- Data stored in localStorage
- Migrated to account on signup

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Manual Deployment

```bash
npm run build
npm start
```

## API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/ai/generate` | POST | Generate AI text |
| `/api/ai/evaluate` | POST | Evaluate submission |
| `/api/runs/start` | POST | Start new run |
| `/api/submissions/create` | POST | Submit final text |
| `/api/reviews/next` | GET | Get submission to review |
| `/api/reviews/submit` | POST | Submit peer review |
| `/api/migrate/anon` | POST | Migrate anonymous data |
| `/api/stripe/checkout` | POST | Create checkout session |
| `/api/stripe/portal` | POST | Open billing portal |
| `/api/stripe/webhook` | POST | Handle Stripe events |

## License

MIT

## Support

For issues and feature requests, please open a GitHub issue.
