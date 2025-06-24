# Mock Draft Simulator Pro

## Overview

This is a full-stack React and Express application that simulates fantasy football mock drafts. The application allows users to participate in real-time draft rooms, select draft strategies, track player picks, and analyze their draft performance with automated grading.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Framework**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens
- **State Management**: React Query for server state, custom hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: WebSocket client for live draft updates

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon serverless PostgreSQL
- **Real-time Features**: WebSocket server for live draft synchronization
- **Development**: Hot module replacement via Vite middleware

### Database Design
- **ORM**: Drizzle with PostgreSQL dialect
- **Schema**: Type-safe database schema with Zod validation
- **Tables**: 
  - `players` - Fantasy football player data with ADP and tiers
  - `drafts` - Individual user draft sessions
  - `draft_rooms` - Multi-user live draft rooms
- **Data Types**: JSON columns for flexible draft pick and team data storage

## Key Components

### MockDraft Page (Single-Page Application)
- **Draft Setup Form**: User selects draft position and preferences
- **DraftKings-Style Grid**: 20 rounds × 12 teams layout with snake draft ordering
- **Position Color Coding**: QB (green), RB (red), WR (yellow), TE (blue)
- **Real-time Updates**: Live pick display with polling mechanism
- **Player Pool**: Search and filter available players by position
- **Current Pick Indicators**: Visual highlighting of active pick with timer

### Draft Management System
- **AI Auto-Drafting**: Automated picks until user's turn
- **Pick Validation**: Server-side pick processing and validation
- **Snake Draft Logic**: Proper round ordering (1-12, 12-1, 1-12, etc.)
- **Session Management**: Draft room creation and state tracking

### Data Flow Architecture
- **API Polling**: 1-second intervals for real-time updates
- **State Management**: React state with proper immutability
- **Pick Grouping**: Server picks grouped by team for display
- **Database Persistence**: All picks stored in PostgreSQL

## Data Flow

1. **Draft Initialization**: User selects preferences and creates/joins draft room
2. **Player Pool Loading**: Fetch current player data with ADP and availability
3. **Real-time Synchronization**: WebSocket connection established for live updates
4. **Pick Processing**: User selections validated and broadcast to all participants
5. **State Updates**: Draft board, timer, and player pool updated in real-time
6. **Grade Calculation**: Continuous analysis of draft performance against strategies
7. **Data Persistence**: All draft data saved to PostgreSQL for history tracking

## External Dependencies

### Core Framework Dependencies
- **React Query**: Server state management and caching
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first CSS framework
- **Wouter**: Lightweight routing library
- **WebSocket (ws)**: Real-time communication

### Database & ORM
- **Drizzle ORM**: Type-safe database operations
- **@neondatabase/serverless**: Serverless PostgreSQL connection
- **Drizzle-Zod**: Schema validation integration

### Development Tools
- **Vite**: Fast build tool with HMR support
- **TypeScript**: Type safety across frontend and backend
- **ESBuild**: Production build optimization

## Deployment Strategy

### Build Process
- **Frontend**: Vite builds optimized static assets to `dist/public`
- **Backend**: ESBuild bundles server code to `dist/index.js`
- **Database**: Drizzle migrations applied via `db:push` command

### Environment Configuration
- **Development**: Local PostgreSQL or Neon database connection
- **Production**: Serverless deployment with autoscaling
- **Database URL**: Required environment variable for PostgreSQL connection

### Hosting Requirements
- **Node.js 20+**: Required runtime environment
- **PostgreSQL 16**: Database compatibility
- **WebSocket Support**: Required for real-time features
- **Static File Serving**: For built frontend assets

## Recent Changes

- June 18, 2025: Implemented proper snake draft algorithm with correct pick-to-team mapping
  - ✅ Applied user-provided snake draft formula: `getSnakeTeamIndex(pickNumber, teams = 12)`
  - ✅ Fixed snake draft logic using 1-based pick numbers (Pick 1→Team 1, Pick 12→Team 12, Pick 13→Team 12, Pick 24→Team 1)
  - ✅ Authentic DraftKings ADP integration working (Chase 1.1, Barkley 2.7, Jefferson 3.2, etc.)
  - ✅ Auto-drafting correctly stops at user's first turn (position 12 gets pick 12)
  - ✅ Draft board shows correct pick numbers and team assignments  
  - ✅ Real-time user turn detection now working properly
  - ✅ Fixed user team roster display showing 0 picks instead of actual selections
  - ✅ Added draft completion notification when all 240 picks made
  - ✅ Increased player pool display to 75 players with smooth scrolling
  - ✅ Player pool now properly filters out drafted players
  - ✅ Fixed auto-drafting to properly stop at user's turn
  - ✅ Added "Save & Exit Draft" functionality with resume capability
  - ✅ Enhanced draft UI with user turn highlighting and completion notifications
  - ✅ Added complete save/resume functionality for draft sessions
  - ✅ Updated draft setup with all 32 NFL teams organized by division
  - ✅ Corrected Week 17 championship matchups using authentic W17_SCHEDULE data
  - ✅ All 16 Week 17 matchups now accurate with strategic context and game implications
  - ✅ Updated to latest DraftKings ADP data (June 23, 2025) with complete 450-player dataset
  - → Draft simulator now fully functional with comprehensive and current NFL data

## Changelog

- June 17, 2025: Initial setup
- June 18, 2025: Major API restructure and UI improvements

## User Preferences

Preferred communication style: Simple, everyday language.
Draft Setup: User prefers detailed setup page with strategy options, team stacks, and Week 17 matchup selections for comprehensive draft preparation.