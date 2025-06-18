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

### Draft Management System
- **Draft Setup**: User selects draft position, strategies, and stack preferences
- **Live Draft Rooms**: Real-time multiplayer draft sessions with WebSocket synchronization
- **Draft Timer**: Countdown timer for pick selections with automatic progression
- **Strategy Tracking**: Multiple draft strategies (Zero RB, Anchor RB, 4WR Early, RB Heavy)
- **Team/Matchup Stacks**: Support for correlated player selections

### Player Pool Management
- **Dynamic Filtering**: Real-time search and position filtering
- **ADP Data**: Average Draft Position tracking with bulk update capabilities
- **Tier System**: Player tier classifications for draft guidance
- **Real-time Updates**: Live removal of drafted players from available pool

### Grading System
- **Automated Analysis**: Algorithm-based draft grade calculation
- **Strategy Adherence**: Scoring based on selected draft strategies
- **Stack Recognition**: Bonus points for successful team/matchup stacks
- **Performance Metrics**: Letter grade system (A+ to F) with detailed feedback

### Real-time Features
- **WebSocket Integration**: Bidirectional communication for live updates
- **Draft Synchronization**: Real-time pick updates across all participants
- **Timer Management**: Synchronized countdown timers with automatic progression
- **Connection Management**: Automatic reconnection handling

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

- June 18, 2025: Major fixes to draft system functionality
  - Fixed header removal from DraftRoom component (moved to Home page)
  - Implemented complete `/api/draft/start` endpoint with AI auto-drafting
  - Connected EnhancedDraftSetup to proper API flow for seamless transitions
  - Added comprehensive logging throughout draft creation process
  - Fixed createDraftRoom hook to call correct endpoint with proper parameters
  - Implemented intelligent AI drafting that advances to user's turn automatically
  - Enhanced setup options processing for team stacks and matchup preferences
  - Verified complete draft flow from setup → AI drafting → user turn

## Changelog

- June 17, 2025: Initial setup
- June 18, 2025: Major API restructure and UI improvements

## User Preferences

Preferred communication style: Simple, everyday language.